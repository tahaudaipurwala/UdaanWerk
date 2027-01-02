import { EXAMPLE_ROLES } from "@/lib/examples/roles";
import { TEMPLATE_REGISTRY } from "@/lib/templates/registry";
import { getAllBlogPosts } from "@/lib/blog/posts";
import { getAllTopicalGuides } from "@/lib/seo/guides";
import { PROGRAMMATIC_TEMPLATE_IDS } from "@/lib/seo/programmatic";

export interface SearchConsoleRow {
  page: string;
  impressions: number;
  clicks: number;
  ctr: number; // 0..1
  position: number;
  currentTitle: string;
}

export interface ContentRefreshRecommendation {
  page: string;
  reason: "low_ctr" | "low_position";
  impressions: number;
  ctrPct: string;
  position: number;
  action: string;
  newTitle: string;
  newDescription: string;
}

export function buildContentRefreshRecommendations(
  rows: SearchConsoleRow[]
): ContentRefreshRecommendation[] {
  const recs: ContentRefreshRecommendation[] = [];

  for (const row of rows) {
    if (row.impressions <= 100) continue;

    const slugPart = row.page.split("/").filter(Boolean).pop() ?? "resume";
    const label = slugPart
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    if (row.ctr < 0.02) {
      recs.push({
        page: row.page,
        reason: "low_ctr",
        impressions: row.impressions,
        ctrPct: `${(row.ctr * 100).toFixed(2)}%`,
        position: row.position,
        action: "Rewrite title and meta description for higher SERP CTR",
        newTitle: `${label} Example (2026) — Verified ATS-Ready Resume | UdaanWerk`,
        newDescription: `Free ${label.toLowerCase()} examples with GitHub-verified bullets, real ATS scores, and downloadable PDF/DOCX templates.`,
      });
    } else if (row.position > 20) {
      recs.push({
        page: row.page,
        reason: "low_position",
        impressions: row.impressions,
        ctrPct: `${(row.ctr * 100).toFixed(2)}%`,
        position: row.position,
        action: "Expand page depth: add keyword section, sample resume, and FAQ",
        newTitle: `${label} Guide & ATS Examples (90+ Score) | UdaanWerk`,
        newDescription: `Complete ${label.toLowerCase()} breakdown with ATS keyword checklist, sample resume, and common parser mistakes to avoid.`,
      });
    }
  }

  return recs;
}

export function renderContentRefreshMarkdown(
  recs: ContentRefreshRecommendation[]
): string {
  const lines: string[] = [
    "# Content Refresh Plan (Last 28 Days Search Console)",
    "",
    `Total pages flagged: **${recs.length}**`,
    "",
    "| Page | Trigger | Impressions | CTR | Position | Action | New Title | New Description |",
    "|---|---|---:|---:|---:|---|---|---|",
  ];

  for (const r of recs) {
    lines.push(
      `| \`${r.page}\` | ${r.reason === "low_ctr" ? "Impressions > 100 & CTR < 2%" : "Impressions > 100 & Pos > 20"} | ${r.impressions} | ${r.ctrPct} | ${r.position.toFixed(1)} | ${r.action} | ${r.newTitle} | ${r.newDescription} |`
    );
  }
  lines.push("");
  return lines.join("\n");
}

export interface OrphanAuditResult {
  totalPages: number;
  orphanPages: string[];
}

/**
 * Builds the internal link graph across all public SEO pages and detects
 * any page with zero inbound links from any other public page.
 */
export function auditOrphanPages(): OrphanAuditResult {
  const allPages = new Set<string>([
    "/",
    "/templates",
    "/examples",
    "/blog",
    "/ats-score",
  ]);
  const inbound = new Map<string, Set<string>>();

  function addLink(from: string, to: string) {
    allPages.add(to);
    const set = inbound.get(to) ?? new Set<string>();
    set.add(from);
    inbound.set(to, set);
  }

  // Homepage Nav + Footer links
  for (const target of ["/templates", "/examples", "/blog", "/ats-score"]) {
    addLink("/", target);
  }
  // Footer popular examples
  for (const role of EXAMPLE_ROLES.slice(0, 5)) {
    addLink("/", `/examples/${role.slug}`);
  }

  // /templates -> /templates/[id]
  for (const tpl of TEMPLATE_REGISTRY) {
    const tplPath = `/templates/${tpl.id}`;
    addLink("/templates", tplPath);
    addLink(tplPath, "/templates");
    addLink(tplPath, "/ats-score");
  }

  // /examples -> /examples/[role] -> /examples/[role]/[template-id]
  for (const role of EXAMPLE_ROLES) {
    const hubPath = `/examples/${role.slug}`;
    addLink("/examples", hubPath);
    addLink(hubPath, "/examples");
    addLink(hubPath, "/ats-score");
    addLink(hubPath, "/templates");

    for (const tid of PROGRAMMATIC_TEMPLATE_IDS) {
      const comboPath = `/examples/${role.slug}/${tid}`;
      addLink(hubPath, comboPath);
      addLink(comboPath, hubPath);
      addLink(comboPath, `/templates/${tid}`);
      addLink(comboPath, "/ats-score");
    }
  }

  // /guides/[role]-resume <-> supporting blogs + role hubs
  for (const guide of getAllTopicalGuides()) {
    const guidePath = `/guides/${guide.slug}`;
    addLink(`/examples/${guide.roleSlug}`, guidePath);
    addLink(guidePath, `/examples/${guide.roleSlug}`);
    addLink(guidePath, "/ats-score");
    addLink(guidePath, "/templates");

    for (const tid of PROGRAMMATIC_TEMPLATE_IDS) {
      addLink(guidePath, `/examples/${guide.roleSlug}/${tid}`);
    }
    for (const bSlug of guide.supportingBlogSlugs) {
      const blogPath = `/blog/${bSlug}`;
      addLink(guidePath, blogPath);
      addLink(blogPath, guidePath);
    }
  }

  // /blog -> /blog/[slug]
  for (const post of getAllBlogPosts()) {
    const blogPath = `/blog/${post.slug}`;
    addLink("/blog", blogPath);
    addLink(blogPath, "/examples");
    addLink(blogPath, "/ats-score");
  }

  // "/" is the root entry point (always reachable)
  addLink("/templates", "/");

  const orphanPages = Array.from(allPages).filter(
    (p) => (inbound.get(p)?.size ?? 0) === 0
  );

  return {
    totalPages: allPages.size,
    orphanPages,
  };
}
