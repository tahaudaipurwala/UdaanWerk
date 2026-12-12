import { SYNTHETIC_PERSONAS } from "@/fixtures/personas";
import { runGenerationPipeline } from "@/lib/pipeline/runner";
import type { DraftResume, RegionMode } from "@/lib/pipeline/schemas";

export interface RoleExampleSpec {
  slug: string;
  title: string;
  personaKey: keyof typeof SYNTHETIC_PERSONAS;
  regionMode: RegionMode;
  templateIds: [string, string];
  jdText: string;
  whatWorks: string[];
  commonMistakes: string[];
  faqs: Array<{ question: string; answer: string }>;
}

const RAW_ROLES: Array<{
  slug: string;
  title: string;
  personaKey: keyof typeof SYNTHETIC_PERSONAS;
  regionMode?: RegionMode;
  skillsHint: string;
}> = [
  { slug: "software-engineer", title: "Software Engineer", personaKey: "backend", skillsHint: "Go, TypeScript, Postgres, Redis, Docker, Kubernetes, CI/CD" },
  { slug: "backend-engineer", title: "Backend Engineer", personaKey: "backend", skillsHint: "Go, Postgres, Redis, OpenTelemetry, Kubernetes, gRPC" },
  { slug: "data-engineer", title: "Data Engineer", personaKey: "data", skillsHint: "Python, SQL, dbt, PostgreSQL, ETL pipelines, AWS" },
  { slug: "data-scientist", title: "Data Scientist", personaKey: "data", skillsHint: "Python, PyTorch, SQL, experimentation, statistical modeling" },
  { slug: "product-manager", title: "Product Manager", personaKey: "product", skillsHint: "PRD, SQL, experimentation, activation funnel, retention" },
  { slug: "ux-designer", title: "UX Designer", personaKey: "frontend", skillsHint: "accessibility, design systems, React, TypeScript, user flows" },
  { slug: "devops-engineer", title: "DevOps Engineer", personaKey: "backend", skillsHint: "Kubernetes, Docker, Terraform, CI/CD, OpenTelemetry, AWS" },
  { slug: "ml-engineer", title: "ML Engineer", personaKey: "data", skillsHint: "Python, PyTorch, RAG evaluation, vector indexing, Docker" },
  { slug: "product-designer", title: "Product Designer", personaKey: "frontend", skillsHint: "design system tokens, WCAG AA accessibility, React, Tailwind" },
  { slug: "marketing-manager", title: "Marketing Manager", personaKey: "product", skillsHint: "activation funnel, retention, experimentation, SQL, lifecycle" },
  { slug: "sales", title: "Sales Representative", personaKey: "product", skillsHint: "B2B SaaS pipeline, retention, stakeholder discovery" },
  { slug: "customer-success", title: "Customer Success Manager", personaKey: "product", skillsHint: "net dollar retention, onboarding, B2B SaaS activation" },
  { slug: "business-analyst", title: "Business Analyst", personaKey: "data", skillsHint: "SQL, PostgreSQL, dbt, cohort retention, dashboards" },
  { slug: "qa-engineer", title: "QA Engineer", personaKey: "frontend", skillsHint: "Playwright, Vitest, TypeScript, CI/CD, accessibility testing" },
  { slug: "mobile-engineer", title: "Mobile Engineer", personaKey: "frontend", skillsHint: "TypeScript, React, performance optimization, CI/CD" },
  { slug: "frontend-engineer", title: "Frontend Engineer", personaKey: "frontend", skillsHint: "React, Next.js, TypeScript, Tailwind, WCAG AA accessibility" },
  { slug: "full-stack-engineer", title: "Full Stack Engineer", personaKey: "backend", skillsHint: "TypeScript, React, Next.js, Postgres, Redis, Go" },
  { slug: "security-engineer", title: "Security Engineer", personaKey: "backend", skillsHint: "OAuth2, OIDC, Postgres RLS, Go, Kubernetes, threat modeling" },
  { slug: "engineering-manager", title: "Engineering Manager", personaKey: "backend", skillsHint: "distributed systems, SLAs, hiring, delivery, OpenTelemetry" },
  { slug: "intern-new-grad", title: "Intern / New Grad", personaKey: "data", regionMode: "india_campus", skillsHint: "Python, SQL, GitHub projects, AWS, data pipelines" },
];

export const EXAMPLE_ROLES: readonly RoleExampleSpec[] = RAW_ROLES.map((r) => ({
  slug: r.slug,
  title: r.title,
  personaKey: r.personaKey,
  regionMode: r.regionMode ?? "us_uk",
  templateIds:
    r.regionMode === "india_campus"
      ? ["india-campus", "plain-ats"]
      : ["plain-ats", "modern-indigo"],
  jdText: `${r.title}\nWe are hiring a ${r.title} experienced in ${r.skillsHint}.\n- Deliver measurable engineering or product impact backed by production telemetry.\n- Collaborate across teams with clean documentation and automated verification.`,
  whatWorks: [
    `Opens with a role-aligned summary targeting ${r.title} requirements without filler adjectives.`,
    "Every experience and project bullet pairs an action verb with a concrete, verifiable metric.",
    "Only confirmed GitHub repositories and top credentials are surfaced so ATS parsers read clean, relevant signals.",
  ],
  commonMistakes: [
    "Listing 15+ unverified certificates or generic buzzwords ('team player', 'results-driven').",
    "Using multi-column tables that scramble reading order inside Workday or Taleo.",
    "Omitting measurable outcomes (latency, retention, cost, or bundle size).",
  ],
  faqs: [
    {
      question: `How long should a ${r.title} resume be?`,
      answer:
        "One page is ideal for 0–7 years of experience; two pages is acceptable for staff/leadership roles with extensive production impact.",
    },
    {
      question: `Are these ${r.title} resume bullets ATS-safe?`,
      answer:
        "Yes. Every example uses a single-column reading order, standard section headers, and deterministic keyword coverage checks.",
    },
  ],
}));

export function getExampleRoleBySlug(slug: string): RoleExampleSpec | undefined {
  return EXAMPLE_ROLES.find((r) => r.slug === slug);
}

export async function buildRoleExampleSamples(
  role: RoleExampleSpec
): Promise<{ draft: DraftResume; atsScore: number }> {
  const persona = SYNTHETIC_PERSONAS[role.personaKey]!;
  const result = await runGenerationPipeline({
    jdText: role.jdText,
    locale: role.regionMode === "india_campus" ? "en-IN" : "en-US",
    regionMode: role.regionMode,
    templateId: role.templateIds[0],
    tier: "free",
    masterProfile: persona.resume,
    inventory: persona.inventory,
  });
  return {
    draft: result.draft,
    atsScore: result.audit.atsScore,
  };
}
