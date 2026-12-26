export interface SessionNoteRow {
  id: string;
  route: string;
  friction_point: string;
  verbatim_quote: string;
  severity: "blocker" | "friction" | "nit";
  created_at: string;
}

export interface RouteNoteGroup {
  route: string;
  count: number;
  lastThreeQuotes: string[];
}

export function groupSessionNotesByRoute(
  notes: SessionNoteRow[]
): RouteNoteGroup[] {
  const sorted = [...notes].sort((a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
  const map = new Map<string, SessionNoteRow[]>();

  for (const note of sorted) {
    const arr = map.get(note.route) ?? [];
    arr.push(note);
    map.set(note.route, arr);
  }

  return Array.from(map.entries())
    .map(([route, items]) => ({
      route,
      count: items.length,
      lastThreeQuotes: items.slice(0, 3).map((i) => i.verbatim_quote),
    }))
    .sort((a, b) => b.count - a.count);
}

export interface TimelineEvent {
  id: string;
  kind: "funnel" | "generation" | "session_note" | "support";
  timestamp: string;
  title: string;
  detail: string;
}

export function buildUserTimeline(input: {
  funnelEvents: Array<{ id: number; step: string; created_at: string }>;
  generations: Array<{ id: string; score: number | null; template_id: string | null; created_at: string }>;
  sessionNotes: Array<{ id: string; route: string; friction_point: string; severity: string; created_at: string }>;
  supportMessages: Array<{ id: number; direction: string; body: string; created_at: string }>;
}): TimelineEvent[] {
  const events: TimelineEvent[] = [
    ...input.funnelEvents.map((f) => ({
      id: `funnel-${f.id}`,
      kind: "funnel" as const,
      timestamp: f.created_at,
      title: `Funnel: ${f.step}`,
      detail: f.step,
    })),
    ...input.generations.map((g) => ({
      id: `gen-${g.id}`,
      kind: "generation" as const,
      timestamp: g.created_at,
      title: `Generation (${g.template_id ?? "plain-ats"})`,
      detail: `ATS score: ${g.score ?? "—"}`,
    })),
    ...input.sessionNotes.map((n) => ({
      id: `note-${n.id}`,
      kind: "session_note" as const,
      timestamp: n.created_at,
      title: `Session note [${n.severity}] on ${n.route}`,
      detail: n.friction_point,
    })),
    ...input.supportMessages.map((m) => ({
      id: `sup-${m.id}`,
      kind: "support" as const,
      timestamp: m.created_at,
      title: `Support (${m.direction})`,
      detail: m.body.slice(0, 140),
    })),
  ];

  return events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

export const SUPPORT_CATEGORIES = [
  "onboarding",
  "output_quality",
  "bug",
  "feature_request",
  "billing",
  "other",
] as const;

export function groupSupportThreadsByCategory(
  threads: Array<{ category: string }>
): Array<{ category: string; count: number }> {
  const counts = new Map<string, number>();
  for (const cat of SUPPORT_CATEGORIES) counts.set(cat, 0);
  for (const t of threads) {
    counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([category, count]) => ({
    category,
    count,
  }));
}
