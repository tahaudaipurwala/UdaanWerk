import industryKb from "@/lib/knowledge/industry.v1.json";
import type { RoleFamily } from "@/lib/pipeline/schemas";

export interface SinceLastVisitSummary {
  hasPriorGeneration: boolean;
  scoreDelta: number | null;
  latestScore: number | null;
  newIndustrySignals: string[];
  updatedApplicationsCount: number;
  pendingActions: Array<{ id: string; company: string; role: string; nextActionOn: string }>;
  totalChangesCount: number;
}

export function buildSinceLastVisitSummary(input: {
  lastVisitedAt: string;
  roleFamily: RoleFamily;
  generations: Array<{ score: number | null; created_at: string }>;
  applications: Array<{
    id: string;
    company: string;
    role: string;
    updated_at: string;
    next_action_on: string | null;
  }>;
}): SinceLastVisitSummary {
  const hasPriorGeneration = input.generations.length > 0;
  const latestScore = input.generations[0]?.score ?? null;
  const prevScore = input.generations[1]?.score ?? null;
  const scoreDelta =
    latestScore !== null && prevScore !== null ? latestScore - prevScore : null;

  const lastVisitMs = new Date(input.lastVisitedAt).getTime();
  const updatedApplicationsCount = input.applications.filter(
    (a) => new Date(a.updated_at).getTime() > lastVisitMs
  ).length;

  const today = new Date().toISOString().slice(0, 10);
  const pendingActions = input.applications
    .filter((a) => a.next_action_on && a.next_action_on <= today)
    .map((a) => ({
      id: a.id,
      company: a.company,
      role: a.role,
      nextActionOn: a.next_action_on!,
    }));

  const newIndustrySignals = hasPriorGeneration
    ? industryKb.roleFamilies[input.roleFamily].currentTerminology.slice(0, 3)
    : [];

  const totalChangesCount =
    (scoreDelta !== null && scoreDelta !== 0 ? 1 : 0) +
    updatedApplicationsCount +
    pendingActions.length +
    newIndustrySignals.length;

  return {
    hasPriorGeneration,
    scoreDelta,
    latestScore,
    newIndustrySignals,
    updatedApplicationsCount,
    pendingActions,
    totalChangesCount,
  };
}

/**
 * Computes consecutive weeks with >= 1 logged achievement.
 * Streak UI is shown only when consecutiveWeeks >= 3.
 */
export function computeConsecutiveWeekStreak(
  achievementDates: string[],
  now = new Date()
): {
  totalAchievements: number;
  consecutiveWeeks: number;
  showStreak: boolean;
} {
  const totalAchievements = achievementDates.length;
  if (totalAchievements === 0) {
    return { totalAchievements: 0, consecutiveWeeks: 0, showStreak: false };
  }

  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const nowWeek = Math.floor(now.getTime() / weekMs);
  const activeWeeks = new Set(
    achievementDates.map((d) => Math.floor(new Date(d).getTime() / weekMs))
  );

  let streak = 0;
  let cursor = activeWeeks.has(nowWeek) ? nowWeek : nowWeek - 1;
  while (activeWeeks.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }

  return {
    totalAchievements,
    consecutiveWeeks: streak,
    showStreak: streak >= 3,
  };
}
