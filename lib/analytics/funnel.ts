import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const FUNNEL_STEPS = [
  "signup",
  "connect_github",
  "upload_linkedin",
  "add_first_credential",
  "first_generation_started",
  "first_generation_completed",
  "first_export",
  "first_share_link",
  "first_cover_letter",
  "first_application",
] as const;

export type FunnelStep = (typeof FUNNEL_STEPS)[number];

// Strict metadata schema disallowing free text
export const FunnelMetadataSchema = z
  .object({
    region_mode: z.enum(["us_uk", "india_corporate", "india_campus", "eu"]).optional(),
    plan: z.enum(["free", "pro", "team"]).optional(),
    duration_ms: z.number().int().nonnegative().optional(),
  })
  .strict();

export async function recordFunnelEvent(
  userId: string,
  step: FunnelStep,
  metadata: z.infer<typeof FunnelMetadataSchema> = {}
): Promise<void> {
  const parsed = FunnelMetadataSchema.parse(metadata);
  const supabase = await createClient();
  await supabase.from("funnel_events").insert({
    user_id: userId,
    step,
    metadata: parsed,
  });
}

export interface FunnelSummary {
  stepCounts: Record<FunnelStep, number>;
  totalUsers: number;
  activatedUsers: number;
  activationRatePct: number;
}

export function computeFunnelSummary(
  events: Array<{ user_id: string; step: string; created_at: string }>
): FunnelSummary {
  const stepUsers: Record<FunnelStep, Set<string>> = {
    signup: new Set(),
    connect_github: new Set(),
    upload_linkedin: new Set(),
    add_first_credential: new Set(),
    first_generation_started: new Set(),
    first_generation_completed: new Set(),
    first_export: new Set(),
    first_share_link: new Set(),
    first_cover_letter: new Set(),
    first_application: new Set(),
  };

  const signupAt = new Map<string, number>();
  const exportAt = new Map<string, number>();
  const allUsers = new Set<string>();

  for (const ev of events) {
    allUsers.add(ev.user_id);
    if (ev.step in stepUsers) {
      stepUsers[ev.step as FunnelStep].add(ev.user_id);
    }
    const ts = new Date(ev.created_at).getTime();
    if (ev.step === "signup") {
      signupAt.set(ev.user_id, Math.min(signupAt.get(ev.user_id) ?? ts, ts));
    }
    if (ev.step === "first_export") {
      exportAt.set(ev.user_id, Math.min(exportAt.get(ev.user_id) ?? ts, ts));
    }
  }

  let activatedUsers = 0;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  for (const [uid, expTs] of exportAt.entries()) {
    const sTs = signupAt.get(uid);
    if (sTs === undefined || expTs - sTs <= sevenDaysMs) {
      activatedUsers += 1;
    }
  }

  const totalUsers = allUsers.size;
  const stepCounts = Object.fromEntries(
    FUNNEL_STEPS.map((s) => [s, stepUsers[s].size])
  ) as Record<FunnelStep, number>;

  return {
    stepCounts,
    totalUsers,
    activatedUsers,
    activationRatePct:
      totalUsers === 0 ? 0 : Math.round((activatedUsers / totalUsers) * 100),
  };
}

export interface StepDurationMetric {
  step: FunnelStep;
  medianDurationMs: number;
  sampleCount: number;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1]! + sorted[mid]!) / 2)
    : sorted[mid]!;
}

export function computeMedianDurationPerStep(
  events: Array<{ step: string; metadata?: Record<string, unknown> | null }>
): StepDurationMetric[] {
  const buckets = new Map<FunnelStep, number[]>();
  for (const step of FUNNEL_STEPS) buckets.set(step, []);

  for (const ev of events) {
    const dur = ev.metadata?.duration_ms;
    if (typeof dur === "number" && Number.isFinite(dur) && dur >= 0 && buckets.has(ev.step as FunnelStep)) {
      buckets.get(ev.step as FunnelStep)!.push(dur);
    }
  }

  return FUNNEL_STEPS.map((step) => {
    const vals = buckets.get(step)!;
    return {
      step,
      medianDurationMs: median(vals),
      sampleCount: vals.length,
    };
  });
}

export function getFrictionReportTop3(
  events: Array<{ step: string; metadata?: Record<string, unknown> | null }>
): StepDurationMetric[] {
  return computeMedianDurationPerStep(events)
    .filter((m) => m.sampleCount > 0)
    .sort((a, b) => b.medianDurationMs - a.medianDurationMs)
    .slice(0, 3);
}

export interface StalledUserSummary {
  userId: string;
  signedUpAt: string;
  lastStep: string;
}

/**
 * Users who signed up 24h-7d ago and have not yet completed first_export.
 */
export function findStalledUsers(
  events: Array<{ user_id: string; step: string; created_at: string }>,
  now = new Date()
): StalledUserSummary[] {
  const nowMs = now.getTime();
  const minAgeMs = 24 * 60 * 60 * 1000;
  const maxAgeMs = 7 * 24 * 60 * 60 * 1000;

  const exportedUsers = new Set<string>();
  const signupMap = new Map<string, string>();
  const lastStepMap = new Map<string, { step: string; ts: number }>();

  for (const ev of events) {
    if (ev.step === "first_export") exportedUsers.add(ev.user_id);
    if (ev.step === "signup") {
      const prev = signupMap.get(ev.user_id);
      if (!prev || ev.created_at < prev) signupMap.set(ev.user_id, ev.created_at);
    }
    const ts = new Date(ev.created_at).getTime();
    const last = lastStepMap.get(ev.user_id);
    if (!last || ts >= last.ts) {
      lastStepMap.set(ev.user_id, { step: ev.step, ts });
    }
  }

  const stalled: StalledUserSummary[] = [];
  for (const [userId, signedUpAt] of signupMap.entries()) {
    if (exportedUsers.has(userId)) continue;
    const age = nowMs - new Date(signedUpAt).getTime();
    if (age >= minAgeMs && age <= maxAgeMs) {
      stalled.push({
        userId,
        signedUpAt,
        lastStep: lastStepMap.get(userId)?.step ?? "signup",
      });
    }
  }
  return stalled;
}
