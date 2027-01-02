import { describe, it, expect } from "vitest";
import { analyzeFeedbackToMarkdown } from "@/lib/admin/analyze-feedback";
import {
  computeWeeklySnapshot,
  getMetricStatus,
  getQuestionOfTheWeek,
  validateWeeklyReview,
} from "@/lib/admin/weekly";
import type { SessionNoteAnalysisRow } from "@/lib/admin/analyze-feedback";

describe("analyzeFeedbackToMarkdown (M11 candidates)", () => {
  const baseDate = "2026-03-10T10:00:00.000Z";
  const fixtureSessions: SessionNoteAnalysisRow[] = [
    {
      id: "n1",
      user_id: "u1",
      observer_email: "admin@udaanwerk.com",
      route: "/onboard/conversation",
      friction_point: "Stalled connecting GitHub OAuth",
      verbatim_quote: "I couldn't figure out GitHub setup",
      severity: "blocker",
      created_at: baseDate,
    },
    {
      id: "n2",
      user_id: "u2",
      observer_email: "admin@udaanwerk.com",
      route: "/onboard/conversation",
      friction_point: "Confused by GitHub repo permissions",
      verbatim_quote: "GitHub setup was confusing",
      severity: "blocker",
      created_at: baseDate,
    },
    {
      id: "n3",
      user_id: "u3",
      observer_email: "admin@udaanwerk.com",
      route: "/generate",
      friction_point: "Unsure how much to pay ($12)",
      verbatim_quote: "I would pay $12/mo if the ATS check works",
      severity: "friction",
      created_at: baseDate,
    },
    {
      id: "n4",
      user_id: "u4",
      observer_email: "admin@udaanwerk.com",
      route: "/generate",
      friction_point: "Pricing question ($12)",
      verbatim_quote: "Maybe $12 per month during job search",
      severity: "nit",
      created_at: baseDate,
    },
    {
      id: "n5",
      user_id: "u5",
      observer_email: "admin@udaanwerk.com",
      route: "/settings/privacy",
      friction_point: "BYOK key entry unclear ($8)",
      verbatim_quote: "Would pay $8 for a single export",
      severity: "friction",
      created_at: baseDate,
    },
  ];

  it("renders all 7 sections in order, names one M11 candidate, and cites a verbatim quote", () => {
    const md = analyzeFeedbackToMarkdown({
      sessionNotes: fixtureSessions,
      feedbackRows: [
        {
          id: "f1",
          user_id: "u1",
          route: "/onboard/conversation",
          category: "onboarding",
          message: "GitHub OAuth took me three tries",
          created_at: baseDate,
        },
      ],
      supportThreads: [
        {
          id: "t1",
          category: "onboarding",
          subject: "GitHub connection failed",
          first_quote: "OAuth callback failed on mobile",
        },
      ],
      funnelEvents: [
        { user_id: "u1", step: "signup", created_at: "2026-03-01T00:00:00.000Z" },
        { user_id: "u1", step: "first_export", created_at: "2026-03-02T00:00:00.000Z" },
        { user_id: "u2", step: "signup", created_at: "2026-03-01T00:00:00.000Z" },
        { user_id: "u2", step: "first_export", created_at: "2026-03-02T00:00:00.000Z" },
        {
          user_id: "u2",
          step: "first_generation_completed",
          metadata: { route: "/generate" },
          created_at: "2026-03-02T01:00:00.000Z",
        },
      ],
    });

    const sectionOrder = [
      "## 1. FRICTION BY ROUTE",
      "## 2. TOP 5 OBJECTIONS",
      "## 3. SUPPORT CATEGORY BREAKDOWN",
      "## 4. LEAST-USED FEATURES",
      "## 5. PRICING SIGNAL",
      "## 6. STALLED USERS",
      "## 7. RECOMMENDED M11 CANDIDATE",
    ];
    let lastIdx = -1;
    for (const heading of sectionOrder) {
      const idx = md.indexOf(heading);
      expect(idx).toBeGreaterThan(lastIdx);
      lastIdx = idx;
    }

    // Semantically clustered GitHub objection
    expect(md).toContain("appeared in **2** session(s)");
    // Pricing median = 12, mode = 12
    expect(md).toContain("Median: **$12** | Mode: **$12**");
    // Decisive M11 recommendation + verbatim quote citation
    expect(md).toContain("**Recommended M11:**");
    expect(md.toLowerCase()).not.toContain("it depends");
    expect(md).toContain("I couldn't figure out GitHub setup");
  });
});

