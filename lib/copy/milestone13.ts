export const MILESTONE13_COPY = {
  pricing: {
    title: "Pricing | UdaanWerk",
    description:
      "Start free forever. Upgrade to Pro ($12/mo) or Team ($8/seat/mo) with 2 months free on annual billing.",
    heading: "Simple, transparent pricing",
    subheading:
      "Free tier stays usable forever. Upgrade when you want unlimited BYOK tailoring, DOCX/accessible exports, or team coaching.",
    monthlyLabel: "Monthly",
    annualLabel: "Annual (2 months free)",
    examplesLinkLabel: "See live resume examples →",
    tiers: [
      {
        id: "free",
        name: "Free",
        audience: "For candidates testing their first tailored application",
        monthlyPrice: "$0",
        annualPrice: "$0",
        ctaLabel: "Start free",
        ctaHref: "/sign-in",
        features: [
          "3 tailored generations / month",
          "ATS Readiness Score on every generation",
          "1 shareable resume link",
          "Plain ATS template + PDF export",
          "10 watched companies",
        ],
      },
      {
        id: "pro",
        name: "Pro",
        audience: "For active job seekers tailoring across roles and regions",
        monthlyPrice: "$12/mo",
        annualPrice: "$120/yr",
        ctaLabel: "Upgrade to Pro",
        ctaHref: "/settings/billing",
        features: [
          "Unlimited generations with BYOK",
          "All 8 templates + DOCX + Accessible PDF",
          "6-language export (EN, HI, DE, FR, PT-BR, ES)",
          "20 resume links + custom domain microsite",
          "50 watched companies",
        ],
      },
      {
        id: "team",
        name: "Team",
        audience: "For university placement cells & career coaches (min 3 seats)",
        monthlyPrice: "$8/seat/mo",
        annualPrice: "$80/seat/yr",
        ctaLabel: "Start Team plan",
        ctaHref: "/settings/billing",
        features: [
          "Everything in Pro for every seat",
          "Coach roster & inline generation comments",
          "500-row CSV bulk campus import",
          "Member-controlled export permissions",
          "Priority support (48h SLA)",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I cancel anytime?",
        answer:
          "Yes. You can cancel in two clicks from Settings > Billing. Your paid features continue through the end of your current billing period.",
      },
      {
        question: "What happens to my data if I downgrade?",
        answer:
          "Your profile, credentials, and starred resumes remain yours. You keep read and export access to existing data.",
      },
      {
        question: "Is BYOK required?",
        answer:
          "No. Free tier includes deterministic synthesis and 3 generations/month with no API key required. Pro unlocks unlimited generations with your own key or local Ollama.",
      },
      {
        question: "Do you offer refunds?",
        answer:
          "Yes. Contact support@udaanwerk.com within 14 days of any charge for a full refund per our Terms of Service.",
      },
    ],
  },
  paywall: {
    noThanksButton: "No thanks",
    objectionTitle: "Quick question: why didn't you upgrade?",
    objections: [
      "Too expensive",
      "Free tier is enough for now",
      "Still evaluating resume quality",
      "Need Team / campus plan instead",
    ],
    objectionSaved: "Thanks — feedback recorded.",
  },
  billing: {
    referralHeading: "Invite a friend, both get 1 free month of Pro",
    referralHint: "When they export their first tailored resume, both accounts receive 1 month free.",
    cancelStep1: "Cancel subscription",
    cancelStep2: "Confirm cancellation",
    canceledNotice: "Subscription canceled — active through current period end.",
  },
} as const;
