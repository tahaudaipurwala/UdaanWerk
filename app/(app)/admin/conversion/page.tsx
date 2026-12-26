import { createAdminClient } from "@/lib/supabase/admin";
import { aggregateObjections } from "@/lib/billing/referrals";

export const dynamic = "force-dynamic";

export default async function AdminConversionPage() {
  const admin = createAdminClient();
  const [objRes, expRes, refRes] = await Promise.all([
    admin.from("paywall_objections").select("moment, reason").limit(2000),
    admin
      .from("experiment_assignments")
      .select("variant")
      .eq("experiment_key", "trial_paywall_v1"),
    admin.from("referrals").select("reward_granted"),
  ]);

  const agg = aggregateObjections(objRes.data ?? []);
  const expRows = expRes.data ?? [];
  const variantA = expRows.filter((r) => r.variant === "A").length;
  const variantB = expRows.filter((r) => r.variant === "B").length;
  const referralsRewarded = (refRes.data ?? []).filter((r) => r.reward_granted).length;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          Conversion &amp; Paywall Objections
        </h1>
        <p className="mt-1 text-sm text-muted">
          Trial A/B: A={variantA} · B={variantB} · Referrals rewarded={referralsRewarded}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Objections by Reason
          </h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {agg.byReason.map((r) => (
              <li key={r.reason} className="flex justify-between py-2">
                <span className="text-ink">{r.reason}</span>
                <span className="font-bold text-brand">{r.count}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Objections by Paywall Moment
          </h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {agg.byMoment.map((m) => (
              <li key={m.moment} className="flex justify-between py-2">
                <span className="font-mono text-xs text-ink">{m.moment}</span>
                <span className="font-bold text-brand">{m.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
