import { createAdminClient } from "@/lib/supabase/admin";
import { isCostPerPayingUserAlert } from "@/lib/billing/costs";

export const dynamic = "force-dynamic";

export default async function AdminFlagsAndCostPage() {
  const admin = createAdminClient();
  const [flagsRes, gensRes, subsRes] = await Promise.all([
    admin.from("feature_flags").select("*").order("key"),
    admin.from("generations").select("user_id, cost_usd_estimate").limit(2000),
    admin.from("subscriptions").select("user_id, plan, status, seats"),
  ]);

  const gens = gensRes.data ?? [];
  const subs = subsRes.data ?? [];
  const totalCost = gens.reduce((acc, g) => acc + Number(g.cost_usd_estimate ?? 0), 0);
  const activeUsers = new Set(gens.map((g) => g.user_id)).size;
  const payingSubs = subs.filter((s) => s.plan !== "free" && s.status === "active");
  const payingRevenue = payingSubs.reduce(
    (acc, s) => acc + (s.plan === "pro" ? 12 : 8 * Math.max(3, s.seats)),
    0
  );
  const payingUserIds = new Set(payingSubs.map((s) => s.user_id));
  const payingCost = gens
    .filter((g) => payingUserIds.has(g.user_id))
    .reduce((acc, g) => acc + Number(g.cost_usd_estimate ?? 0), 0);

  const costPerGen = gens.length === 0 ? 0 : totalCost / gens.length;
  const costPerActiveUser = activeUsers === 0 ? 0 : totalCost / activeUsers;
  const costPerPayingUser =
    payingUserIds.size === 0 ? 0 : payingCost / payingUserIds.size;
  const alertTriggered = isCostPerPayingUserAlert(payingCost, payingRevenue);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          Feature Flags &amp; Cost Guardrails
        </h1>
        <p className="mt-1 text-sm text-muted">
          Live unit economics and rollout flags.
        </p>
      </div>

      {alertTriggered && (
        <div role="alert" className="rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          Alert: LLM cost per paying user exceeds 15% of revenue.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs uppercase text-muted">Cost / generation</p>
          <p className="mt-1 text-2xl font-bold text-ink">${costPerGen.toFixed(4)}</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs uppercase text-muted">Cost / active user</p>
          <p className="mt-1 text-2xl font-bold text-ink">${costPerActiveUser.toFixed(4)}</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs uppercase text-muted">Cost / paying user</p>
          <p className="mt-1 text-2xl font-bold text-ink">${costPerPayingUser.toFixed(4)}</p>
        </div>
      </div>

      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Feature Flags
        </h2>
        <ul className="mt-3 divide-y divide-border text-sm">
          {(flagsRes.data ?? []).map((f) => (
            <li key={f.key} className="flex items-center justify-between py-2.5">
              <span className="font-mono text-xs text-ink">{f.key}</span>
              <span className="text-xs font-semibold text-brand">
                {f.enabled ? `ON (${f.rollout_pct}%)` : "OFF"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
