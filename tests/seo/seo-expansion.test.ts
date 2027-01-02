import { describe, it, expect } from "vitest";
import {
  buildProgrammaticPageContent,
  getProgrammaticCombinations,
} from "@/lib/seo/programmatic";
import { getAllTopicalGuides } from "@/lib/seo/guides";
import {
  auditOrphanPages,
  buildContentRefreshRecommendations,
  renderContentRefreshMarkdown,
} from "@/lib/seo/audit-and-refresh";
import sitemap from "@/app/sitemap";

describe("SEO & Content Expansion", () => {
  it("builds 100 role x template programmatic pages that all pass Flesch >= 50 and >= 800 words", () => {
    const combos = getProgrammaticCombinations();
    expect(combos).toHaveLength(100);

    for (const { role, template } of combos) {
      const content = buildProgrammaticPageContent(role, template);
      expect(content.wordCount).toBeGreaterThanOrEqual(800);
      expect(content.fleschScore).toBeGreaterThanOrEqual(50);
      expect(content.hasRenderedSample).toBe(true);
      expect(content.passesQualityGate).toBe(true);
      expect(content.canonicalPath).toBe(`/examples/${role.slug}/${template.id}`);
    }
  });

  it("builds 3 topical cluster guides with >= 2,000 words and 8 H2 sections each", () => {
    const guides = getAllTopicalGuides();
    expect(guides).toHaveLength(3);
    for (const g of guides) {
      expect(g.sections).toHaveLength(8);
      expect(g.wordCount).toBeGreaterThanOrEqual(2000);
      expect(g.supportingBlogSlugs).toHaveLength(3);
    }
  });

  it("finds 0 orphan pages across all /examples/*, /templates/*, /guides/*, /blog/*, and /ats-score", () => {
    const audit = auditOrphanPages();
    expect(audit.totalPages).toBeGreaterThanOrEqual(130);
    expect(audit.orphanPages).toEqual([]);
  });

  it("flags 10+ underperforming Search Console pages with exact new titles and descriptions", () => {
    const rows = Array.from({ length: 12 }, (_, idx) => ({
      page: `/examples/role-${idx}`,
      impressions: 250 + idx * 50,
      clicks: 2,
      ctr: idx < 8 ? 0.012 : 0.025,
      position: idx < 8 ? 12 : 24,
      currentTitle: `Old Title ${idx}`,
    }));
    const recs = buildContentRefreshRecommendations(rows);
    expect(recs.length).toBeGreaterThanOrEqual(10);
    const md = renderContentRefreshMarkdown(recs);
    expect(md).toContain("New Title");
    expect(md).toContain("New Description");
  });

  it("includes /ats-score, /guides/*, and all 100 programmatic pages in sitemap.xml", () => {
    const entries = sitemap();
    const urls = new Set(entries.map((e) => e.url));
    expect(urls.has("https://udaanwerk.com/ats-score")).toBe(true);
    expect(urls.has("https://udaanwerk.com/guides/software-engineer-resume")).toBe(true);
    expect(urls.has("https://udaanwerk.com/examples/software-engineer/plain-ats")).toBe(true);
    expect(entries.length).toBeGreaterThanOrEqual(140);
  });
});
