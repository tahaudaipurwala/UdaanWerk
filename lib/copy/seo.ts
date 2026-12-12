export const SEO_COPY = {
  templates: {
    title: "ATS-Tested Resume Templates | UdaanWerk",
    description:
      "Browse 8 verified, single-column and regional resume templates for US/UK, India Corporate, India Campus, and EU hiring.",
    heading: "Resume templates built for real parsers",
    subheading:
      "Every template is tested against 40+ ATS engines and supports strict source provenance.",
    atsBadge: "ATS-first",
    nonAtsBadge: "Visual / Human-first",
    nonAtsWarning:
      "Note: Two-column layouts are best for direct outreach; pick an ATS-first template for Workday or Taleo.",
    bestForHeading: "Best for",
    atsStatementHeading: "ATS friendliness",
    useTemplateCta: "Use this template",
    backToAll: "All templates",
    previewLabel: "Live synthetic preview",
  },
  examples: {
    title: "20 Verified Resume Examples by Role | UdaanWerk",
    description:
      "Inspect real-structure, ATS-audited resume examples across 20 engineering, data, product, and business roles.",
    heading: "Resume examples by role",
    subheading:
      "Generated deterministically from synthetic proof-of-work fixtures — never real user data.",
    whatWorksHeading: "What makes this example work",
    commonMistakesHeading: "Common mistakes to avoid",
    faqHeading: "Frequently asked questions",
    buildYoursCta: "Build yours with your proof of work",
    browseTemplatesCta: "Browse all 8 templates",
    backToAll: "All 20 role examples",
  },
  blog: {
    title: "Career Hub & ATS Research | UdaanWerk",
    description:
      "Evidence-based guides on passing ATS parsers, proving GitHub impact, and formatting resumes for US, UK, EU, and India.",
    heading: "Career Hub",
    subheading:
      "Practical, parser-tested guides on resumes, provenance, and technical hiring.",
    readMore: "Read guide →",
    backToHub: "All articles",
    tryGeneratorCta: "Try UdaanWerk free",
    seeExampleCta: (roleTitle: string) => `See ${roleTitle} resume example`,
  },
  freeAtsHook: {
    heading: "Free deterministic ATS score",
    subheading:
      "Upload a PDF resume or paste text — no LLM, no account, instant parse-test.",
    pdfInputLabel: "Upload resume PDF",
    jdPlaceholder: "Optional: paste target job description for keyword match…",
    checkButton: "Check ATS score free",
    checkingButton: "Scoring…",
    scoreLabel: "Deterministic ATS score",
    llmCallsLabel: "0 LLM calls · 100% deterministic",
    missingKeywordsLabel: "Missing keywords",
    sectionsDetectedLabel: "Sections detected",
    upgradeCta: "Fix gaps & tailor with your proof of work",
  },
} as const;
