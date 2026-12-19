import type { DraftResume, RegionMode } from "@/lib/pipeline/schemas";

export const ONBOARDING_TEMPLATE_OPTIONS = [
  { id: "plain-ats", name: "Plain ATS", description: "Single-column, standard headings, zero color." },
  { id: "compact-one-page", name: "Compact One-Page", description: "Tight vertical rhythm for fast 6-second scans." },
  { id: "modern-indigo", name: "Modern Indigo", description: "Clean hierarchy with subtle indigo rules." },
  { id: "india-corporate", name: "India Corporate", description: "Includes declaration and academic percentage fields." },
  { id: "india-campus", name: "India Campus", description: "Education-forward layout for campus placements." },
  { id: "eu-standard", name: "EU Standard", description: "A4-sized GDPR-minimal layout." },
] as const;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderOnboardingPreviewHtml(
  draft: DraftResume,
  templateId: string,
  regionMode: RegionMode
): string {
  const accent = templateId === "modern-indigo" ? "#2B2D6E" : "#0B1020";
  const workHtml = draft.work
    .map(
      (w) =>
        `<div><strong>${escapeHtml(w.position)}</strong> — ${escapeHtml(w.company)}<ul>${w.bullets
          .map((b) => `<li>${escapeHtml(b.text)}</li>`)
          .join("")}</ul></div>`
    )
    .join("");
  const projHtml = draft.projects
    .map(
      (p) =>
        `<div><strong>${escapeHtml(p.name)}</strong><ul>${p.bullets
          .map((b) => `<li>${escapeHtml(b.text)}</li>`)
          .join("")}</ul></div>`
    )
    .join("");

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><style>
    body { font-family: Arial, sans-serif; color: #0B1020; font-size: 10pt; line-height: 1.4; padding: 18px; margin: 0; }
    h1 { font-size: 16pt; margin: 0 0 2px; color: ${accent}; }
    h2 { font-size: 10pt; text-transform: uppercase; color: ${accent}; border-bottom: 1px solid #E4E7F0; margin: 12px 0 4px; }
    ul { margin: 4px 0 8px 16px; padding: 0; }
  </style></head><body>
    <h1>${escapeHtml(draft.basics.name)}</h1>
    <div>${escapeHtml(draft.basics.label)} · ${escapeHtml(regionMode)}</div>
    ${workHtml ? `<h2>Experience</h2>${workHtml}` : ""}
    ${projHtml ? `<h2>Projects</h2>${projHtml}` : ""}
  </body></html>`;
}
