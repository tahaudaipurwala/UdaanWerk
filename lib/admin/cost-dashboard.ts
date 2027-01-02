import { isCostPerPayingUserAlert } from "@/lib/billing/costs";

export interface GenerationCostRow {
  user_id: string;
  model: string | null;
  cost_usd_estimate: number | null;
  created_at: string;
  token_usage: {
    provider?: string;
    model?: string;
    inputTokens?: number;
    outputTokens?: number;
    writingCalls?: number;
    auditingCalls?: number;
    cacheHits?: number;
    stageBreakdown?: Array<{
      stage: "analyst" | "writer" | "auditor";
      model: string;
      inputTokens: number;
      outputTokens: number;
      cacheHit: boolean;
      costUsd: number;
    }>;
  } | null;
}

export interface UserCostSummary {
  userId: string;
  costUsd: number;
  totalTokens: number;
  cacheHits: number;
  totalCalls: number;
  cacheHitRatePct: number;
}

export interface StageCostSummary {
  stage: "analyst" | "writer" | "auditor";
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
  cacheHits: number;
  totalCalls: number;
  cacheHitRatePct: number;
}

export interface ModelCostSummary {
  model: string;
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
  calls: number;
}

export interface UnusedFeatureCandidate {
  flagKey: string;
  label: string;
  funnelStep: string;
  activatedUsersUsing: number;
  totalActivatedUsers: number;
  adoptionPct: number;
  alreadyRemoved: boolean;
}

export const TRACKED_FEATURES: Array<{
  flagKey: string;
  label: string;
  funnelStep: string;
}> = [
  { flagKey: "feature_cover_letter", label: "Cover Letter Generator", funnelStep: "first_cover_letter" },
  { flagKey: "feature_share_links", label: "Public Share Links", funnelStep: "first_share_link" },
  { flagKey: "feature_applications", label: "Application Tracker", funnelStep: "first_application" },
  { flagKey: "feature_watchlist", label: "Company Watchlist", funnelStep: "watchlist_add" },
  { flagKey: "feature_conversation_builder", label: "Conversational Builder", funnelStep: "conversation_builder" },
  { flagKey: "feature_skill_graph", label: "Skill Graph & Gap Analysis", funnelStep: "skill_graph" },
  { flagKey: "feature_custom_domain", label: "Custom Domain Microsite", funnelStep: "custom_domain" },
];

export interface CostDashboardData {
  perUser: UserCostSummary[];
  perStage: StageCostSummary[];
  perModel: ModelCostSummary[];
  threeDayAlert: {
    active: boolean;
    consecutiveDays: number;
    emailSubject: string | null;
    emailBody: string | null;
  };
  unusedFeatures: UnusedFeatureCandidate[];
}

