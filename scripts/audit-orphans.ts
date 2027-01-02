import { writeFile } from "node:fs/promises";
import path from "node:path";
import { auditOrphanPages } from "@/lib/seo/audit-and-refresh";

async function main() {
  const res = auditOrphanPages();
  const lines = [
    "# Internal Linking & Orphan Pages Audit",
    "",
    `- Total public SEO pages audited: **${res.totalPages}**`,
    `- Orphan pages found: **${res.orphanPages.length}**`,
    "",
    res.orphanPages.length === 0
      ? "All `/examples/*`, `/templates/*`, `/guides/*`, `/blog/*`, and `/ats-score` pages have at least one inbound internal link."
      : res.orphanPages.map((p) => `- \`${p}\``).join("\n"),
    "",
  ];
  const outPath = path.join(process.cwd(), "docs", "orphan-pages.md");
  await writeFile(outPath, lines.join("\n"), "utf8");
  console.log(`Audited ${res.totalPages} pages; orphans: ${res.orphanPages.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
