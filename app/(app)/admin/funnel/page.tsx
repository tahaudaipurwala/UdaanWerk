import { createAdminClient } from "@/lib/supabase/admin";
import {
  computeFunnelSummary,
  findStalledUsers,
  FUNNEL_STEPS,
  getFrictionReportTop3,
} from "@/lib/analytics/funnel";

export const dynamic = "force-dynamic";

export default async function AdminFunnelPage() {
  const admin = createAdminClient();
  const { data: events } = await admin
    .from("funnel_events")
    .select("user_id, step, metadata, created_at")
    .order("created_at", { ascending: true })
    .limit(5000);

  const safeEvents = (events ?? []).map((e) => ({
    user_id: e.user_id,
    step: e.step,
    metadata: (e.metadata ?? {}) as Record<string, unknown>,
    created_at: e.created_at,
  }));

  const summary = computeFunnelSummary(safeEvents);
  const frictionTop3 = getFrictionReportTop3(safeEvents);
  const stalledUsers = findStalledUsers(safeEvents);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          Onboarding &amp; Activation Funnel
        </h1>
        <p className="mt-1 text-sm text-muted">
          Activation = first_export within 7 days of signup ({summary.activatedUsers}/{summary.totalUsers} users · {summary.activationRatePct}%).
        </p>
      </div>

      {/* Friction Report */}
      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Friction Report — Top 3 Slowest Steps
        </h2>
        {frictionTop3.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No step duration telemetry recorded yet.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {frictionTop3.map((item) => (
              <li key={item.step} className="rounded-[12px] border border-border bg-surface-alt/60 p-3.5">
                <p className="font-mono text-xs text-ink">{item.step}</p>
                <p className="mt-1 text-lg font-bold text-brand">
                  {Math.round(item.medianDurationMs / 1000)}s median
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Step Counts */}
      <div className="overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-card)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-surface-alt text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3">Funnel Step</th>
              <th className="px-4 py-3">Unique Users</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {FUNNEL_STEPS.map((step) => (
              <tr key={step}>
                <td className="px-4 py-3 font-mono text-xs text-ink">{step}</td>
                <td className="px-4 py-3 font-semibold text-brand">{summary.stepCounts[step]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Stalled Users (24h-7d, no export) */}
      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Stalled Users (24h–7d since signup, no export) — {stalledUsers.length}
        </h2>
        {stalledUsers.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No stalled users in this window.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border text-xs">
            {stalledUsers.slice(0, 50).map((u) => (
              <li key={u.userId} className="flex items-center justify-between py-2">
                <span className="font-mono text-ink">{u.userId}</span>
                <span className="text-muted">Last step: {u.lastStep}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
