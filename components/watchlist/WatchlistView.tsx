"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";
import { addWatchlistCompany } from "@/app/(app)/watchlist/actions";

interface WatchlistRow {
  id: string;
  company_name: string;
  careers_url: string;
  last_checked_at: string | null;
}

interface DigestEvent {
  id: string;
  kind: string;
  source_url: string;
  summary: string;
  occurred_on: string;
}

export function WatchlistView({
  companies,
  events,
}: {
  companies: WatchlistRow[];
  events: DigestEvent[];
}) {
  const copy = MILESTONE9_COPY.watchlist;
  const [companyName, setCompanyName] = useState("");
  const [careersUrl, setCareersUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await addWatchlistCompany({ companyName, careersUrl });
      if (!res.success) {
        setError(res.error ?? "Failed to add company.");
        return;
      }
      setCompanyName("");
      setCareersUrl("");
    });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="flex flex-wrap items-end gap-3 rounded-[16px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
      >
        <input
          type="text"
          required
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          placeholder={copy.companyPlaceholder}
          className="h-10 flex-1 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink"
        />
        <input
          type="url"
          required
          value={careersUrl}
          onChange={(e) => setCareersUrl(e.target.value)}
          placeholder={copy.urlPlaceholder}
          className="h-10 flex-1 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink"
        />
        <Button type="submit" variant="primary" size="sm" disabled={isPending}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          {copy.addButton}
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-sm font-medium text-accent-600">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {companies.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-[12px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{c.company_name}</p>
                <a
                  href={c.careers_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate text-xs text-brand hover:underline"
                >
                  {c.careers_url}
                </a>
              </div>
              <Trash2 aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" />
            </div>
          ))}
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] lg:col-span-7">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            {copy.digestHeading}
          </h2>
          {events.length === 0 ? (
            <p className="mt-3 text-sm text-muted">{copy.digestEmpty}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {events.map((ev) => (
                <li key={ev.id} className="rounded-[12px] border border-border bg-surface-alt/60 p-3 text-sm">
                  <p className="font-medium text-ink">{ev.summary}</p>
                  <div className="mt-1 flex items-center justify-between text-xs text-muted">
                    <span>{ev.kind} · {ev.occurred_on}</span>
                    <a href={ev.source_url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">
                      Careers page →
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
