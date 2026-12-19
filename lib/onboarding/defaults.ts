import type { RegionMode, RoleFamily } from "@/lib/pipeline/schemas";

export const REGION_LABELS: Record<RegionMode, string> = {
  us_uk: "US / UK",
  india_corporate: "India corporate",
  india_campus: "India campus",
  eu: "EU standard",
};

export const SAMPLE_JD_TEXT = `Senior Backend Engineer
We are hiring a Senior Backend Engineer to build distributed systems in Go and TypeScript.
- Design idempotent payment webhook pipelines with Postgres partitioning and Redis rate limiting.
- Improve p99 latency and instrument services with OpenTelemetry and Docker on Kubernetes.
Nice to have: AWS and CI/CD pipelines.`;

const EU_COUNTRIES = new Set([
  "DE", "FR", "NL", "ES", "IT", "SE", "DK", "FI", "NO", "PL", "AT", "BE", "IE", "PT", "CH",
]);

/**
 * Infers default region_mode from edge IP country header and device Accept-Language.
 */
export function inferRegionMode(
  countryCode?: string | null,
  acceptLanguage?: string | null
): RegionMode {
  const cc = (countryCode ?? "").trim().toUpperCase();
  const lang = (acceptLanguage ?? "").toLowerCase();

  if (cc === "IN" || lang.includes("en-in") || lang.startsWith("hi")) {
    return "india_campus";
  }
  if (EU_COUNTRIES.has(cc) || /^(de|fr|es|it|nl|pt-pt)\b/.test(lang)) {
    return "eu";
  }
  return "us_uk";
}

export function inferRoleFamilyFromHeadline(text: string): RoleFamily {
  const lower = text.toLowerCase();
  if (/\b(frontend|front-end|react|ui engineer)\b/.test(lower)) return "frontend_engineering";
  if (/\b(full[\s-]?stack)\b/.test(lower)) return "fullstack_engineering";
  if (/\b(data|ml|machine learning|analytics)\b/.test(lower)) return "data_ml";
  if (/\b(devops|sre|platform|kubernetes)\b/.test(lower)) return "devops_sre";
  if (/\b(product manager|product management)\b/.test(lower)) return "product_management";
  if (/\b(mobile|ios|android|flutter)\b/.test(lower)) return "mobile_engineering";
  if (/\b(security|appsec|infosec)\b/.test(lower)) return "security_engineering";
  return "backend_engineering";
}
