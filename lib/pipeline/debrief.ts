import { z } from "zod";
import type { DraftResume } from "./schemas";

export const DebriefNotesSchema = z.object({
  questionsAsked: z.array(z.string()).default([]),
  probedBulletIds: z.array(z.string()).default([]),
  resonatedBulletIds: z.array(z.string()).default([]),
  fellFlatBulletIds: z.array(z.string()).default([]),
  summaryNotes: z.string().max(2000).default(""),
});

export type DebriefNotes = z.infer<typeof DebriefNotesSchema>;

export interface EvidenceSignalRow {
  bulletId: string;
  bulletText: string;
  weight: number;
  resonatedCount: number;
  fellFlatCount: number;
}

export function computeEvidenceSignalUpdates(
  debrief: DebriefNotes,
  bulletLookup: Map<string, string>
): EvidenceSignalRow[] {
  const updates = new Map<string, EvidenceSignalRow>();

  const ensure = (id: string) => {
    if (!updates.has(id)) {
      updates.set(id, {
        bulletId: id,
        bulletText: bulletLookup.get(id) ?? id,
        weight: 0,
        resonatedCount: 0,
        fellFlatCount: 0,
      });
    }
    return updates.get(id)!;
  };

  for (const id of debrief.resonatedBulletIds) {
    const row = ensure(id);
    row.weight += 1;
    row.resonatedCount += 1;
  }
  for (const id of debrief.fellFlatBulletIds) {
    const row = ensure(id);
    row.weight -= 1;
    row.fellFlatCount += 1;
  }

  return Array.from(updates.values());
}

/**
 * Re-orders bullets within work & projects using per-user debrief evidence_signals
 * for the target role family. Highest-weight bullets move to the top.
 */
export function applyEvidenceSignalsToDraft(
  draft: DraftResume,
  signals: Array<{ bulletId: string; bulletText: string; weight: number }>
): DraftResume {
  if (signals.length === 0) return draft;
  const weightById = new Map(signals.map((s) => [s.bulletId, s.weight]));
  const weightByText = new Map(signals.map((s) => [s.bulletText, s.weight]));

  const scoreOf = (b: { bulletId: string; text: string }) =>
    weightById.get(b.bulletId) ?? weightByText.get(b.text) ?? 0;

  return {
    ...draft,
    work: draft.work.map((w) => ({
      ...w,
      bullets: [...w.bullets].sort((a, b) => scoreOf(b) - scoreOf(a)),
    })),
    projects: draft.projects.map((p) => ({
      ...p,
      bullets: [...p.bullets].sort((a, b) => scoreOf(b) - scoreOf(a)),
    })),
    provenance: [...draft.provenance].sort((a, b) => scoreOf(b) - scoreOf(a)),
  };
}
