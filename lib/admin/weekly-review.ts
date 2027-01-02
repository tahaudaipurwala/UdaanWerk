export interface WeeklyReviewSubmission {
  whatChanged: string;
  metricMovedMost: string;
  topQuotes: string[];
  oneThingToShip: string;
  oneThingToKill: string;
  willNotBuild: string;
}

export function validateWeeklyReview(
  input: WeeklyReviewSubmission,
): { ok: true } | { ok: false; error: string } {
  if (!input.oneThingToKill || input.oneThingToKill.trim().length < 3) {
    return {
      ok: false,
      error: "The 'kill' field is required: you must name one thing to stop doing this week.",
    };
  }
  if (!input.whatChanged.trim() || !input.oneThingToShip.trim()) {
    return {
      ok: false,
      error: "What changed and the one thing to ship are required.",
    };
  }
  return { ok: true };
}
