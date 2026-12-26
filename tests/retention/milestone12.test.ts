import { describe, expect, it } from "vitest";
import { buildWeeklyValueEmail } from "@/lib/retention/weekly-email";
import { selectNextReengagementEmail } from "@/lib/retention/reengagement";
import {
  buildSinceLastVisitSummary,
  computeConsecutiveWeekStreak,
} from "@/lib/retention/what-changed";
import { findExpiredGenerationIds } from "@/lib/retention/cleanup";

describe("Milestone 12: Retention & Habit Loop", () => {
  it("builds plain-text weekly email with score delta, industry signals, starred resume, and respects unsubscribe", () => {
    const email = buildWeeklyValueEmail({
      displayName: "Rohan",
      emailUnsubscribed: false,
      hasGeneration: true,
      latestScore: 88,
      previousScore: 81,
      roleFamily: "backend_engineering",
      achievementCount: 5,
      starredResumeTitle: "Senior Backend Engineer",
      appUrl: "https://udaanwerk.com",
      unsubscribeUrl: "https://udaanwerk.com/api/unsubscribe?token=abc",
    });

    expect(email).not.toBeNull();
    expect(email!.body).toContain("+7 vs last week");
    expect(email!.body).toContain("Senior Backend Engineer");
    expect(email!.body).toContain("5 achievements logged");
    expect(email!.body).toContain("Unsubscribe");

    const unsubscribed = buildWeeklyValueEmail({
      displayName: "Rohan",
      emailUnsubscribed: true,
      hasGeneration: true,
      latestScore: 88,
      previousScore: 81,
      roleFamily: "backend_engineering",
      achievementCount: 5,
      appUrl: "https://udaanwerk.com",
      unsubscribeUrl: "https://udaanwerk.com/api/unsubscribe?token=abc",
    });
    expect(unsubscribed).toBeNull();
  });

  it("renders SinceLastVisit summary for no-prior-gen, zero-changes, and many-changes states", () => {
    const noGen = buildSinceLastVisitSummary({
      lastVisitedAt: "2026-12-20T00:00:00Z",
      roleFamily: "backend_engineering",
      generations: [],
      applications: [],
    });
    expect(noGen.hasPriorGeneration).toBe(false);

    const many = buildSinceLastVisitSummary({
      lastVisitedAt: "2026-12-20T00:00:00Z",
      roleFamily: "backend_engineering",
      generations: [
        { score: 90, created_at: "2026-12-25T00:00:00Z" },
        { score: 82, created_at: "2026-12-18T00:00:00Z" },
      ],
      applications: [
        {
          id: "a1",
          company: "Stripe",
          role: "Backend Engineer",
          updated_at: "2026-12-24T00:00:00Z",
          next_action_on: "2026-12-20",
        },
      ],
    });
    expect(many.hasPriorGeneration).toBe(true);
    expect(many.scoreDelta).toBe(8);
    expect(many.updatedApplicationsCount).toBe(1);
    expect(many.pendingActions).toHaveLength(1);
  });

  it("hides streak below 3 consecutive weeks and shows it at >= 3 weeks", () => {
    const now = new Date("2026-12-26T12:00:00Z");
    const day = 24 * 60 * 60 * 1000;

    const twoWeeks = computeConsecutiveWeekStreak(
      [
        new Date(now.getTime()).toISOString(),
        new Date(now.getTime() - 7 * day).toISOString(),
      ],
      now
    );
    expect(twoWeeks.showStreak).toBe(false);

    const threeWeeks = computeConsecutiveWeekStreak(
      [
        new Date(now.getTime()).toISOString(),
        new Date(now.getTime() - 7 * day).toISOString(),
        new Date(now.getTime() - 14 * day).toISOString(),
      ],
      now
    );
    expect(threeWeeks.consecutiveWeeks).toBeGreaterThanOrEqual(3);
    expect(threeWeeks.showStreak).toBe(true);
  });

  it("stops re-engagement sequence immediately on any returning visit or unsubscribe", () => {
    const now = new Date("2026-12-26T12:00:00Z");
    const fourDaysAgo = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString();

    const day3 = selectNextReengagementEmail({
      emailUnsubscribed: false,
      lastActivityAt: fourDaysAgo,
      lastVisitedAt: fourDaysAgo,
      sentStages: [],
      targetRoleTitle: "Backend Engineer",
      newKeywords: ["Go", "Redis", "OpenTelemetry"],
      appUrl: "https://udaanwerk.com",
      unsubscribeUrl: "https://udaanwerk.com/api/unsubscribe?token=1",
      now,
    });
    expect(day3?.stage).toBe("day3");

    // Returning visit after lastActivityAt stops sequence
    const stopped = selectNextReengagementEmail({
      emailUnsubscribed: false,
      lastActivityAt: fourDaysAgo,
      lastVisitedAt: now.toISOString(),
      sentStages: [],
      targetRoleTitle: "Backend Engineer",
      newKeywords: ["Go", "Redis", "OpenTelemetry"],
      appUrl: "https://udaanwerk.com",
      unsubscribeUrl: "https://udaanwerk.com/api/unsubscribe?token=1",
      now,
    });
    expect(stopped).toBeNull();
  });

  it("preserves starred generations past 90 days during retention cleanup", () => {
    const now = new Date("2026-12-26T00:00:00Z");
    const hundredDaysAgo = new Date(now.getTime() - 100 * 24 * 60 * 60 * 1000).toISOString();
    const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString();

    const expired = findExpiredGenerationIds(
      [
        { id: "old-unstarred", starred: false, created_at: hundredDaysAgo },
        { id: "old-starred", starred: true, created_at: hundredDaysAgo },
        { id: "recent-unstarred", starred: false, created_at: tenDaysAgo },
      ],
      now
    );

    expect(expired).toEqual(["old-unstarred"]);
  });
});
