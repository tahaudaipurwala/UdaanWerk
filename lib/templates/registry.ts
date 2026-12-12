import { renderResumeHtml } from "@/lib/pipeline/renderer";
import type { DraftResume, RegionMode } from "@/lib/pipeline/schemas";

export type TemplateCategory =
  | "modern"
  | "minimal"
  | "ats-first"
  | "creative"
  | "academic";

export interface ResumeTemplateSpec {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  regions: RegionMode[];
  supportsPhoto: boolean;
  atsFriendly: boolean;
  bestFor: string[];
  atsStatement: string;
  renderHtml: (draft: DraftResume, regionMode: RegionMode) => string;
}

export const TEMPLATE_REGISTRY: readonly ResumeTemplateSpec[] = [
  {
    id: "plain-ats",
    name: "Plain ATS",
    description:
      "Strictly single-column, zero-color layout with standard headings and system sans-serif typography built for legacy enterprise parsers.",
    category: "ats-first",
    regions: ["us_uk", "india_corporate", "india_campus", "eu"],
    supportsPhoto: false,
    atsFriendly: true,
    bestFor: [
      "Workday, Taleo, and Greenhouse enterprise portals",
      "Senior engineering and technical roles",
      "Candidates prioritizing 100% parse fidelity",
    ],
    atsStatement:
      "ATS-first single-column structure with standard section headers and zero tables or floating boxes.",
    renderHtml: (draft, region) => renderResumeHtml(draft, "plain-ats", region),
  },
  {
    id: "compact-one-page",
    name: "Compact One-Page",
    description:
      "Tight vertical rhythm that fits 5–8 years of verified experience, projects, and top credentials onto a single crisp page.",
    category: "ats-first",
    regions: ["us_uk", "india_corporate", "india_campus", "eu"],
    supportsPhoto: false,
    atsFriendly: true,
    bestFor: [
      "Mid-level engineers and product managers",
      "Fast 6-second recruiter scans",
      "Strict one-page US/UK applications",
    ],
    atsStatement:
      "Single-column ATS-safe flow with compact margins and clean text extraction.",
    renderHtml: (draft, region) => renderResumeHtml(draft, "compact-one-page", region),
  },
  {
    id: "modern-indigo",
    name: "Modern Indigo",
    description:
      "Clean single-column hierarchy accented with UdaanWerk's deep indigo rule and crisp section dividers.",
    category: "modern",
    regions: ["us_uk", "india_corporate", "eu"],
    supportsPhoto: false,
    atsFriendly: true,
    bestFor: [
      "High-growth startups and SaaS companies",
      "Direct hiring manager referrals",
      "Full-stack and frontend roles",
    ],
    atsStatement:
      "ATS-friendly linear reading order; accent color is decorative CSS only and never splits text runs.",
    renderHtml: (draft, region) => renderResumeHtml(draft, "modern-indigo", region),
  },
  {
    id: "minimal-serif",
    name: "Minimal Serif",
    description:
      "Editorial serif-inspired CV layout suited for research, data science, and academic-adjacent engineering roles.",
    category: "academic",
    regions: ["us_uk", "eu", "india_campus"],
    supportsPhoto: false,
    atsFriendly: true,
    bestFor: [
      "ML researchers and data scientists",
      "Graduate fellowships and R&D teams",
      "Publication-heavy profiles",
    ],
    atsStatement:
      "Single-column ATS-compatible layout using standard embeddable serif/sans fallback fonts.",
    renderHtml: (draft, region) => renderResumeHtml(draft, "minimal-serif", region),
  },
  {
    id: "two-column-pro",
    name: "Two-Column Professional",
    description:
      "Visual split layout with a dedicated skills & credentials sidebar. Ideal for human review; not recommended for strict legacy ATS portals.",
    category: "creative",
    regions: ["us_uk", "eu"],
    supportsPhoto: false,
    atsFriendly: false,
    bestFor: [
      "Designers, PMs, and portfolio-led applications",
      "Direct email or recruiter outreach",
      "Visual hierarchy over automated parsing",
    ],
    atsStatement:
      "Not ATS-first: two-column sidebar layouts can reorder text in older parsers. Use Plain ATS for Workday/Taleo.",
    renderHtml: (draft, region) => renderResumeHtml(draft, "two-column-pro", region),
  },
  {
    id: "india-corporate",
    name: "India Corporate",
    description:
      "Tailored for Indian corporate hiring: includes academic percentage/CGPA fields, candidate details, and a formal declaration block.",
    category: "modern",
    regions: ["india_corporate"],
    supportsPhoto: true,
    atsFriendly: true,
    bestFor: [
      "Indian enterprise, GCC, and consulting roles",
      "Lateral hires requiring academic percentages",
      "Formal HR compliance workflows",
    ],
    atsStatement:
      "ATS-safe single-column format with explicit India corporate declaration and percentage fields.",
    renderHtml: (draft) =>
      renderResumeHtml(draft, "india-corporate", "india_corporate"),
  },
  {
    id: "india-campus",
    name: "India Campus",
    description:
      "Education-forward layout placing degree, CGPA/percentage, GitHub projects, and verified certifications above internships.",
    category: "minimal",
    regions: ["india_campus"],
    supportsPhoto: false,
    atsFriendly: true,
    bestFor: [
      "Campus placements and off-campus new grads",
      "Hackathon & GitHub-driven student profiles",
      "Internship-to-FTE conversions",
    ],
    atsStatement:
      "Single-column ATS-first layout tuned for campus placement portals and Superset/AMCAT exports.",
    renderHtml: (draft) =>
      renderResumeHtml(draft, "india-campus", "india_campus"),
  },
  {
    id: "eu-standard",
    name: "EU Standard",
    description:
      "A4-sized GDPR-conscious layout with MM/YYYY date formatting and zero unnecessary personal attributes.",
    category: "minimal",
    regions: ["eu"],
    supportsPhoto: true,
    atsFriendly: true,
    bestFor: [
      "Germany, Netherlands, UK, and Nordics applications",
      "A4 print and European ATS compliance",
      "GDPR-minimal candidate disclosures",
    ],
    atsStatement:
      "ATS-friendly A4 single-column layout compliant with European date and privacy conventions.",
    renderHtml: (draft) => renderResumeHtml(draft, "eu-standard", "eu"),
  },
] as const;

export function getTemplateById(id: string): ResumeTemplateSpec | undefined {
  return TEMPLATE_REGISTRY.find((t) => t.id === id);
}
