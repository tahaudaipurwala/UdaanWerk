import { describe, expect, it } from "vitest";
import {
  inferRegionMode,
  inferRoleFamilyFromHeadline,
} from "@/lib/onboarding/defaults";
import {
  findStalledUsers,
  getFrictionReportTop3,
} from "@/lib/analytics/funnel";
import { renderResumeHtml } from "@/lib/pipeline/renderer";

describe("Milestone 11: Guided Onboarding & Activation Analytics", () => {
  it("infers region_mode from IP country & device locale and infers role_family from headline", () => {
    expect(inferRegionMode("IN", "en-IN")).toBe("india_campus");
    expect(inferRegionMode("DE", "de-DE")).toBe("eu");
    expect(inferRegionMode("US", "en-US")).toBe("us_uk");

    expect(inferRoleFamilyFromHeadline("Senior Frontend React Engineer")).toBe("frontend_engineering");
    expect(inferRoleFamilyFromHeadline("Staff Data & ML Engineer")).toBe("data_ml");
    expect(inferRoleFamilyFromHeadline("Product Manager")).toBe("product_management");
  });

  it("identifies top 3 slowest steps in friction report across 3 fixture users", () => {
    const events = [
      { step: "signup", metadata: { duration_ms: 4_000 } },
      { step: "connect_github", metadata: { duration_ms: 45_000 } },
      { step: "upload_linkedin", metadata: { duration_ms: 90_000 } },
      { step: "first_generation_started", metadata: { duration_ms: 30_000 } },
      { step: "first_export", metadata: { duration_ms: 15_000 } },
      { step: "connect_github", metadata: { duration_ms: 55_000 } },
      { step: "upload_linkedin", metadata: { duration_ms: 110_000 } },
      { step: "first_generation_started", metadata: { duration_ms: 35_000 } },
      { step: "connect_github", metadata: { duration_ms: 50_000 } },
      { step: "upload_linkedin", metadata: { duration_ms: 100_000 } },
      { step: "first_generation_started", metadata: { duration_ms: 40_000 } },
    ];

    const top3 = getFrictionReportTop3(events);
    expect(top3).toHaveLength(3);
    expect(top3.map((t) => t.step)).toEqual([
      "upload_linkedin",
      "connect_github",
      "first_generation_started",
    ]);
  });

  it("lists stalled users (24h-7d since signup, no export) and excludes exported users", () => {
    const now = new Date("2026-12-19T12:00:00Z");
    const twoDaysAgo = "2026-12-17T12:00:00Z";
    const twoHoursAgo = "2026-12-19T10:00:00Z";
    const tenDaysAgo = "2026-12-09T12:00:00Z";

    const stalled = findStalledUsers(
      [
        { user_id: "stalled-1", step: "signup", created_at: twoDaysAgo },
        { user_id: "stalled-1", step: "connect_github", created_at: twoDaysAgo },
        { user_id: "exported-1", step: "signup", created_at: twoDaysAgo },
        { user_id: "exported-1", step: "first_export", created_at: twoDaysAgo },
        { user_id: "too-new", step: "signup", created_at: twoHoursAgo },
        { user_id: "too-old", step: "signup", created_at: tenDaysAgo },
      ],
      now
    );

    expect(stalled).toHaveLength(1);
    expect(stalled[0]!.userId).toBe("stalled-1");
    expect(stalled[0]!.lastStep).toBe("connect_github");
  });

  it("renders live onboarding preview in well under 500ms", () => {
    const start = Date.now();
    const html = renderResumeHtml(
      {
        basics: { name: "Test Candidate", label: "Backend Engineer", email: "", summary: "Built Go APIs." },
        work: [],
        projects: [],
        education: [],
        certificates: [],
        skills: [],
        provenance: [],
      },
      "plain-ats",
      "india_campus"
    );
    const elapsed = Date.now() - start;
    expect(html).toContain("Test Candidate");
    expect(elapsed).toBeLessThan(500);
  });
});
