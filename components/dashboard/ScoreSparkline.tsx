"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { MILESTONE12_COPY } from "@/lib/copy/milestone12";
import { toggleStarGeneration } from "@/app/(app)/dashboard/actions";

export interface SparklinePoint {
  id: string;
  score: number;
  templateId: string;
  starred: boolean;
  createdAt: string;
}

export function ScoreSparkline({
  initialPoints,
}: {
  initialPoints: SparklinePoint[];
}) {
  const copy = MILESTONE12_COPY.sparkline;
  const [points, setPoints] = useState(initialPoints);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  const ordered = [...points].reverse(); // oldest -> newest left-to-right

  const handleToggleStar = (id: string, current: boolean) => {
    setPoints((prev) =>
      prev.map((p) => (p.id === id ? { ...p, starred: !current } : p))
    );
    startTransition(async () => {
      await toggleStarGeneration(id, !current);
    });
  };

  if (ordered.length === 0) {
    return (
      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          {copy.heading}
        </h2>
        <p className="mt-2 text-sm text-muted">{copy.empty}</p>
      </div>
    );
  }

  const width = 460;
  const height = 80;
  const pad = 10;
  const coords = ordered.map((pt, idx) => {
    const x =
      ordered.length === 1
        ? width / 2
        : pad + (idx / (ordered.length - 1)) * (width - pad * 2);
    const y = height - pad - (Math.max(0, Math.min(100, pt.score)) / 100) * (height - pad * 2);
    return { x, y, pt };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const activePoint =
    hoveredIdx !== null ? coords[hoveredIdx]?.pt : ordered[ordered.length - 1];

  return (
    <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          {copy.heading}
        </h2>
        {activePoint && (
          <span className="text-xs font-medium text-ink">
            {activePoint.score}/100 · {activePoint.templateId} ·{" "}
            {new Date(activePoint.createdAt).toLocaleDateString()}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-20 w-full overflow-visible"
        role="img"
        aria-label={copy.heading}
      >
        {ordered.length > 1 && (
          <polyline
            fill="none"
            stroke="var(--color-brand)"
            strokeWidth="2.5"
            points={polyline}
          />
        )}
        {coords.map((c, idx) => (
          <circle
            key={c.pt.id}
            cx={c.x}
            cy={c.y}
            r={hoveredIdx === idx ? 5 : 3.5}
            fill={c.pt.starred ? "var(--color-accent)" : "var(--color-brand)"}
            className="cursor-pointer"
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          />
        ))}
      </svg>

      <div className="space-y-2 border-t border-border pt-3">
        {points.slice(0, 4).map((p) => (
          <div key={p.id} className="flex items-center justify-between text-xs">
            <span className="text-ink">
              <strong>{p.score}/100</strong> · {p.templateId}
            </span>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleToggleStar(p.id, p.starred)}
              aria-label={p.starred ? copy.starredLabel : copy.starLabel}
              className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-ink hover:border-brand"
            >
              <Star
                aria-hidden="true"
                className={`h-3 w-3 ${p.starred ? "fill-accent text-accent" : "text-muted"}`}
              />
              {p.starred ? "Starred" : "Star"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
