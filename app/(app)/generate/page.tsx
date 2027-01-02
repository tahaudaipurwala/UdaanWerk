import { createClient } from "@/lib/supabase/server";
import { GenerateWorkbench } from "@/components/generate/GenerateWorkbench";
import { GENERATE_COPY } from "@/lib/copy/generate";
import type { RegionMode } from "@/lib/pipeline/schemas";
import { checkTokenBudget } from "@/lib/ai/router";
import { getUserMonthlyTokenUsage } from "@/lib/ai/cache-store";
import { resolveEffectivePlan } from "@/lib/billing/limits";
import type { PlanId } from "@/lib/billing/plans";

export const dynamic = "force-dynamic";

export default async function GeneratePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [profileRes, prevGenRes, subRes, usedTokens] = await Promise.all([
    supabase
      .from("profiles")
      .select("region_mode, locale")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("generations")
      .select("score, provenance")
      .eq("user_id", user.id)
      .eq("status", "complete")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("plan, status, current_period_end")
      .eq("user_id", user.id)
      .maybeSingle(),
    getUserMonthlyTokenUsage(user.id),
  ]);

  const effectivePlan = subRes.data
    ? resolveEffectivePlan({
        plan: subRes.data.plan as PlanId,
        status: subRes.data.status,
        current_period_end: subRes.data.current_period_end,
      }).effectivePlan
    : "free";
  const tokenBudget = checkTokenBudget(effectivePlan, usedTokens);

  const defaultRegion: RegionMode =
    (profileRes.data?.region_mode as RegionMode | null) ?? "us_uk";
  const locale = profileRes.data?.locale ?? "en-US";
  const prevProvenance = Array.isArray(prevGenRes.data?.provenance)
    ? prevGenRes.data.provenance
    : [];

  return (
    <section aria-labelledby="generate-heading" className="space-y-6">
      <div>
        <h1
          id="generate-heading"
          className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink md:text-[32px]"
        >
          {GENERATE_COPY.pageTitle}
        </h1>
        <p className="mt-1 text-sm text-muted">{GENERATE_COPY.pageSubtitle}</p>
      </div>

      <GenerateWorkbench
        defaultRegion={defaultRegion}
        locale={locale}
        tokenBudget={tokenBudget}
        previousGeneration={
          prevGenRes.data
            ? {
                score: prevGenRes.data.score,
                bulletCount: prevProvenance.length,
              }
            : null
        }
      />
    </section>
  );
}
