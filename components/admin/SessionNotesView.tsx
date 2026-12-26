"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import type { RouteNoteGroup } from "@/lib/admin/measurement";
import { createSessionNoteAction } from "@/app/(app)/admin/notes/actions";

export function SessionNotesView({
  users,
  groups,
}: {
  users: Array<{ id: string; label: string }>;
  groups: RouteNoteGroup[];
}) {
  const [userId, setUserId] = useState("");
  const [route, setRoute] = useState("/onboarding");
  const [frictionPoint, setFrictionPoint] = useState("");
  const [verbatimQuote, setVerbatimQuote] = useState("");
  const [severity, setSeverity] = useState<"blocker" | "friction" | "nit">("friction");
  const [isPending, startTransition] = useTransition();
  const frictionRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createSessionNoteAction({
        userId: userId || null,
        route,
        frictionPoint,
        verbatimQuote,
        severity,
      });
      if (res.success) {
        setFrictionPoint("");
        setVerbatimQuote("");
        frictionRef.current?.focus();
      }
    });
  };

  const fieldClass =
    "h-10 w-full rounded-[12px] border border-border bg-surface px-3 text-sm text-ink focus:border-brand";

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] lg:col-span-5"
      >
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
          Fast Capture (Tab → Enter)
        </h2>

        <div>
          <label htmlFor="note-user" className="mb-1 block text-xs font-medium text-muted">
            Observed user (optional)
          </label>
          <select
            id="note-user"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className={fieldClass}
          >
            <option value="">Anonymous / Unlinked</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="note-route" className="mb-1 block text-xs font-medium text-muted">
            Route
          </label>
          <input
            id="note-route"
            type="text"
            required
            value={route}
            onChange={(e) => setRoute(e.target.value)}
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="note-friction" className="mb-1 block text-xs font-medium text-muted">
            Friction point
          </label>
          <input
            ref={frictionRef}
            id="note-friction"
            type="text"
            required
            value={frictionPoint}
            onChange={(e) => setFrictionPoint(e.target.value)}
            placeholder="e.g. Paused 8s on template selector"
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="note-quote" className="mb-1 block text-xs font-medium text-muted">
            Verbatim quote
          </label>
          <input
            id="note-quote"
            type="text"
            required
            value={verbatimQuote}
            onChange={(e) => setVerbatimQuote(e.target.value)}
            placeholder='"I thought this button would download a PDF"'
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="note-sev" className="mb-1 block text-xs font-medium text-muted">
            Severity
          </label>
          <select
            id="note-sev"
            value={severity}
            onChange={(e) =>
              setSeverity(e.target.value as "blocker" | "friction" | "nit")
            }
            className={fieldClass}
          >
            <option value="blocker">Blocker</option>
            <option value="friction">Friction</option>
            <option value="nit">Nit</option>
          </select>
        </div>

        <Button type="submit" variant="primary" size="md" disabled={isPending} className="w-full">
          Log note
        </Button>
      </form>

      <div className="space-y-4 lg:col-span-7">
        {groups.map((g) => (
          <div
            key={g.route}
            className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-ink">{g.route}</span>
              <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                {g.count} notes
              </span>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-muted">
              {g.lastThreeQuotes.map((q, i) => (
                <li key={i}>“{q}”</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
