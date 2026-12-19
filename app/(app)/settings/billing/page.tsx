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

export const dynamic = "force-dynamic";

export default async function BillingSettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  const resolved = resolveEffectivePlan({
    plan: (sub?.plan as PlanId | undefined) ?? "free",
    status: sub?.status ?? "active",
    current_period_end: sub?.current_period_end ?? null,
  });

  const planSpec = PLANS[resolved.effectivePlan];

  return (
    <section className="space-y-6">
      <Link href="/settings" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Settings
      </Link>

      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          Billing &amp; Plan
        </h1>
        <p className="mt-1 text-sm text-muted">
          USD pricing · Upgrade or manage your subscription via Stripe.
        </p>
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
          </div>
          <div className="flex flex-wrap gap-2">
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
              <Button href={buildStripePortalRedirect()} variant="outline" size="sm">
                Manage in Stripe Portal
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
