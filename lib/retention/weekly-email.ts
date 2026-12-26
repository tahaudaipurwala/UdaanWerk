import industryKb from "@/lib/knowledge/industry.v1.json";
import type { RoleFamily } from "@/lib/pipeline/schemas";

export interface WeeklyEmailInput {
  displayName: string;
  emailUnsubscribed: boolean;
  hasGeneration: boolean;
  latestScore: number | null;
  previousScore: number | null;
  roleFamily: RoleFamily;
  achievementCount: number;
  starredResumeTitle?: string | null;
  appUrl: string;
  unsubscribeUrl: string;
}

export interface PlainTextEmail {
  subject: string;
  body: string;
}

export function buildWeeklyValueEmail(
  input: WeeklyEmailInput
): PlainTextEmail | null {
  if (input.emailUnsubscribed || !input.hasGeneration) {
    return null;
  }

  const delta =
    input.latestScore !== null && input.previousScore !== null
      ? input.latestScore - input.previousScore
      : 0;
  const deltaStr = delta >= 0 ? `+${delta}` : `${delta}`;

  const roleSignals = industryKb.roleFamilies[input.roleFamily].currentTerminology.slice(0, 3);

  const lines: string[] = [
    `Hi ${input.displayName || "there"},`,
    "",
    "1) Your resume this week",
    input.latestScore !== null
      ? `Latest ATS score: ${input.latestScore}/100 (${deltaStr} vs last week).`
      : "Your tailored resume is ready to review.",
    ...(input.starredResumeTitle
      ? [`Your best resume (starred): ${input.starredResumeTitle}`]
      : []),
    `Open dashboard: ${input.appUrl}/dashboard`,
    "",
    "2) New signals in your target role",
    ...roleSignals.map((s) => `  - ${s}`),
    `Tailor with new signals: ${input.appUrl}/generate`,
    "",
    "3) Achievement journal",
    `You have ${input.achievementCount} achievements logged — add 1 more?`,
    `Log 1 achievement: ${input.appUrl}/profile/journal`,
    "",
    `Unsubscribe (takes effect immediately): ${input.unsubscribeUrl}`,
  ];

  return {
    subject: "Your resume this week — UdaanWerk",
    body: lines.join("\n"),
  };
}
