export interface HelpArticle {
  slug: string;
  title: string;
  summary: string;
  body: string[];
}

export const HELP_ARTICLES: readonly HelpArticle[] = [
  {
    slug: "how-provenance-prevents-hallucinations",
    title: "How provenance prevents AI hallucinations",
    summary: "Every bullet must resolve to a GitHub repo, credential, or logged achievement.",
    body: [
      "UdaanWerk attaches an EvidenceRef (sourceId, kind, locator) to every generated bullet.",
      "The Auditor checks every sourceId against your verified sources and blocks PDF/DOCX export if any bullet is unresolved.",
    ],
  },
  {
    slug: "bring-your-own-key-privacy",
    title: "Bring-your-own-key (BYOK) privacy model",
    summary: "How your Gemini, OpenAI, or Anthropic keys are encrypted at rest.",
    body: [
      "API keys are encrypted with AES-256-GCM server-side and stored in api_keys with zero RLS policies.",
      "Keys are decrypted only in memory inside a server-only module at the moment of an outbound call.",
    ],
  },
  {
    slug: "local-ollama-mode",
    title: "Running UdaanWerk 100% locally with Ollama",
    summary: "Keep prompts and resume text on your own machine with llama3.1:8b or qwen2.5:7b.",
    body: [
      "Enable 'Run on my machine' under Settings > Privacy & Local Mode.",
      "Your browser calls http://localhost:11434 directly; the server never sees prompt text.",
    ],
  },
  {
    slug: "store-100-credentials-show-5",
    title: "How to curate 100+ certificates down to 5 resume picks",
    summary: "Keep your full vault while surfacing only the highest-signal credentials per job.",
    body: [
      "Store unlimited certificates in Profile > Credential Vault.",
      "Flag up to 5 Resume Picks, or let the ProfileSynthesizer rank the top 5 for each JD.",
    ],
  },
  {
    slug: "regional-hiring-modes",
    title: "US/UK, India Corporate, India Campus, and EU formatting modes",
    summary: "Automatic layout, date format, academic percentage, and declaration switching.",
    body: [
      "US/UK enforces single-column Letter output with no photo or biodata.",
      "India Corporate & Campus add percentage/CGPA and formal declaration blocks automatically.",
    ],
  },
  {
    slug: "ats-readiness-score-explained",
    title: "How the deterministic ATS Readiness Score works",
    summary: "Understand sections, keyword coverage, formatting, and readability weights.",
    body: [
      "Same inputs always produce the same deterministic ATS sub-scores (sections 25, keywords 35, formatting 20, readability 20).",
    ],
  },
  {
    slug: "github-ingestion-and-drafts",
    title: "Connecting GitHub without auto-publishing",
    summary: "All imported repositories arrive as unconfirmed drafts until you approve them.",
    body: [
      "We request read-only read:user public_repo scope and cache repository metadata for 24 hours.",
    ],
  },
  {
    slug: "linkedin-pdf-import-retention",
    title: "LinkedIn PDF import and 30-day auto-deletion",
    summary: "Review parsed work and education side-by-side before saving.",
    body: [
      "Uploaded LinkedIn PDFs are stored in a private per-user bucket and deleted automatically after 30 days.",
    ],
  },
  {
    slug: "custom-domain-microsites",
    title: "Setting up a custom domain for your public resume",
    summary: "Point resume.yourdomain.com to /r/[slug] via CNAME.",
    body: [
      "Add a CNAME record pointing to cname.udaanwerk.com and click Verify CNAME in Settings > Domain.",
    ],
  },
  {
    slug: "coach-campus-export-permissions",
    title: "Coach review comments and export permissions",
    summary: "Members keep full control of their resume exports in campus organizations.",
    body: [
      "Coaches can leave inline review comments, but resume export stays locked unless the member grants export_permission.",
    ],
  },
  {
    slug: "billing-grace-period-and-upgrades",
    title: "Pro & Team plans, Stripe Portal, and 7-day grace period",
    summary: "What happens if a renewal payment fails and how to manage seats.",
    body: [
      "Pro ($12/mo) and Team ($8/seat/mo, min 3 seats) include a 7-day grace period past current_period_end before downgrading to Free.",
    ],
  },
  {
    slug: "dsar-export-and-deletion",
    title: "Exporting or hard-deleting all your data (GDPR / DPDP)",
    summary: "Request a complete JSON export or confirmed hard deletion within 7 days.",
    body: [
      "Use Settings > Privacy to export everything or initiate a confirmed DSAR deletion across all tables and storage.",
    ],
  },
] as const;
