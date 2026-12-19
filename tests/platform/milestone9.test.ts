import { describe, expect, it } from "vitest";
import {
  canCoachExportMemberResume,
  enforceSeatLimit,
  parseCsvImportRows,
} from "@/lib/platform/org";
import {
  extractCompanyEventsFromHtml,
  formatPlainTextDigest,
  isAllowedByRobotsTxt,
  isBlockedCareersHost,
} from "@/lib/platform/watchlist";
import { verifyCustomDomainCname } from "@/lib/platform/domain";
import {
  checkRateLimit,
  hashApiToken,
  OPENAPI_V1_SPEC,
  signWebhookPayload,
  verifyWebhookSignature,
} from "@/lib/platform/api-v1";
import { GET as getOpenApi } from "@/app/api/v1/openapi.json/route";

describe("Milestone 9 Platform & B2B2C", () => {
  it("blocks coach export unless member grants export_permission", () => {
    expect(canCoachExportMemberResume({ export_permission: false })).toBe(false);
    expect(canCoachExportMemberResume({ export_permission: true })).toBe(true);
  });

  it("parses 100-row campus CSV with 0 errors and deduplicates idempotently", () => {
    const header = "name,email,role_family,target_company";
    const rows = Array.from({ length: 100 }, (_, i) =>
      `Student ${i + 1},student${i + 1}@campus.edu,backend_engineering,Stripe`
    );
    const csv = [header, ...rows, rows[0]!].join("\n"); // 1 duplicate row

    const parsed = parseCsvImportRows(csv);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.rows).toHaveLength(100);
    expect(enforceSeatLimit(10, 100, 500).allowed).toBe(true);
    expect(enforceSeatLimit(450, 100, 500).allowed).toBe(false);
  });

  it("enforces robots.txt, blocks LinkedIn/Indeed, and formats watchlist digest", () => {
    const robots = "User-agent: *\nDisallow: /private-careers\n";
    expect(isAllowedByRobotsTxt(robots, "/careers")).toBe(true);
    expect(isAllowedByRobotsTxt(robots, "/private-careers/jobs")).toBe(false);
    expect(isBlockedCareersHost("https://www.linkedin.com/jobs")).toBe(true);
    expect(isBlockedCareersHost("https://stripe.com/jobs")).toBe(false);

    const events = extractCompanyEventsFromHtml(
      "<h1>Join our team — Open Roles in Engineering</h1>",
      "https://stripe.com/jobs",
      "Stripe"
    );
    expect(events.length).toBeGreaterThan(0);
    const digest = formatPlainTextDigest([
      { companyName: "Stripe", careersUrl: "https://stripe.com/jobs", events },
    ]);
    expect(digest).toContain("Stripe (https://stripe.com/jobs)");
  });

  it("verifies custom domain CNAME via DNS lookup", async () => {
    const ok = await verifyCustomDomainCname(
      "resume.example.com",
      "cname.udaanwerk.com",
      async () => ["cname.udaanwerk.com."]
    );
    expect(ok.verified).toBe(true);

    const bad = await verifyCustomDomainCname(
      "resume.example.com",
      "cname.udaanwerk.com",
      async () => ["other.host.com"]
    );
    expect(bad.verified).toBe(false);
  });

  it("validates OpenAPI 3.1.0 spec, HMAC webhook signatures, and 60 req/min rate limit", async () => {
    const res = getOpenApi();
    const spec = (await res.json()) as typeof OPENAPI_V1_SPEC;
    expect(spec.openapi).toBe("3.1.0");
    expect(spec.paths["/me/profile"]).toBeDefined();
    expect(spec.paths["/generations"]).toBeDefined();

    const payload = JSON.stringify({ event: "generation.completed", atsScore: 88 });
    const secret = "whsec_test_secret";
    const sig = signWebhookPayload(payload, secret, 1700000000);
    expect(verifyWebhookSignature(payload, sig, secret)).toBe(true);
    expect(verifyWebhookSignature(payload, sig, "wrong_secret")).toBe(false);

    const tokenHash = hashApiToken("uw_test_token");
    expect(tokenHash).toHaveLength(64);

    for (let i = 0; i < 60; i++) {
      expect(checkRateLimit("test-bucket-m9", 60, 60_000, 1000).allowed).toBe(true);
    }
    expect(checkRateLimit("test-bucket-m9", 60, 60_000, 1000).allowed).toBe(false);
  });
});
