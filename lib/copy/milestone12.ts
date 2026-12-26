export const MILESTONE12_COPY = {
  sinceLastVisit: {
    heading: "Since your last visit",
    noPriorGen: "Generate your first tailored resume to unlock weekly score and role updates.",
    noChanges: "Everything is up to date — no new changes since your last visit.",
    scoreDeltaLabel: (delta: number) =>
      `ATS score change: ${delta >= 0 ? "+" : ""}${delta} pts`,
    industrySignalsLabel: "New role signals",
    appUpdatesLabel: (count: number) =>
      `${count} application${count === 1 ? "" : "s"} updated`,
    pendingActionsLabel: (count: number) =>
      `${count} follow-up${count === 1 ? "" : "s"} due`,
  },
  streak: {
    summary: (total: number, weeks: number) =>
      `You've logged ${total} achievements over ${weeks} consecutive weeks.`,
  },
  sparkline: {
    heading: "Resume ATS score over time (90 days)",
    empty: "Generate 2+ resumes to track your ATS score progression.",
    starLabel: "Star to pin & keep past 90 days",
    starredLabel: "Starred (pinned & protected)",
  },
} as const;
