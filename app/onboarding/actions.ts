"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { recordFunnelEvent, type FunnelStep } from "@/lib/analytics/funnel";
import { RegionModeSchema } from "@/lib/pipeline/schemas";
import type { Json } from "@/lib/supabase/database.types";

const QuickStartSchema = z.object({
  name: z.string().trim().min(1),
  role: z.string().trim().min(1),
  workSummary: z.string().trim().min(5),
  projectName: z.string().trim().min(1),
  projectDesc: z.string().trim().min(5),
  regionMode: RegionModeSchema,
  durationMs: z.number().int().nonnegative().default(0),
});

export async function saveQuickStartProfile(input: {
  name: string;
  role: string;
  workSummary: string;
  projectName: string;
  projectDesc: string;
  regionMode: "us_uk" | "india_corporate" | "india_campus" | "eu";
  durationMs: number;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const parsed = QuickStartSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Please complete all fields or click Skip." };
  }

  const d = parsed.data;
  const now = new Date().toISOString();

  await Promise.all([
    supabase
      .from("profiles")
      .update({
        display_name: d.name,
        headline: d.role,
        region_mode: d.regionMode,
        updated_at: now,
      })
      .eq("id", user.id),
    supabase.from("master_profiles").upsert(
      {
        user_id: user.id,
        data: {
          basics: { name: d.name, label: d.role, email: user.email ?? "" },
          work: [
            {
              name: "Recent Role",
              position: d.role,
              startDate: "2023",
              endDate: "Present",
              summary: d.workSummary,
            },
          ],
          projects: [
            {
              name: d.projectName,
              description: d.projectDesc,
              keywords: [],
            },
          ],
        } as unknown as Json,
        updated_at: now,
      },
      { onConflict: "user_id" }
    ),
    recordFunnelEvent(user.id, "connect_github", {
      region_mode: d.regionMode,
      duration_ms: d.durationMs,
    }),
  ]);

  revalidatePath("/onboarding");
  revalidatePath("/profile");
  return { success: true };
}

export async function completeGuidedOnboarding(input: {
  regionMode: "us_uk" | "india_corporate" | "india_campus" | "eu";
  jdText: string;
  durationMs: number;
}): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  await Promise.all([
    supabase
      .from("profiles")
      .update({
        region_mode: input.regionMode,
        onboarded_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id),
    recordFunnelEvent(user.id, "first_generation_started", {
      region_mode: input.regionMode,
      duration_ms: input.durationMs,
    }),
  ]);

  const params = new URLSearchParams();
  if (input.jdText.trim()) params.set("jd", input.jdText.trim().slice(0, 1500));
  redirect(`/generate?${params.toString()}`);
}

export async function skipGuidedOnboarding(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  await supabase
    .from("profiles")
    .update({
      onboarded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  redirect("/dashboard");
}

export async function logStepDuration(
  step: FunnelStep,
  durationMs: number
): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await recordFunnelEvent(user.id, step, { duration_ms: durationMs });
}
