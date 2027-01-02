"use client";

import { useState, useTransition } from "react";
import type { WeeklySnapshot } from "@/lib/admin/weekly";
import { validateWeeklyReview } from "@/lib/admin/weekly-review";
import { addNoteToBacklogAction } from "@/app/(app)/admin/weekly/actions";
import { Button } from "@/components/ui/Button";

function Sparkline({ data }: { data: number[] }) {
  const width = 120;
  const height = 28;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = Math.max(max - min, 1);
  const points = data
    .map((val, idx) => {
      const x = (idx / Math.max(data.length - 1, 1)) * (width - 4) + 2;
      const y = height - 4 - ((val - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible text-brand"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

const DOT_CLASS = {
  green: "bg-success",
  amber: "bg-accent",
  red: "bg-red-600",
} as const;

export function WeeklyDashboardView({ snapshot }: { snapshot: WeeklySnapshot }) {
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Inline Monday review quick-validator state
  const [whatChanged, setWhatChanged] = useState("");
  const [oneThingToShip, setOneThingToShip] = useState("");
  const [oneThingToKill, setOneThingToKill] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSaved, setReviewSaved] = useState(false);

  function handleAddToBacklog(note: WeeklySnapshot["topSessionNotes"][number]) {
    startTransition(async () => {
      const res = await addNoteToBacklogAction({
        route: note.route,
        severity: note.severity,
        frictionPoint: note.friction_point,
        verbatimQuote: note.verbatim_quote,
      });
      if (res.ok) {
        setAddedIds((prev) => new Set(prev).add(note.id));
        setFeedbackMsg(`Added ${note.route} note to docs/backlog.md.`);
      } else {
        setFeedbackMsg(res.error);
      }
    });
  }

  function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewError(null);
    setReviewSaved(false);
    const check = validateWeeklyReview({
      whatChanged,
      metricMovedMost: snapshot.metrics[0]?.label ?? "",
      topQuotes: snapshot.topSessionNotes.map((n) => n.verbatim_quote),
      oneThingToShip,
      oneThingToKill,
      willNotBuild: oneThingToKill,
    });
    if (!check.ok) {
      setReviewError(check.error);
      return;
    }
    setReviewSaved(true);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-ink">
            Monday Weekly Review
          </h1>
          <p className="text-xs text-muted">
            M10 funnel thresholds + 12-week trend sparklines + top session blockers.
          </p>
        </div>
        {feedbackMsg && (
          <p className="rounded-[10px] bg-surface-alt px-3 py-1.5 text-xs font-medium text-ink">
            {feedbackMsg}
          </p>
        )}
      </div>

      {/* Block A: 4 M10 Metrics + WoW delta + 12-week sparklines */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {snapshot.metrics.map((m) => (
          <div
            key={m.key}
            className="rounded-[14px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted">{m.label}</span>
              <span
                className={`h-2.5 w-2.5 rounded-full ${DOT_CLASS[m.status]}`}
                title={`Status: ${m.status}`}
                aria-label={`Status: ${m.status}`}
              />
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div>
                <p className="text-2xl font-bold text-ink">{m.valueLabel}</p>
                <p className="text-[11px] font-medium text-muted">{m.deltaLabel}</p>
              </div>
              <Sparkline data={m.sparkline} />
            </div>
          </div>
        ))}
      </div>

      {/* Blocks B, C, D in a single row on 1440px */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Block B: New signups & top 3 referrers */}
        <div className="rounded-[14px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
            Block B · Acquisition This Week
          </h2>
          <p className="mt-2 text-3xl font-bold text-ink">
            {snapshot.newSignupsThisWeek}
            <span className="ml-2 text-xs font-normal text-muted">new signups</span>
          </p>
          <div className="mt-3 space-y-1.5">
            <p className="text-xs font-semibold text-ink">Top 3 referrers</p>
            {snapshot.topReferrers.length === 0 ? (
              <p className="text-xs text-muted">No referrer events recorded this week.</p>
            ) : (
              snapshot.topReferrers.map((r) => (
                <div
                  key={r.referrer}
                  className="flex items-center justify-between rounded-[8px] bg-surface-alt px-2.5 py-1.5 text-xs"
                >
                  <span className="font-medium text-ink">{r.referrer}</span>
                  <span className="font-bold text-brand">{r.count}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Block C: 3 highest-severity session notes */}
        <div className="rounded-[14px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
            Block C · Top Session Friction
          </h2>
          <div className="mt-2 space-y-2">
            {snapshot.topSessionNotes.length === 0 ? (
              <p className="text-xs text-muted">No session notes logged this week.</p>
            ) : (
              snapshot.topSessionNotes.map((note) => {
                const added = addedIds.has(note.id);
                return (
                  <div
                    key={note.id}
                    className="rounded-[10px] border border-border bg-surface-alt/50 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-ink">{note.route}</span>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold uppercase text-ink">
                        {note.severity}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-ink">
                      &ldquo;{note.verbatim_quote}&rdquo;
                    </p>
                    <div className="mt-1.5 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={isPending || added}
                        onClick={() => handleAddToBacklog(note)}
                        className="px-2 py-1 text-[11px]"
                      >
                        {added ? "Added ✓" : "Add to backlog"}
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Block D: Rotating Question of the Week + Required Kill Field */}
        <div className="rounded-[14px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
            Block D · Question of Week {snapshot.questionOfTheWeek.weekNumber}
          </h2>
          <p className="mt-2 text-sm font-bold text-brand">
            {snapshot.questionOfTheWeek.question}
          </p>

          <form onSubmit={handleReviewSubmit} className="mt-3 space-y-2">
            <input
              type="text"
              value={whatChanged}
              onChange={(e) => setWhatChanged(e.target.value)}
              placeholder="What changed this week (1 sentence)"
              aria-label="What changed this week"
              className="w-full rounded-[8px] border border-border bg-surface px-2.5 py-1.5 text-xs text-ink"
            />
            <input
              type="text"
              value={oneThingToShip}
              onChange={(e) => setOneThingToShip(e.target.value)}
              placeholder="One thing to ship this week"
              aria-label="One thing to ship this week"
              className="w-full rounded-[8px] border border-border bg-surface px-2.5 py-1.5 text-xs text-ink"
            />
            <input
              type="text"
              value={oneThingToKill}
              onChange={(e) => setOneThingToKill(e.target.value)}
              placeholder="One thing to KILL this week (required)"
              aria-label="One thing to kill this week"
              required
              className="w-full rounded-[8px] border border-border bg-surface px-2.5 py-1.5 text-xs text-ink"
            />
            {reviewError && <p className="text-[11px] font-medium text-red-700">{reviewError}</p>}
            {reviewSaved && (
              <p className="text-[11px] font-medium text-success">
                Weekly review validated with kill commitment.
              </p>
            )}
            <Button type="submit" variant="primary" className="w-full py-1.5 text-xs">
              Log Monday review
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