describe("computeWeeklySnapshot & validateWeeklyReview", () => {
  it("computes 4 metrics with 12-week sparklines in < 500ms on 3 fixture weeks", () => {
    const now = new Date("2026-03-15T12:00:00.000Z");
    const day = 24 * 60 * 60 * 1000;

    const start = performance.now();
    const snapshot = computeWeeklySnapshot({
      now,
      profiles: [
        { id: "u1", created_at: new Date(now.getTime() - 2 * day).toISOString() },
        { id: "u2", created_at: new Date(now.getTime() - 10 * day).toISOString() },
        { id: "u3", created_at: new Date(now.getTime() - 18 * day).toISOString() },
      ],
      funnelEvents: [
        {
          user_id: "u1",
          step: "signup",
          metadata: { referrer: "github.com" },
          created_at: new Date(now.getTime() - 2 * day).toISOString(),
        },
        {
          user_id: "u1",
          step: "first_export",
          created_at: new Date(now.getTime() - 1 * day).toISOString(),
        },
        {
          user_id: "u2",
          step: "signup",
          metadata: { referrer: "x.com" },
          created_at: new Date(now.getTime() - 10 * day).toISOString(),
        },
      ],
      subscriptions: [
        {
          user_id: "u1",
          plan: "pro",
          status: "active",
          created_at: new Date(now.getTime() - 1 * day).toISOString(),
        },
      ],
      generations: [
        {
          user_id: "u1",
          cost_usd_estimate: 0.05,
          created_at: new Date(now.getTime() - 1 * day).toISOString(),
        },
      ],
      sessionNotes: [
        {
          id: "sn1",
          route: "/generate",
          friction_point: "Slow preview",
          verbatim_quote: "Preview took 4 seconds",
          severity: "friction",
          created_at: new Date(now.getTime() - 1 * day).toISOString(),
        },
      ],
    });
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(500);
    expect(snapshot.metrics).toHaveLength(4);
    for (const m of snapshot.metrics) {
      expect(m.sparkline).toHaveLength(12);
    }
    expect(snapshot.newSignupsThisWeek).toBe(1);
    expect(snapshot.topReferrers[0]).toEqual({ referrer: "github.com", count: 1 });
    expect(snapshot.topSessionNotes).toHaveLength(1);
    expect(getQuestionOfTheWeek(now).weekNumber).toBeGreaterThanOrEqual(1);
  });

  it("enforces M10 status thresholds and requires kill field on weekly review", () => {
    expect(getMetricStatus("activation", 40)).toBe("green");
    expect(getMetricStatus("activation", 25)).toBe("amber");
    expect(getMetricStatus("activation", 10)).toBe("red");
    expect(getMetricStatus("cost_ratio", 10, false)).toBe("green");
    expect(getMetricStatus("cost_ratio", 30, true)).toBe("red");

    const invalid = validateWeeklyReview({
      whatChanged: "Shipped weekly page",
      metricMovedMost: "Activation",
      topQuotes: ["quote"],
      oneThingToShip: "Fix GitHub OAuth",
      oneThingToKill: "",
      willNotBuild: "",
    });
    expect(invalid.ok).toBe(false);

    const valid = validateWeeklyReview({
      whatChanged: "Shipped weekly page",
      metricMovedMost: "Activation",
      topQuotes: ["quote"],
      oneThingToShip: "Fix GitHub OAuth",
      oneThingToKill: "Stop tweaking landing page animations",
      willNotBuild: "Custom AI avatars",
    });
    expect(valid.ok).toBe(true);
  });
});
