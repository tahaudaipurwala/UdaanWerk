"use client";

import { useState, useTransition } from "react";
import type { CostDashboardData } from "@/lib/admin/cost-dashboard";
import { removeUnusedFeatureAction } from "@/app/(app)/admin/cost/actions";
import { Button } from "@/components/ui/Button";

export function CostDashboardView({ data }: { data: CostDashboardData }) {
  const [removedKeys, setRemovedKeys] = useState<Set<string>>(
    () => new Set(data.unusedFeatures.filter((f) => f.alreadyRemoved).map((f) => f.flagKey))
  );
  const [isPending, startTransition] = useTransition();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  function handleRemove(flagKey: string, label: string) {
    startTransition(async () => {
      const res = await removeUnusedFeatureAction(flagKey);
      if (res.ok) {
        setRemovedKeys((prev) => new Set(prev).add(flagKey));
        setStatusMsg(`Gated off "${label}" (${flagKey}) for all users.`);
      } else {
        setStatusMsg(res.error);
      }
    });
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-ink">
          LLM Cost &amp; Cache Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted">
          Monthly cost per user, per pipeline stage, per model, cache hit rates, and unused feature removal (&lt; 2% adoption).
        </p>
      </div>

      {data.threeDayAlert.active && (
        <div
          role="alert"
          className="rounded-[12px] border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <p className="font-bold">{data.threeDayAlert.emailSubject}</p>
          <p className="mt-1 text-xs">{data.threeDayAlert.emailBody}</p>
        </div>
      )}

      {statusMsg && (
        <p className="rounded-[10px] bg-surface-alt px-3 py-2 text-xs font-medium text-ink">
          {statusMsg}
        </p>
      )}

      {/* Per Stage & Per Model */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Cost &amp; Cache Hit Rate per Stage
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="py-2 pr-3">Stage</th>
                  <th className="py-2 pr-3">Cost (USD)</th>
                  <th className="py-2 pr-3">Tokens</th>
                  <th className="py-2">Cache Hit Rate</th>
                </tr>
              </thead>
              <tbody>
                {data.perStage.map((s) => (
                  <tr key={s.stage} className="border-b border-border/60">
                    <td className="py-2 pr-3 font-semibold capitalize text-ink">{s.stage}</td>
                    <td className="py-2 pr-3">${s.costUsd.toFixed(4)}</td>
                    <td className="py-2 pr-3">
                      {(s.inputTokens + s.outputTokens).toLocaleString()}
                    </td>
                    <td className="py-2 font-semibold text-brand">{s.cacheHitRatePct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Cost &amp; Tokens per Model
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="py-2 pr-3">Model</th>
                  <th className="py-2 pr-3">Calls</th>
                  <th className="py-2 pr-3">In / Out Tokens</th>
                  <th className="py-2">Cost (USD)</th>
                </tr>
              </thead>
              <tbody>
                {data.perModel.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-3 text-muted">
                      No generations recorded this month.
                    </td>
                  </tr>
                ) : (
                  data.perModel.map((m) => (
                    <tr key={m.model} className="border-b border-border/60">
                      <td className="py-2 pr-3 font-mono font-semibold text-ink">{m.model}</td>
                      <td className="py-2 pr-3">{m.calls}</td>
                      <td className="py-2 pr-3">
                        {m.inputTokens.toLocaleString()} / {m.outputTokens.toLocaleString()}
                      </td>
                      <td className="py-2 font-semibold">${m.costUsd.toFixed(4)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Per User */}
      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Cost &amp; Cache Hit Rate per User (This Month)
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-3">User ID</th>
                <th className="py-2 pr-3">Cost (USD)</th>
                <th className="py-2 pr-3">Tokens Used</th>
                <th className="py-2">Cache Hit Rate</th>
              </tr>
            </thead>
            <tbody>
              {data.perUser.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-3 text-muted">
                    No user token usage recorded this month.
                  </td>
                </tr>
              ) : (
                data.perUser.map((u) => (
                  <tr key={u.userId} className="border-b border-border/60">
                    <td className="py-2 pr-3 font-mono text-ink">{u.userId.slice(0, 12)}…</td>
                    <td className="py-2 pr-3 font-semibold">${u.costUsd.toFixed(4)}</td>
                    <td className="py-2 pr-3">{u.totalTokens.toLocaleString()}</td>
                    <td className="py-2 font-semibold text-brand">{u.cacheHitRatePct}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Kill Unused Features (<2% adoption) */}
      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Unused Features (&lt; 2% of Activated Users)
        </h2>
        <div className="mt-3 space-y-2">
          {data.unusedFeatures.length === 0 ? (
            <p className="text-xs text-muted">
              No features below 2% adoption among activated users.
            </p>
          ) : (
            data.unusedFeatures.map((feat) => {
              const isRemoved = removedKeys.has(feat.flagKey);
              return (
                <div
                  key={feat.flagKey}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-surface-alt/50 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      {feat.label} <span className="font-mono text-muted">({feat.flagKey})</span>
                    </p>
                    <p className="text-muted">
                      {feat.activatedUsersUsing}/{feat.totalActivatedUsers} activated users ({feat.adoptionPct}%)
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending || isRemoved}
                    onClick={() => handleRemove(feat.flagKey, feat.label)}
                  >
                    {isRemoved ? "Removed (Gated Off)" : "Remove feature"}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
