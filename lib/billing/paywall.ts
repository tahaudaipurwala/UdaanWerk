import { PLANS } from "./plans";
import { assignExperimentBucket } from "@/lib/flags";

export type PaywallMoment =
  | "4th_generation"
  | "2nd_resume_link"
  | "accessible_pdf"
  | "multilingual_export"
  | "custom_domain";

export interface PaywallPromptConfig {
  moment: PaywallMoment;
  title: string;
  whatYouLose: string;
  priceLabel: string;
  proBenefits: string[];
}

export const PAYWALL_MOMENTS: Record<PaywallMoment, PaywallPromptConfig> = {
  "4th_generation": {
    moment: "4th_generation",
    title: "Generate your 4th tailored resume this month",
    whatYouLose:
      "You've used all 3 Free generations this month. Without Pro, you'll wait until next month to tailor another JD.",
    priceLabel: `$${PLANS.pro.priceMonthlyUsd}/mo (or $10/mo billed annually)`,
    proBenefits: [
      "Unlimited tailored generations with BYOK",
      "DOCX + Accessible PDF + 6-language export",
      "20 shareable resume links & 50 watchlist companies",
    ],
  },
  "2nd_resume_link": {
    moment: "2nd_resume_link",
    title: "Create a 2nd role-specific shareable link",
    whatYouLose:
      "Free includes 1 active resume link. Creating a second link for another role requires Pro.",
    priceLabel: `$${PLANS.pro.priceMonthlyUsd}/mo`,
    proBenefits: [
      "Up to 20 active role-specific resume links",
      "Per-link referrer & download analytics",
      "Custom domain microsite support",
    ],
  },
  accessible_pdf: {
    moment: "accessible_pdf",
    title: "Export a tagged, WCAG-accessible PDF",
    whatYouLose:
      "Free includes standard PDF export. Tagged heading structure for screen readers and strict enterprise portals requires Pro.",
    priceLabel: `$${PLANS.pro.priceMonthlyUsd}/mo`,
    proBenefits: [
      "Tagged accessible PDF + DOCX export",
      "Unlimited BYOK generations",
      "6-language resume & cover letter export",
    ],
  },
  multilingual_export: {
    moment: "multilingual_export",
    title: "Export your resume in Hindi, German, French, Portuguese, or Spanish",
    whatYouLose:
      "Free exports in English only. Multi-language localized headers and summaries require Pro.",
    priceLabel: `$${PLANS.pro.priceMonthlyUsd}/mo`,
    proBenefits: [
      "All 6 supported languages with preserved proper nouns",
      "Translated cover letters with original evidence quotes",
      "Accessible PDF & DOCX downloads",
    ],
  },
  custom_domain: {
    moment: "custom_domain",
    title: "Serve your resume on your own custom domain",
    whatYouLose:
      "Free links are hosted on udaanwerk.com/r/slug. Pointing resume.yourdomain.com requires Pro.",
    priceLabel: `$${PLANS.pro.priceMonthlyUsd}/mo`,
    proBenefits: [
      "Custom CNAME microsite without UdaanWerk footer branding",
      "20 active resume links",
      "Automatic OG image generation",
    ],
  },
};

export function getPaywallOfferForUser(
  userId: string,
  hasCompletedActivation: boolean
): {
  variant: "A" | "B";
  ctaLabel: string;
  trialEligible: boolean;
} {
  const variant = assignExperimentBucket(userId, "trial_paywall_v1");
  const trialEligible = variant === "B" && hasCompletedActivation;
  return {
    variant,
    trialEligible,
    ctaLabel: trialEligible
      ? "Try Pro for 7 days free"
      : `Upgrade to Pro — $${PLANS.pro.priceMonthlyUsd}/mo`,
  };
}
