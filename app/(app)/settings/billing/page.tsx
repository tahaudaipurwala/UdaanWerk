import Link from "next/link";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { PLANS, type PlanId } from "@/lib/billing/plans";
import { resolveEffectivePlan } from "@/lib/billing/limits";
import {
  buildStripeCheckoutRedirect,
  buildStripePortalRedirect,
} from "@/lib/billing/stripe";
import { CancelSubscriptionButton } from "@/components/billing/CancelSubscriptionButton";
import { MILESTONE13_COPY } from "@/lib/copy/milestone13";
import { checkTokenBudget } from "@/lib/ai/router";
import { getUserMonthlyTokenUsage } from "@/lib/ai/cache-store";

export const dynamic = "force-dynamic";

export default async function BillingSettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [subRes, profileRes, genCountRes, usedTokens] = await Promise.all([
    supabase.from("subscriptions").select("*").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("profiles")
      .select("referral_code, trial_ends_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("generations")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    getUserMonthlyTokenUsage(user.id),
  ]);

  const sub = subRes.data;
  const resolved = resolveEffectivePlan({
    plan: (sub?.plan as PlanId | undefined) ?? "free",
    status: sub?.status ?? "active",
    current_period_end: sub?.current_period_end ?? null,
  });
  const tokenBudget = checkTokenBudget(resolved.effectivePlan, usedTokens);

  const planSpec = PLANS[resolved.effectivePlan];
  const referralCode = profileRes.data?.referral_code ?? user.id.slice(0, 8);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://udaanwerk.com";
  const referralLink = `${appUrl}/sign-in?ref=${referralCode}`;

  const trialDaysLeft = profileRes.data?.trial_ends_at
    ? Math.max(
        0,
        Math.ceil(
          (new Date(profileRes.data.trial_ends_at).getTime() - Date.now()) /
            (24 * 60 * 60 * 1000)
        )
      )
    : null;

  return (
    <section className="space-y-6">
      <Link href="/settings" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Settings
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
            Billing &amp; Plan
          </h1>
          <p className="mt-1 text-sm text-muted">
            USD pricing · Upgrade, cancel in 2 clicks, or manage via Stripe Portal.
          </p>
        </div>

        {trialDaysLeft !== null && trialDaysLeft > 0 && (
          <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
            Trial: {trialDaysLeft}d left
          </span>
        )}
      </div>

      {resolved.inGracePeriod && (
        <div role="alert" className="flex items-center gap-2 rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>
            Payment past due — {resolved.graceDaysRemaining} day(s) remaining in your 7-day grace period before downgrading to Free.
          </span>
        </div>
      )}

      <div className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Current plan</p>
            <p className="text-2xl font-bold text-ink">
              {planSpec.name} (${planSpec.priceMonthlyUsd}/mo)
            </p>
            <p className="mt-1 text-xs text-muted">
              Used: {genCountRes.count ?? 0} total generations
            </p>
            {resolved.effectivePlan === "free" && (
              <div className="mt-3 max-w-sm space-y-1">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Monthly token budget</span>
                  <span className="font-semibold text-ink">
                    {tokenBudget.usedTokens.toLocaleString()} / {tokenBudget.budgetTokens.toLocaleString()} ({tokenBudget.usagePct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                  <div
                    className={`h-full ${tokenBudget.exhausted ? "bg-red-600" : tokenBudget.warning80 ? "bg-accent" : "bg-brand"}`}
                    style={{ width: `${tokenBudget.usagePct}%` }}
                  />
                </div>
                {tokenBudget.warning80 && !tokenBudget.exhausted && (
                  <p className="text-[11px] text-amber-800">
                    80%+ of monthly token budget used. Cache hits do not count toward this limit.
                  </p>
                )}
                {tokenBudget.exhausted && (
                  <p className="text-[11px] font-medium text-red-700">
                    Budget reached — upgrade or wait until next month.
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {resolved.effectivePlan === "free" ? (
              <>
                <Button href={buildStripeCheckoutRedirect("pro", 1)} variant="primary" size="sm">
                  Upgrade to Pro ($12/mo)
                </Button>
                <Button href={buildStripeCheckoutRedirect("team", 3)} variant="outline" size="sm">
                  Upgrade to Team ($8/seat/mo)
                </Button>
              </>
            ) : (
              <>
                <Button href={buildStripePortalRedirect()} variant="outline" size="sm">
                  Manage in Stripe Portal
                </Button>
                <CancelSubscriptionButton isCanceled={sub?.status === "canceled"} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Single referral code UI */}
      <div className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-2">
        <h2 className="text-sm font-bold text-ink">{MILESTONE13_COPY.billing.referralHeading}</h2>
        <p className="text-xs text-muted">{MILESTONE13_COPY.billing.referralHint}</p>
        <code className="block rounded-[10px] border border-border bg-surface-alt px-3.5 py-2 text-xs text-ink">
          {referralLink}
        </code>
      </div>
    </section>
  );
}
