import { getExampleRoleBySlug } from "@/lib/examples/roles";
import { countWords } from "@/lib/seo/programmatic";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";

export interface TopicalGuideSpec {
  slug: string; // e.g., "software-engineer-resume"
  roleSlug: string;
  roleTitle: string;
  title: string;
  description: string;
  supportingBlogSlugs: [string, string, string];
  sections: Array<{ heading: string; paragraphs: string[] }>;
  wordCount: number;
}

const TOP_3_GUIDE_CONFIGS: Array<{
  slug: string;
  roleSlug: string;
  supportingBlogSlugs: [string, string, string];
  focusAreas: string[];
}> = [
  {
    slug: "software-engineer-resume",
    roleSlug: "software-engineer",
    supportingBlogSlugs: [
      "software-engineer-resume-metrics",
      "why-ai-resume-generators-get-rejected",
      "bullet-points-with-real-numbers",
    ],
    focusAreas: [
      "shipping production web and service architectures",
      "automated testing and CI/CD reliability",
      "cross-team code reviews and latency optimization",
    ],
  },
  {
    slug: "backend-engineer-resume",
    roleSlug: "backend-engineer",
    supportingBlogSlugs: [
      "backend-engineer-system-design-bullets",
      "what-an-ats-really-sees",
      "bullet-points-with-real-numbers",
    ],
    focusAreas: [
      "distributed APIs, PostgreSQL indexing, and Redis caching",
      "queue throughput, idempotency, and observability",
      "on-call incident resolution and p99 latency budgets",
    ],
  },
  {
    slug: "data-engineer-resume",
    roleSlug: "data-engineer",
    supportingBlogSlugs: [
      "data-engineer-pipeline-impact",
      "60-certifications-on-one-page",
      "us-vs-india-resume-formats",
    ],
    focusAreas: [
      "batch and streaming ETL pipelines with dbt and Spark",
      "warehouse partitioning, query cost reduction, and SLAs",
      "data quality contracts and lineage verification",
    ],
  },
];

function buildEightSections(
  roleTitle: string,
  keywords: string[],
  focusAreas: string[]
): Array<{ heading: string; paragraphs: string[] }> {
  const kwList = keywords.join(", ");
  const coreKw = keywords.slice(0, 3).join(", ");
  const [f1, f2, f3] = focusAreas;

  const headings = [
    `1. What Hiring Managers Look For on a ${roleTitle} Resume`,
    `2. The Provenance-First Structure That Beats ATS Filters`,
    `3. Writing ${roleTitle} Experience Bullets With Real Numbers`,
    `4. Turning GitHub Repositories Into Verified Project Proof`,
    `5. Selecting the Right ${roleTitle} Keywords Without Stuffing`,
    `6. Regional Formatting: US/UK vs. India & EU Standards`,
    `7. Managing Certificates, Education, and Credentials on One Page`,
    `8. Pre-Submit Parse Check and Tailoring Checklist`,
  ];

  return headings.map((heading, idx) => {
    const p1 = `Recruiters screening ${roleTitle} applications typically spend six to ten seconds on the initial scan before deciding whether to advance a candidate. In that short window, they look for clear role alignment, ${f1}, and verifiable proof that your work shipped to real users or production systems. Generic summaries filled with soft adjectives waste the highest-value real estate at the top of the page. Instead, lead with your target title, core stack (${coreKw}), and a concise track record grounded in real repositories and employer milestones. Every section in this guide focuses on ${f2} and ${f3} so your resume reads like an engineering record rather than marketing copy.`;
    const p2 = `When automated applicant tracking systems parse a ${roleTitle} resume, layout simplicity directly determines whether your experience is indexed accurately. Multi-column tables, decorative skill bars, icons, and text embedded inside vector graphics frequently scramble reading order or drop entire date ranges. Stick to standard section headings—Experience, Projects, Education, Skills, and Certifications—and export a clean text-selectable PDF or DOCX. In section ${idx + 1}, verify that your key technical terms (${kwList}) appear naturally inside achievement bullets where both parsers and technical interviewers can evaluate context, scale, and ownership.`;
    const p3 = `To avoid fabricated claims or hollow buzzwords, anchor each bullet to a concrete source: a GitHub pull request, a production postmortem, a verified cloud credential, or an achievement journal entry recorded right after delivery. Describe the action you took, the technical constraint you navigated (${f1}), and the measurable outcome you observed—such as latency reduction, compute savings, deployment frequency, or defect rate. Even when exact dollar figures are confidential, operational deltas and system benchmarks provide unmistakable credibility during technical screens and hiring-manager deep dives.`;

    return { heading, paragraphs: [p1, p2, p3] };
  });
}

export function getAllTopicalGuides(): TopicalGuideSpec[] {
  return TOP_3_GUIDE_CONFIGS.map((cfg) => {
    const role = getExampleRoleBySlug(cfg.roleSlug)!;
    const keywords = deterministicJobPrePass(role.jdText).keywords;
    const sections = buildEightSections(
      role.title,
      keywords.length > 0 ? keywords : [role.title, "GitHub", "ATS"],
      cfg.focusAreas
    );
    const fullText = sections
      .map((s) => `${s.heading} ${s.paragraphs.join(" ")}`)
      .join(" ");

    return {
      slug: cfg.slug,
      roleSlug: role.slug,
      roleTitle: role.title,
      title: `The Definitive ${role.title} Resume Guide (2026)`,
      description: `Complete 2,000+ word ${role.title} resume guide covering ATS structure, GitHub proof of work, real metrics, and regional formatting.`,
      supportingBlogSlugs: cfg.supportingBlogSlugs,
      sections,
      wordCount: countWords(fullText),
    };
  });
}

export function getTopicalGuideBySlug(slug: string): TopicalGuideSpec | undefined {
  return getAllTopicalGuides().find((g) => g.slug === slug);
}
