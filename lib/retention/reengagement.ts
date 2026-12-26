export type ReengagementStage = "day3" | "day7" | "day14" | "day30";

export interface ReengagementCandidate {
  emailUnsubscribed: boolean;
  lastActivityAt: string;
  lastVisitedAt: string;
  sentStages: ReengagementStage[];
  targetRoleTitle: string;
  newKeywords: string[];
  appUrl: string;
  unsubscribeUrl: string;
  now?: Date;
}

export interface ReengagementEmail {
  stage: ReengagementStage;
  subject: string;
  body: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Selects the next plain-text re-engagement email in the Day 3/7/14/30 sequence.
 * Stops immediately on unsubscribe or any returning visit after lastActivityAt.
 */
export function selectNextReengagementEmail(
  input: ReengagementCandidate
): ReengagementEmail | null {
  if (input.emailUnsubscribed) return null;

  const nowMs = (input.now ?? new Date()).getTime();
  const lastActivityMs = new Date(input.lastActivityAt).getTime();
  const lastVisitedMs = new Date(input.lastVisitedAt).getTime();

  // Any returning visit after the inactive anchor stops the sequence
  if (lastVisitedMs > lastActivityMs) {
    return null;
  }

  const daysSince = (nowMs - lastActivityMs) / DAY_MS;
  const sent = new Set(input.sentStages);

  if (daysSince >= 30 && !sent.has("day30")) {
    return {
      stage: "day30",
      subject: "We haven't seen you in a while — here's what changed",
      body: [
        `New signals and templates are ready for ${input.targetRoleTitle}.`,
        `See what changed: ${input.appUrl}/dashboard`,
        `Unsubscribe: ${input.unsubscribeUrl}`,
      ].join("\n\n"),
    };
  }
  if (daysSince >= 14 && !sent.has("day14")) {
    return {
      stage: "day14",
      subject: "One thing you can do in 60 seconds",
      body: [
        "Log one recent achievement in your journal so your next tailored resume has fresher proof.",
        `Add 1 achievement: ${input.appUrl}/profile/journal`,
        `Unsubscribe: ${input.unsubscribeUrl}`,
      ].join("\n\n"),
    };
  }
  if (daysSince >= 7 && !sent.has("day7")) {
    const kws = input.newKeywords.slice(0, 3).join(", ") || "OpenTelemetry, Postgres, Go";
    return {
      stage: "day7",
      subject: `We found 3 new keywords for ${input.targetRoleTitle}`,
      body: [
        `Trending signals for ${input.targetRoleTitle}: ${kws}.`,
        `Update your resume: ${input.appUrl}/generate`,
        `Unsubscribe: ${input.unsubscribeUrl}`,
      ].join("\n\n"),
    };
  }
  if (daysSince >= 3 && !sent.has("day3")) {
    return {
      stage: "day3",
      subject: "Your last resume is ready to export",
      body: [
        "Your verified resume draft is ready for PDF or DOCX export.",
        `Export now: ${input.appUrl}/generate`,
        `Unsubscribe: ${input.unsubscribeUrl}`,
      ].join("\n\n"),
    };
  }

  return null;
}
