import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildUserTimeline,
  groupSessionNotesByRoute,
  groupSupportThreadsByCategory,
} from "@/lib/admin/measurement";

describe("Measurement Sprint: Admin Observation & Support Tooling", () => {
  it("groups session notes by route with counts and last 3 quotes", () => {
    const groups = groupSessionNotesByRoute([
      { id: "1", route: "/onboarding", friction_point: "A", verbatim_quote: "Q1", severity: "friction", created_at: "2026-12-20T01:00:00Z" },
      { id: "2", route: "/onboarding", friction_point: "B", verbatim_quote: "Q2", severity: "blocker", created_at: "2026-12-20T02:00:00Z" },
      { id: "3", route: "/onboarding", friction_point: "C", verbatim_quote: "Q3", severity: "nit", created_at: "2026-12-20T03:00:00Z" },
      { id: "4", route: "/onboarding", friction_point: "D", verbatim_quote: "Q4", severity: "friction", created_at: "2026-12-20T04:00:00Z" },
      { id: "5", route: "/generate", friction_point: "E", verbatim_quote: "Q5", severity: "friction", created_at: "2026-12-20T05:00:00Z" },
    ]);

    expect(groups[0]!.route).toBe("/onboarding");
    expect(groups[0]!.count).toBe(4);
    expect(groups[0]!.lastThreeQuotes).toEqual(["Q4", "Q3", "Q2"]);
  });

  it("builds a unified timeline for a 20-event user in chronological order", () => {
    const funnelEvents = Array.from({ length: 10 }, (_, i) => ({
      id: i + 1,
      step: "signup",
      created_at: `2026-12-${String(i + 10).padStart(2, "0")}T00:00:00Z`,
    }));
    const generations = Array.from({ length: 5 }, (_, i) => ({
      id: `g-${i}`,
      score: 80 + i,
      template_id: "plain-ats",
      created_at: `2026-12-${String(i + 12).padStart(2, "0")}T06:00:00Z`,
    }));
    const sessionNotes = Array.from({ length: 3 }, (_, i) => ({
      id: `n-${i}`,
      route: "/generate",
      friction_point: "Paused",
      severity: "friction",
      created_at: `2026-12-${String(i + 15).padStart(2, "0")}T12:00:00Z`,
    }));
    const supportMessages = Array.from({ length: 2 }, (_, i) => ({
      id: i + 1,
      direction: "inbound",
      body: "Help please",
      created_at: `2026-12-${String(i + 18).padStart(2, "0")}T18:00:00Z`,
    }));

    const timeline = buildUserTimeline({
      funnelEvents,
      generations,
      sessionNotes,
      supportMessages,
    });
    expect(timeline).toHaveLength(20);
    for (let i = 1; i < timeline.length; i++) {
      expect(timeline[i]!.timestamp >= timeline[i - 1]!.timestamp).toBe(true);
    }
  });

  it("groups support threads by category and verifies user-session-script.md exists", () => {
    const grouped = groupSupportThreadsByCategory([
      { category: "onboarding" },
      { category: "onboarding" },
      { category: "bug" },
    ]);
    expect(grouped.find((g) => g.category === "onboarding")?.count).toBe(2);
    expect(grouped.find((g) => g.category === "bug")?.count).toBe(1);

    const scriptPath = path.join(process.cwd(), "docs", "user-session-script.md");
    const content = fs.readFileSync(scriptPath, "utf8");
    expect(content).toContain("What almost made you quit?");
  });
});
