import Link from "next/link";
import { Sparkles } from "lucide-react";
import { MILESTONE12_COPY } from "@/lib/copy/milestone12";
import type { SinceLastVisitSummary } from "@/lib/retention/what-changed";

export function SinceLastVisitCard({
  summary,
}: {
  summary: SinceLastVisitSummary;
}) {
  const copy = MILESTONE12_COPY.sinceLastVisit;

  return (
    <section
      aria-label={copy.heading}
      className="rounded-[16px] border border-brand/25 bg-surface p-5 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-center gap-2">
        <Sparkles aria-hidden="true" className="h-4 w-4 text-brand" />
        <h2 className="text-sm font-bold uppercase tracking-wide text-brand">
          {copy.heading}
        </h2>
      </div>

      {!summary.hasPriorGeneration ? (
        <p className="mt-2 text-sm text-muted">
          {copy.noPriorGen}{" "}
          <Link href="/generate" className="font-semibold text-brand hover:underline">
            Generate now →
          </Link>
        </p>
      ) : summary.totalChangesCount === 0 ? (
        <p className="mt-2 text-sm text-muted">{copy.noChanges}</p>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {summary.scoreDelta !== null && (
            <div className="rounded-[12px] border border-border bg-surface-alt/60 p-3">
              <p className="font-semibold text-ink">
                {copy.scoreDeltaLabel(summary.scoreDelta)}
              </p>
              <p className="mt-0.5 text-muted">Latest: {summary.latestScore}/100</p>
            </div>
          )}

          {summary.newIndustrySignals.length > 0 && (
            <div className="rounded-[12px] border border-border bg-surface-alt/60 p-3">
              <p className="font-semibold text-ink">{copy.industrySignalsLabel}</p>
              <p className="mt-0.5 text-muted">
                {summary.newIndustrySignals.join(", ")}
              </p>
            </div>
          )}

          <div className="rounded-[12px] border border-border bg-surface-alt/60 p-3">
            <p className="font-semibold text-ink">
              {copy.appUpdatesLabel(summary.updatedApplicationsCount)}
            </p>
            <Link href="/applications" className="mt-0.5 inline-block text-brand hover:underline">
              Open tracker →
            </Link>
          </div>

          <div className="rounded-[12px] border border-border bg-surface-alt/60 p-3">
            <p className="font-semibold text-ink">
              {copy.pendingActionsLabel(summary.pendingActions.length)}
            </p>
            {summary.pendingActions[0] && (
              <p className="mt-0.5 truncate text-muted">
                {summary.pendingActions[0].role} @ {summary.pendingActions[0].company}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