export function computeCostDashboardData(input: {
  generations: GenerationCostRow[];
  funnelEvents: Array<{ user_id: string; step: string }>;
  disabledFlagKeys: Set<string>;
  payingUserIds: Set<string>;
  monthlyPayingRevenueUsd: number;
  now?: Date;
}): CostDashboardData {
  const now = input.now ?? new Date();
  const userMap = new Map<string, { costUsd: number; tokens: number; cacheHits: number; calls: number }>();
  const stageMap = new Map<
    "analyst" | "writer" | "auditor",
    { costUsd: number; inTok: number; outTok: number; cacheHits: number; calls: number }
  >([
    ["analyst", { costUsd: 0, inTok: 0, outTok: 0, cacheHits: 0, calls: 0 }],
    ["writer", { costUsd: 0, inTok: 0, outTok: 0, cacheHits: 0, calls: 0 }],
    ["auditor", { costUsd: 0, inTok: 0, outTok: 0, cacheHits: 0, calls: 0 }],
  ]);
  const modelMap = new Map<string, { costUsd: number; inTok: number; outTok: number; calls: number }>();

  for (const g of input.generations) {
    const usage = g.token_usage ?? {};
    const inTok = usage.inputTokens ?? 0;
    const outTok = usage.outputTokens ?? 0;
    const cost = g.cost_usd_estimate ?? 0;
    const hits = usage.cacheHits ?? 0;
    const callsFromUsage = (usage.writingCalls ?? 0) + (usage.auditingCalls ?? 0) + hits;
    const totalCalls = Math.max(callsFromUsage, usage.stageBreakdown?.length ?? 0, 1);

    // Per user
    const uEntry = userMap.get(g.user_id) ?? { costUsd: 0, tokens: 0, cacheHits: 0, calls: 0 };
    uEntry.costUsd += cost;
    uEntry.tokens += inTok + outTok;
    uEntry.cacheHits += hits;
    uEntry.calls += totalCalls;
    userMap.set(g.user_id, uEntry);

    // Per stage
    if (Array.isArray(usage.stageBreakdown) && usage.stageBreakdown.length > 0) {
      for (const s of usage.stageBreakdown) {
        const sEntry = stageMap.get(s.stage);
        if (sEntry) {
          sEntry.costUsd += s.costUsd;
          sEntry.inTok += s.inputTokens;
          sEntry.outTok += s.outputTokens;
          sEntry.cacheHits += s.cacheHit ? 1 : 0;
          sEntry.calls += 1;
        }
        const mEntry = modelMap.get(s.model) ?? { costUsd: 0, inTok: 0, outTok: 0, calls: 0 };
        mEntry.costUsd += s.costUsd;
        mEntry.inTok += s.inputTokens;
        mEntry.outTok += s.outputTokens;
        mEntry.calls += 1;
        modelMap.set(s.model, mEntry);
      }
    } else {
      const wEntry = stageMap.get("writer")!;
      wEntry.costUsd += cost;
      wEntry.inTok += inTok;
      wEntry.outTok += outTok;
      wEntry.cacheHits += hits;
      wEntry.calls += totalCalls;

      const modelName = usage.model ?? g.model ?? "deterministic-v1";
      const mEntry = modelMap.get(modelName) ?? { costUsd: 0, inTok: 0, outTok: 0, calls: 0 };
      mEntry.costUsd += cost;
      mEntry.inTok += inTok;
      mEntry.outTok += outTok;
      mEntry.calls += 1;
      modelMap.set(modelName, mEntry);
    }
  }

  const perUser: UserCostSummary[] = Array.from(userMap.entries())
    .map(([userId, v]) => ({
      userId,
      costUsd: Number(v.costUsd.toFixed(4)),
      totalTokens: v.tokens,
      cacheHits: v.cacheHits,
      totalCalls: v.calls,
      cacheHitRatePct: v.calls > 0 ? Math.round((v.cacheHits / v.calls) * 100) : 0,
    }))
    .sort((a, b) => b.costUsd - a.costUsd);

  const perStage: StageCostSummary[] = Array.from(stageMap.entries()).map(([stage, v]) => ({
    stage,
    costUsd: Number(v.costUsd.toFixed(4)),
    inputTokens: v.inTok,
    outputTokens: v.outTok,
    cacheHits: v.cacheHits,
    totalCalls: v.calls,
    cacheHitRatePct: v.calls > 0 ? Math.round((v.cacheHits / v.calls) * 100) : 0,
  }));

  const perModel: ModelCostSummary[] = Array.from(modelMap.entries())
    .map(([model, v]) => ({
      model,
      costUsd: Number(v.costUsd.toFixed(4)),
      inputTokens: v.inTok,
      outputTokens: v.outTok,
      calls: v.calls,
    }))
    .sort((a, b) => b.costUsd - a.costUsd);

  // Check 3 consecutive days of cost / revenue > 15%
  const dailyRevenue = input.monthlyPayingRevenueUsd / 30;
  let consecutiveDays = 0;
  for (let d = 0; d < 3; d++) {
    const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - d));
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const dayCost = input.generations
      .filter((g) => {
        if (!input.payingUserIds.has(g.user_id)) return false;
        const t = new Date(g.created_at).getTime();
        return t >= dayStart.getTime() && t < dayEnd.getTime();
      })
      .reduce((sum, g) => sum + (g.cost_usd_estimate ?? 0), 0);

    if (isCostPerPayingUserAlert(dayCost, dailyRevenue)) {
      consecutiveDays += 1;
    } else {
      break;
    }
  }

  const alertActive = consecutiveDays >= 3;

  // Cross-reference funnel_events for < 2% adoption among activated users
  const activatedUsers = new Set(
    input.funnelEvents.filter((e) => e.step === "first_export").map((e) => e.user_id),
  );
  const stepUsers = new Map<string, Set<string>>();
  for (const ev of input.funnelEvents) {
    if (!activatedUsers.has(ev.user_id)) continue;
    const set = stepUsers.get(ev.step) ?? new Set<string>();
    set.add(ev.user_id);
    stepUsers.set(ev.step, set);
  }

  const unusedFeatures: UnusedFeatureCandidate[] = [];
  if (activatedUsers.size > 0) {
    for (const feat of TRACKED_FEATURES) {
      const count = stepUsers.get(feat.funnelStep)?.size ?? 0;
      const pct = Number(((count / activatedUsers.size) * 100).toFixed(1));
      if (pct < 2) {
        unusedFeatures.push({
          flagKey: feat.flagKey,
          label: feat.label,
          funnelStep: feat.funnelStep,
          activatedUsersUsing: count,
          totalActivatedUsers: activatedUsers.size,
          adoptionPct: pct,
          alreadyRemoved: input.disabledFlagKeys.has(feat.flagKey),
        });
      }
    }
  }

  return {
    perUser,
    perStage,
    perModel,
    threeDayAlert: {
      active: alertActive,
      consecutiveDays,
      emailSubject: alertActive
        ? "[UdaanWerk Alert] LLM cost per paying user exceeded 15% of revenue for 3 consecutive days"
        : null,
      emailBody: alertActive
        ? `LLM cost per paying user exceeded 15% of daily revenue ($${dailyRevenue.toFixed(2)}/day) for 3 consecutive days. Review /admin/cost and remove <2% features.`
        : null,
    },
    unusedFeatures,
  };
}
