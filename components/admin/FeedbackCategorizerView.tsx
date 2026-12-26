"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { SUPPORT_CATEGORIES } from "@/lib/admin/measurement";
import { updateFeedbackItemAction } from "@/app/(app)/admin/feedback/actions";

interface FeedbackRow {
  id: string;
  route: string;
  message: string;
  category: string | null;
  count_toward_m11: boolean;
}

export function FeedbackCategorizerView({
  initialRows,
}: {
  initialRows: FeedbackRow[];
}) {
  const [rows, setRows] = useState(initialRows);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategory, setBulkCategory] = useState<string>("onboarding");
  const [isPending, startTransition] = useTransition();

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const applyUpdate = (ids: string[], category?: string, countTowardM11?: boolean) => {
    setRows((prev) =>
      prev.map((r) =>
        ids.includes(r.id)
          ? {
              ...r,
              category: category ?? r.category,
              count_toward_m11: countTowardM11 ?? r.count_toward_m11,
            }
          : r
      )
    );
    startTransition(async () => {
      await updateFeedbackItemAction({ ids, category, countTowardM11 });
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-[16px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
        <span className="text-xs font-semibold text-muted">
          {selectedIds.length} selected
        </span>
        <select
          aria-label="Bulk category"
          value={bulkCategory}
          onChange={(e) => setBulkCategory(e.target.value)}
          className="h-9 rounded-[10px] border border-border bg-surface px-3 text-xs text-ink"
        >
          {SUPPORT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending || selectedIds.length === 0}
          onClick={() => applyUpdate(selectedIds, bulkCategory, undefined)}
        >
          Set category
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={isPending || selectedIds.length === 0}
          onClick={() => applyUpdate(selectedIds, undefined, true)}
        >
          Mark as considered (M11)
        </Button>
      </div>

      <div className="divide-y divide-border rounded-[16px] border border-border bg-surface shadow-[var(--shadow-card)]">
        {rows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-4 text-sm">
            <label className="flex min-w-0 flex-1 items-start gap-3">
              <input
                type="checkbox"
                checked={selectedIds.includes(r.id)}
                onChange={() => toggleSelect(r.id)}
                className="mt-1"
              />
              <div>
                <p className="font-mono text-xs text-muted">{r.route}</p>
                <p className="text-ink">{r.message}</p>
              </div>
            </label>

            <div className="flex items-center gap-3">
              <select
                aria-label={`Category for ${r.id}`}
                value={r.category ?? "other"}
                onChange={(e) => applyUpdate([r.id], e.target.value, undefined)}
                className="h-8 rounded-[10px] border border-border bg-surface px-2.5 text-xs text-ink"
              >
                {SUPPORT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-1.5 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={r.count_toward_m11}
                  onChange={(e) => applyUpdate([r.id], undefined, e.target.checked)}
                />
                <span>Count toward M11</span>
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
