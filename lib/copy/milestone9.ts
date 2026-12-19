export const MILESTONE9_COPY = {
  org: {
    brandLabel: "UdaanWerk Org",
    switchToPersonal: "Switch to Personal",
    navRoster: "Member roster",
    navImport: "Bulk CSV import",
    rosterHeading: "Coach & Campus Roster",
    rosterSubheading:
      "Review member readiness and leave inline comments. Exports remain locked unless the member grants permission.",
    createOrgHeading: "Create an organization",
    orgNamePlaceholder: "Organization or Campus Name",
    createOrgButton: "Create organization",
    exportBlockedLabel: "Export locked (member approval required)",
    exportAllowedLabel: "Export approved by member",
    reviewHeading: "Leave review comment",
    commentPlaceholder: "Inline feedback on this generation…",
    submitCommentButton: "Post comment",
  },
  bulkImport: {
    heading: "Bulk Campus Import",
    subheading:
      "Upload a CSV with columns: name, email, role_family, target_company (max 500 rows). Dry-run before committing.",
    dryRunButton: "Preview dry-run",
    commitButton: "Commit import",
    committedLabel: (count: number) => `Imported ${count} member(s) idempotently.`,
  },
  watchlist: {
    heading: "Company Watchlist & Digest",
    subheading:
      "Track target companies via their public careers pages (robots.txt respected, no LinkedIn scraping).",
    companyPlaceholder: "Company name",
    urlPlaceholder: "https://company.com/careers",
    addButton: "Watch company",
    digestHeading: "Weekly digest inbox",
    digestEmpty: "No watchlist events yet. Run a check or add a company.",
    runDigestButton: "Check watched pages",
    capNotice: (limit: number) => `Free tier limit: ${limit} companies (BYOK: 50).`,
  },
  domain: {
    heading: "Custom Domain Microsite",
    subheading:
      "Point your own subdomain (e.g. resume.firstname.com) to your public resume link via CNAME.",
    domainPlaceholder: "resume.yourdomain.com",
    slugPlaceholder: "your-slug",
    addButton: "Save domain",
    verifyButton: "Verify CNAME",
    cnameTarget: "cname.udaanwerk.com",
  },
  privacy: {
    heading: "Privacy & Local Mode",
    subheading: "Control where AI prompts run and inspect our zero-PII analytics guarantee.",
    localToggleLabel: "Run on my machine (Ollama)",
    localExplanation:
      "Nothing about your resume leaves this device. Your browser calls your local Ollama endpoint directly; the server never receives prompt text.",
    endpointLabel: "Ollama endpoint",
    modelLabel: "Recommended local model",
    diagnosticButton: "Run server-isolation diagnostic",
    diagnosticPass: "Confirmed: 0 outbound LLM calls from UdaanWerk server in local mode.",
    analyticsHeading: "Exact analytics_events columns (zero PII)",
  },
  developer: {
    heading: "Developer API & Webhooks",
    subheading:
      "Create per-user Bearer tokens (60 req/min) and configure HMAC-signed webhooks.",
    tokenNamePlaceholder: "Token label (e.g. CLI script)",
    createTokenButton: "Create API token",
    revokeButton: "Revoke",
    webhookUrlPlaceholder: "https://your-app.com/webhooks/udaanwerk",
    saveWebhookButton: "Save webhook",
    openApiLabel: "OpenAPI 3.1 Spec",
  },
} as const;
