import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import {
  getPaywallOfferForUser,
  PAYWALL_MOMENTS,
  type PaywallMoment,
} from "@/lib/billing/paywall";
import {
  aggregateObjections,
  processReferralActivation,
} from "@/lib/billing/referrals";
import sitemap from "@/app/sitemap";

describe("Milestone 13: Conversion, Paywall, Pricing & Referrals", () => {
  it("provides contextual copy and pricing for all 5 high-intent paywall moments", () => {
    const moments: PaywallMoment[] = [
      "4th_generation",
      "2nd_resume_link",
      "accessible_pdf",
      "multilingual_export",
      "custom_domain",
    ];
    for (const m of moments) {
      const cfg = PAYWALL_MOMENTS[m];
      expect(cfg.title.length).toBeGreaterThan(5);
      expect(cfg.whatYouLose.length).toBeGreaterThan(10);
      expect(cfg.priceLabel).toContain("$12/mo");
      expect(cfg.proBenefits.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("buckets trial A/B deterministically by userId and gates 7-day trial behind activation", () => {
    const notActivated = getPaywallOfferForUser("user-b-test", false);
    expect(notActivated.trialEligible).toBe(false);

    // Find a userId that buckets to variant B
    let variantBUser = "";
    for (let i = 0; i < 50; i++) {
      const candidate = `user-trial-${i}`;
      if (getPaywallOfferForUser(candidate, true).variant === "B") {
        variantBUser = candidate;
        break;
      }
    }
    expect(variantBUser).not.toBe("");
    const activatedB = getPaywallOfferForUser(variantBUser, true);
    expect(activatedB.trialEligible).toBe(true);
    expect(activatedB.ctaLabel).toContain("7 days free");
  });

  it("grants 1 free month of Pro to both users on referral activation and is idempotent", () => {
    const first = processReferralActivation({
      id: "ref-1",
      referrer_user_id: "referrer-1",
      referred_user_id: "referred-1",
      activated_at: null,
      reward_granted: false,
    });
    expect(first.shouldGrant).toBe(true);
    expect(first.rewardMonthsEach).toBe(1);
    expect(first.updatedReferral.reward_granted).toBe(true);

    const repeat = processReferralActivation(first.updatedReferral);
    expect(repeat.shouldGrant).toBe(false);
    expect(repeat.rewardMonthsEach).toBe(0);
  });

  it("aggregates paywall objections accurately and includes /pricing in sitemap", () => {
    const agg = aggregateObjections([
      { moment: "4th_generation", reason: "Too expensive" },
      { moment: "4th_generation", reason: "Too expensive" },
      { moment: "accessible_pdf", reason: "Free tier is enough for now" },
    ]);

    expect(agg.byReason[0]).toEqual({ reason: "Too expensive", count: 2 });
    expect(agg.byMoment[0]).toEqual({ moment: "4th_generation", count: 2 });

    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/pricing"))).toBe(true);
  });
});
