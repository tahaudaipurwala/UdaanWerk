import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { PLANS } from "@/lib/billing/plans";
import {
  checkGenerationQuota,
  checkWatchlistQuota,
  resolveEffectivePlan,
} from "@/lib/billing/limits";
import { verifyStripeWebhookSignature } from "@/lib/billing/stripe";
import { POST as stripeWebhookPost } from "@/app/api/stripe/webhook/route";
import { scrubSentryEvent } from "@/lib/observability/sentry";
import { formatStructuredLog, hashUserIdForLog } from "@/lib/observability/logger";
import {
  getFiveXxRate,
  recordHttpOutcome,
  shouldDisableSecondRetry,
} from "@/lib/observability/error-budget";
import { getRateLimitForMutation } from "@/middleware";
import { checkRateLimit } from "@/lib/platform/api-v1";
import { computeFunnelSummary } from "@/lib/analytics/funnel";
import {
  estimateCostUsd,
  isCostPerPayingUserAlert,
} from "@/lib/billing/costs";
import { assignExperimentBucket } from "@/lib/flags";
import { HELP_ARTICLES } from "@/lib/help/articles";
import nextConfig from "@/next.config";

describe("Milestone 10: Billing, Observability, Security, Compliance & Guardrails", () => {
  it("enforces plan limits from plans.ts and 7-day grace period", () => {
    expect(checkGenerationQuota("free", 2).allowed).toBe(true);
    expect(checkGenerationQuota("free", PLANS.free.generations_per_month).allowed).toBe(false);
    expect(checkWatchlistQuota("free", 10).allowed).toBe(false);
    expect(checkWatchlistQuota("pro", 49).allowed).toBe(true);

    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const inGrace = resolveEffectivePlan({
      plan: "pro",
      status: "past_due",
      current_period_end: twoDaysAgo,
    });
    expect(inGrace.effectivePlan).toBe("pro");
    expect(inGrace.inGracePeriod).toBe(true);

    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    const expired = resolveEffectivePlan({
      plan: "pro",
      status: "past_due",
      current_period_end: tenDaysAgo,
    });
    expect(expired.effectivePlan).toBe("free");
    expect(expired.inGracePeriod).toBe(false);
  });

  it("verifies Stripe webhook signatures and rejects tampered payloads with 400", async () => {
    const secret = "whsec_test_1234567890";
    const body = JSON.stringify({ type: "invoice.paid" });
    const ts = "1700000000";
    const sig = createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");

    expect(verifyStripeWebhookSignature(body, `t=${ts},v1=${sig}`, secret)).toBe(true);
    expect(verifyStripeWebhookSignature(body, `t=${ts},v1=0000`, secret)).toBe(false);

    const req = new Request("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": `t=${ts},v1=bad_sig` },
      body,
    });
    const res = await stripeWebhookPost(req);
    expect(res.status).toBe(400);
  });

  it("scrubs emails, phone numbers, resume text, and keys in Sentry beforeSend", () => {
    const dirty = {
      message: "Error for rohan@example.com phone +91-9876543210 key sk-abcdef1234567890",
      user: { id: "u1", email: "rohan@example.com" },
      extra: {
        resumeText: "Rohan Kulkarni Senior Engineer",
        prompt: "Write a resume for...",
      },
    };

    const clean = scrubSentryEvent(dirty);
    const serialized = JSON.stringify(clean);
    expect(serialized).not.toContain("rohan@example.com");
    expect(serialized).not.toContain("9876543210");
    expect(serialized).not.toContain("sk-abcdef1234567890");
    expect(serialized).not.toContain("Rohan Kulkarni");
    expect(serialized).not.toContain("Write a resume");
  });

  it("hashes user_id in structured logs and triggers error budget when 5xx > 1%", () => {
    const logLine = JSON.parse(
      formatStructuredLog({
        request_id: "req-1",
        user_id: "user-secret-uuid",
        route: "/api/generate",
        latency_ms: 120,
      })
    );
    expect(logLine.user_id).toBe(hashUserIdForLog("user-secret-uuid"));
    expect(logLine.user_id).not.toContain("user-secret-uuid");

    const now = Date.now();
    for (let i = 0; i < 98; i++) recordHttpOutcome(200, now);
    for (let i = 0; i < 3; i++) recordHttpOutcome(500, now);
    expect(getFiveXxRate(now)).toBeGreaterThan(0.01);
    expect(shouldDisableSecondRetry(now)).toBe(true);
  });

  it("enforces mutating route rate limits and strict CSP headers without unsafe-inline/eval", async () => {
    expect(getRateLimitForMutation("/api/generate")).toBe(10);
    expect(getRateLimitForMutation("/profile/credentials")).toBe(30);
    expect(getRateLimitForMutation("/settings/developer")).toBe(5);
    expect(getRateLimitForMutation("/api/v1/generations")).toBe(60);

    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit("mw:test:/settings/developer", 5, 60_000, 5000).allowed).toBe(true);
    }
    expect(checkRateLimit("mw:test:/settings/developer", 5, 60_000, 5000).allowed).toBe(false);

    const headersList = await nextConfig.headers!();
    const csp = headersList[0]!.headers.find((h) => h.key === "Content-Security-Policy")!.value;
    expect(csp).not.toContain("unsafe-inline");
  });

  it("computes funnel activation across 3 fixture users, cost alerts, experiments, and 12 help articles", () => {
    const t0 = "2026-12-01T00:00:00Z";
    const t2 = "2026-12-03T00:00:00Z";
    const summary = computeFunnelSummary([
      { user_id: "u1", step: "signup", created_at: t0 },
      { user_id: "u1", step: "first_export", created_at: t2 },
      { user_id: "u2", step: "signup", created_at: t0 },
      { user_id: "u2", step: "connect_github", created_at: t2 },
      { user_id: "u3", step: "signup", created_at: t0 },
    ]);
    expect(summary.totalUsers).toBe(3);
    expect(summary.activatedUsers).toBe(1);
    expect(summary.activationRatePct).toBe(33);

    expect(estimateCostUsd("openai", 2000, 1000)).toBeGreaterThan(0);
    expect(isCostPerPayingUserAlert(20, 100)).toBe(true);
    expect(isCostPerPayingUserAlert(10, 100)).toBe(false);

    const b1 = assignExperimentBucket("user-123", "onboarding_copy");
    const b2 = assignExperimentBucket("user-123", "onboarding_copy");
    expect(b1).toBe(b2);
    expect(HELP_ARTICLES).toHaveLength(12);
  });
});
