"use client";

import { useState, useTransition } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE8_COPY } from "@/lib/copy/milestone8";
import type { EvidenceSignalRow } from "@/lib/pipeline/debrief";
import { saveApplicationDebrief } from "@/app/(app)/applications/[id]/debrief/actions";

export function DebriefForm({
  applicationId,
  roleFamily,
  bullets,
  initialQuestions,
  initialResonated,
  initialFellFlat,
  initialNotes,
}: {
  applicationId: string;
  roleFamily: string;
  bullets: Array<{ bulletId: string; text: string }>;
  initialQuestions: string[];
  initialResonated: string[];
  initialFellFlat: string[];
  initialNotes: string;
}) {
  const copy = MILESTONE8_COPY.debrief;
  const [questionsText, setQuestionsText] = useState(initialQuestions.join("\n"));
  const [resonated, setResonated] = useState<string[]>(initialResonated);
  const [fellFlat, setFellFlat] = useState<string[]>(initialFellFlat);
  const [notes, setNotes] = useState(initialNotes);
  const [updates, setUpdates] = useState<EvidenceSignalRow[]>([]);
  const [isPending, startTransition] = useTransition();

  const toggle = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const bulletTexts: Record<string, string> = {};
    for (const b of bullets) bulletTexts[b.bulletId] = b.text;

    startTransition(async () => {
      const res = await saveApplicationDebrief({
        applicationId,
        roleFamily,
        questionsAsked: questionsText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean),
        resonatedBulletIds: resonated,
        fellFlatBulletIds: fellFlat,
        summaryNotes: notes,
        bulletTexts,
      });
      if (res.success && res.updates) {
        setUpdates(res.updates);
      }
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] lg:col-span-7"
      >
        <div>
          <label htmlFor="debrief-qs" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.questionsLabel}
          </label>
          <textarea
            id="debrief-qs"
            rows={4}
            value={questionsText}
            onChange={(e) => setQuestionsText(e.target.value)}
            className="w-full rounded-[12px] border border-border bg-surface p-3 text-sm text-ink focus:border-brand resize-y"
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.resonatedLabel}
          </p>
          {bullets.map((b) => (
            <label key={`res-${b.bulletId}`} className="flex items-start gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={resonated.includes(b.bulletId)}
                onChange={() => toggle(resonated, setResonated, b.bulletId)}
                className="mt-1"
              />
              <span>{b.text}</span>
            </label>
          ))}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.fellFlatLabel}
          </p>
          {bullets.map((b) => (
            <label key={`flat-${b.bulletId}`} className="flex items-start gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={fellFlat.includes(b.bulletId)}
                onChange={() => toggle(fellFlat, setFellFlat, b.bulletId)}
                className="mt-1"
              />
              <span>{b.text}</span>
            </label>
          ))}
        </div>

        <div>
          <label htmlFor="debrief-notes" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.notesLabel}
          </label>
          <textarea
            id="debrief-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-[12px] border border-border bg-surface p-3 text-sm text-ink focus:border-brand resize-y"
          />
        </div>

        <Button type="submit" variant="primary" size="md" disabled={isPending}>
          {copy.saveButton}
        </Button>
      </form>

      {/* What this changed */}
      <aside className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] lg:col-span-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          {copy.whatChangedHeading}
        </h2>
        {updates.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{copy.noChangesYet}</p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {updates.map((u) => (
              <li
                key={u.bulletId}
                className="flex items-start justify-between gap-3 rounded-[12px] border border-border bg-surface-alt/60 p-3 text-xs"
              >
                <span className="text-ink">{u.bulletText}</span>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 font-bold ${
                    u.weight >= 0 ? "text-emerald-700" : "text-accent-600"
                  }`}
                >
                  {u.weight >= 0 ? (
                    <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  {u.weight > 0 ? `+${u.weight}` : u.weight}
                </span>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
