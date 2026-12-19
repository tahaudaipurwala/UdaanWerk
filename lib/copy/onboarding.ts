export const ONBOARDING_GUIDED_COPY = {
  steps: [
    { id: "connect", label: "Connect" },
    { id: "confirm", label: "Confirm" },
    { id: "target", label: "Target" },
    { id: "export", label: "Export" },
  ],
  regionChip: (regionLabel: string) => `Using ${regionLabel} format — change?`,
  skipGuidedLink: "Skip the guided setup",
  skipStepButton: "Skip for now",
  addMoreLaterBanner:
    "Profile ready — you can still add more credentials, repos, or achievements later.",
  quickStart: {
    heading: "Get your first tailored resume in under 5 minutes",
    subheading: "Pick one starting point. Everything stays private and editable.",
    options: [
      {
        id: "pdf",
        title: "Paste your resume PDF",
        description: "Upload a LinkedIn or existing PDF — edit inline on one screen.",
      },
      {
        id: "github",
        title: "Connect GitHub",
        description: "Import public repos and READMEs as verified project evidence.",
      },
      {
        id: "scratch",
        title: "I'll start from scratch",
        description: "Add 1 work role + 1 project inline in 60 seconds.",
      },
    ],
  },
  confirmStep: {
    heading: "Confirm your proof of work inline",
    nameLabel: "Full name",
    roleLabel: "Current / target role",
    workSummaryLabel: "Key work bullet",
    projectNameLabel: "Featured project name",
    projectDescLabel: "Project impact bullet",
    saveContinueButton: "Save & continue to Target",
  },
  targetStep: {
    heading: "Pick your target role & job description",
    sampleJdButton: "Use a sample job description",
    jdLabel: "Target job description",
    continueExportButton: "Generate & export resume →",
  },
  sidebar: {
    title: "Profile so far",
    mobileToggle: "Profile & live preview",
    livePreviewTitle: "Live preview (Plain ATS)",
    tryAnotherTemplate: "Try another template",
    closeSheet: "Close",
    emptyHint: "Add 1 role, project, or credential to see your live resume preview.",
  },
} as const;
