import type { JSONResume } from "@/lib/assembler/types";
import type { SourceInventory } from "@/lib/pipeline/synthesizer";

export interface SyntheticPersona {
  key: string;
  resume: JSONResume;
  inventory: SourceInventory;
}

const RESERVED_DEMO_EMAILS = new Set([
  "aarav@example.com",
  "anjali@example.com",
  "demo@udaanwerk.com",
]);

const RESERVED_DEMO_NAMES = new Set([
  "Aarav Mehta",
  "Anjali Sharma",
]);

export const SYNTHETIC_PERSONAS: Record<string, SyntheticPersona> = {
  backend: {
    key: "backend",
    resume: {
      basics: {
        name: "Rohan Kulkarni",
        label: "Senior Backend Engineer",
        email: "rohan.kulkarni@synthetic-sample.invalid",
        summary:
          "Backend engineer with 6+ years building fault-tolerant distributed systems, high-throughput APIs, and Postgres data pipelines.",
      },
      work: [
        {
          name: "PayGrid Systems",
          position: "Senior Backend Engineer",
          url: "",
          startDate: "2022-04",
          endDate: "Present",
          summary:
            "Architected idempotent webhook delivery in Go and Redis serving 18M events/day at 99.98% SLA.",
          highlights: [],
        },
        {
          name: "CloudCart",
          position: "Backend Engineer",
          url: "",
          startDate: "2019-07",
          endDate: "2022-03",
          summary:
            "Partitioned 140M-row Postgres order tables and cut p99 checkout latency by 38%.",
          highlights: [],
        },
      ],
      volunteer: [],
      education: [
        {
          institution: "National Institute of Technology, Surathkal",
          url: "",
          area: "Computer Science",
          studyType: "B.Tech",
          startDate: "2015-08",
          endDate: "2019-05",
          score: "8.7 CGPA",
          courses: [],
        },
      ],
      awards: [
        {
          title: "Cut p99 webhook latency by 44%",
          date: "2024-02-10",
          awarder: "",
          summary:
            "Reduced p99 webhook latency by 44% using Go worker pools, Redis batching, and OpenTelemetry tracing.",
        },
      ],
      certificates: [
        {
          name: "AWS Certified Solutions Architect – Associate",
          date: "2023-06-01",
          issuer: "Amazon Web Services",
          url: "https://example.invalid/aws-saa",
        },
      ],
      publications: [],
      skills: [],
      languages: [],
      interests: [],
      references: [],
      projects: [
        {
          name: "token-bucket-go",
          description:
            "Distributed Redis-backed rate limiter in Go with OpenTelemetry metrics and Kubernetes Helm chart.",
          highlights: [],
          keywords: ["go", "redis", "kubernetes", "opentelemetry"],
          startDate: "",
          endDate: "2024-03-01",
          url: "https://github.com/example-synthetic/token-bucket-go",
          roles: [],
          entity: "",
          type: "application",
        },
      ],
      meta: {
        canonical: "https://jsonresume.org/schema/",
        version: "v1.0.0",
        lastModified: "2026-01-01T00:00:00Z",
        udaanwerk: { assembledAt: "2026-01-01T00:00:00Z", schemaVersion: 1 },
      },
    },
    inventory: {
      sourceIdsByKind: { github: "syn-gh-backend", linkedin_pdf: "syn-li-backend" },
      credentialIds: ["syn-cred-aws"],
      achievementIds: ["syn-ach-1"],
    },
  },
  frontend: {
    key: "frontend",
    resume: {
      basics: {
        name: "Maya Krishnan",
        label: "Senior Frontend Engineer",
        email: "maya.krishnan@synthetic-sample.invalid",
        summary:
          "Frontend engineer specializing in React, TypeScript, Next.js App Router, design systems, and WCAG AA accessibility.",
      },
      work: [
        {
          name: "CanvasFlow",
          position: "Senior Frontend Engineer",
          url: "",
          startDate: "2022-01",
          endDate: "Present",
          summary:
            "Led migration to Next.js App Router and TypeScript strict mode, improving mobile LCP from 3.4s to 1.3s.",
          highlights: [],
        },
      ],
      volunteer: [],
      education: [
        {
          institution: "University of Washington",
          url: "",
          area: "Human-Centered Design & Engineering",
          studyType: "B.S.",
          startDate: "2016-09",
          endDate: "2020-06",
          score: "3.8 GPA",
          courses: [],
        },
      ],
      awards: [
        {
          title: "Reduced JS bundle size by 36%",
          date: "2024-05-12",
          awarder: "",
          summary:
            "Reduced client JS bundle by 36% via React Server Components and route-level code splitting.",
        },
      ],
      certificates: [
        {
          name: "IAAP Certified Professional in Accessibility Core Competencies",
          date: "2023-09-15",
          issuer: "IAAP",
          url: "https://example.invalid/iaap",
        },
      ],
      publications: [],
      skills: [],
      languages: [],
      interests: [],
      references: [],
      projects: [
        {
          name: "a11y-primitives",
          description:
            "Zero-dependency accessible React + Tailwind primitives passing WCAG AA keyboard and screen-reader audits.",
          highlights: [],
          keywords: ["react", "typescript", "tailwind", "accessibility"],
          startDate: "",
          endDate: "2024-04-01",
          url: "https://github.com/example-synthetic/a11y-primitives",
          roles: [],
          entity: "",
          type: "application",
        },
      ],
      meta: {
        canonical: "https://jsonresume.org/schema/",
        version: "v1.0.0",
        lastModified: "2026-01-01T00:00:00Z",
        udaanwerk: { assembledAt: "2026-01-01T00:00:00Z", schemaVersion: 1 },
      },
    },
    inventory: {
      sourceIdsByKind: { github: "syn-gh-frontend", linkedin_pdf: "syn-li-frontend" },
      credentialIds: ["syn-cred-iaap"],
      achievementIds: ["syn-ach-fe1"],
    },
  },
  data: {
    key: "data",
    resume: {
      basics: {
        name: "Siddharth Rao",
        label: "Data & ML Engineer",
        email: "siddharth.rao@synthetic-sample.invalid",
        summary:
          "Data & ML engineer building production dbt warehouses, Python ETL pipelines, and low-latency RAG retrieval systems.",
      },
      work: [
        {
          name: "SignalMetrics",
          position: "Data Engineer",
          url: "",
          startDate: "2021-08",
          endDate: "Present",
          summary:
            "Built incremental dbt + PostgreSQL models processing 45M daily telemetry events with 99.9% freshness SLA.",
          highlights: [],
        },
      ],
      volunteer: [],
      education: [
        {
          institution: "IIT Madras",
          url: "",
          area: "Data Science & Engineering",
          studyType: "B.Tech",
          startDate: "2017-08",
          endDate: "2021-05",
          score: "89%",
          courses: [],
        },
      ],
      awards: [
        {
          title: "Cut warehouse compute spend by 41%",
          date: "2024-03-18",
          awarder: "",
          summary:
            "Cut daily warehouse compute spend by 41% by refactoring Python ingestion jobs and partitioning SQL tables.",
        },
      ],
      certificates: [
        {
          name: "Google Cloud Professional Data Engineer",
          date: "2023-11-01",
          issuer: "Google Cloud",
          url: "https://example.invalid/gcp-pde",
        },
      ],
      publications: [],
      skills: [],
      languages: [],
      interests: [],
      references: [],
      projects: [
        {
          name: "rag-eval-harness",
          description:
            "Python + PyTorch evaluation harness measuring retrieval precision and latency across vector indexes.",
          highlights: [],
          keywords: ["python", "pytorch", "dbt", "sql"],
          startDate: "",
          endDate: "2024-02-15",
          url: "https://github.com/example-synthetic/rag-eval-harness",
          roles: [],
          entity: "",
          type: "application",
        },
      ],
      meta: {
        canonical: "https://jsonresume.org/schema/",
        version: "v1.0.0",
        lastModified: "2026-01-01T00:00:00Z",
        udaanwerk: { assembledAt: "2026-01-01T00:00:00Z", schemaVersion: 1 },
      },
    },
    inventory: {
      sourceIdsByKind: { github: "syn-gh-data", linkedin_pdf: "syn-li-data" },
      credentialIds: ["syn-cred-gcp"],
      achievementIds: ["syn-ach-data1"],
    },
  },
  product: {
    key: "product",
    resume: {
      basics: {
        name: "Elena Novak",
        label: "Senior Product Manager",
        email: "elena.novak@synthetic-sample.invalid",
        summary:
          "Product Manager driving activation, B2B SaaS self-serve onboarding, and measurable retention through A/B experimentation.",
      },
      work: [
        {
          name: "Northstar Ops",
          position: "Product Manager",
          url: "",
          startDate: "2021-05",
          endDate: "Present",
          summary:
            "Redesigned self-serve onboarding funnel, increasing 14-day team activation by 27% across 4,200 workspaces.",
          highlights: [],
        },
      ],
      volunteer: [],
      education: [
        {
          institution: "University of Michigan",
          url: "",
          area: "Information Science",
          studyType: "B.S.",
          startDate: "2015-09",
          endDate: "2019-05",
          score: "3.75 GPA",
          courses: [],
        },
      ],
      awards: [
        {
          title: "Lifted net dollar retention by 11 pts",
          date: "2024-04-02",
          awarder: "",
          summary:
            "Partnered with engineering and customer success to launch usage alerts, lifting net dollar retention by 11 points.",
        },
      ],
      certificates: [
        {
          name: "Pragmatic Institute Certified Product Manager",
          date: "2022-10-01",
          issuer: "Pragmatic Institute",
          url: "https://example.invalid/pragmatic",
        },
      ],
      publications: [],
      skills: [],
      languages: [],
      interests: [],
      references: [],
      projects: [
        {
          name: "onboarding-funnel-teardown",
          description:
            "Quantitative SQL cohort analysis and PRD framework for B2B trial-to-paid activation.",
          highlights: [],
          keywords: ["sql", "experimentation", "prd", "retention"],
          startDate: "",
          endDate: "2024-01-12",
          url: "https://github.com/example-synthetic/onboarding-teardown",
          roles: [],
          entity: "",
          type: "application",
        },
      ],
      meta: {
        canonical: "https://jsonresume.org/schema/",
        version: "v1.0.0",
        lastModified: "2026-01-01T00:00:00Z",
        udaanwerk: { assembledAt: "2026-01-01T00:00:00Z", schemaVersion: 1 },
      },
    },
    inventory: {
      sourceIdsByKind: { github: "syn-gh-pm", linkedin_pdf: "syn-li-pm" },
      credentialIds: ["syn-cred-pm"],
      achievementIds: ["syn-ach-pm1"],
    },
  },
};

/**
 * Ensures synthetic SEO fixture personas never collide with real or demo users.
 */
export function assertNoDemoUserCollision(): void {
  for (const persona of Object.values(SYNTHETIC_PERSONAS)) {
    const email = persona.resume.basics.email ?? "";
    const name = persona.resume.basics.name ?? "";
    if (RESERVED_DEMO_EMAILS.has(email.toLowerCase())) {
      throw new Error(
        `Fixture collision: ${email} matches reserved demo email.`
      );
    }
    if (RESERVED_DEMO_NAMES.has(name)) {
      throw new Error(
        `Fixture collision: ${name} matches reserved demo name.`
      );
    }
    if (!email.endsWith(".invalid")) {
      throw new Error(
        `Fixture ${persona.key} must use an RFC 2606 .invalid email domain.`
      );
    }
  }
}

assertNoDemoUserCollision();
