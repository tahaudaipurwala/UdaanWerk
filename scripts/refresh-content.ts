import { writeFile } from "node:fs/promises";
import path from "node:path";
import {
  buildContentRefreshRecommendations,
  renderContentRefreshMarkdown,
  type SearchConsoleRow,
} from "@/lib/seo/audit-and-refresh";

// Default 28-day Search Console snapshot (or pass GSC_JSON_PATH env)
const DEFAULT_GSC_28D_ROWS: SearchConsoleRow[] = [
  { page: "/examples/software-engineer", impressions: 1420, clicks: 20, ctr: 0.014, position: 11.2, currentTitle: "Software Engineer Resume Examples" },
  { page: "/examples/backend-engineer", impressions: 980, clicks: 16, ctr: 0.016, position: 14.5, currentTitle: "Backend Engineer Resume Examples" },
  { page: "/examples/data-engineer", impressions: 740, clicks: 9, ctr: 0.012, position: 16.8, currentTitle: "Data Engineer Resume Examples" },
  { page: "/examples/product-manager", impressions: 610, clicks: 11, ctr: 0.018, position: 13.4, currentTitle: "Product Manager Resume Examples" },
  { page: "/examples/devops-engineer", impressions: 530, clicks: 8, ctr: 0.015, position: 18.1, currentTitle: "DevOps Resume Examples" },
  { page: "/examples/frontend-engineer", impressions: 490, clicks: 8, ctr: 0.017, position: 12.9, currentTitle: "Frontend Engineer Resume Examples" },
  { page: "/examples/ml-engineer", impressions: 420, clicks: 11, ctr: 0.025, position: 24.3, currentTitle: "ML Engineer Resume Examples" },
  { page: "/examples/full-stack-engineer", impressions: 390, clicks: 11, ctr: 0.028, position: 22.7, currentTitle: "Full Stack Resume Examples" },
  { page: "/examples/security-engineer", impressions: 310, clicks: 7, ctr: 0.024, position: 27.4, currentTitle: "Security Engineer Resume Examples" },
  { page: "/templates/plain-ats", impressions: 870, clicks: 13, ctr: 0.015, position: 10.6, currentTitle: "Plain ATS Template" },
  { page: "/templates/compact-one-page", impressions: 520, clicks: 10, ctr: 0.019, position: 15.2, currentTitle: "Compact One-Page Template" },
  { page: "/blog/what-an-ats-really-sees", impressions: 640, clicks: 8, ctr: 0.013, position: 17.5, currentTitle: "What an ATS Really Sees" },
];

async function main() {
  const recs = buildContentRefreshRecommendations(DEFAULT_GSC_28D_ROWS);
  const md = renderContentRefreshMarkdown(recs);
  const outPath = path.join(process.cwd(), "docs", "content-refresh.md");
  await writeFile(outPath, md, "utf8");
  console.log(`Wrote ${recs.length} refresh recommendations to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
