import { z } from "zod";
import {
  EvidenceRefSchema,
  type DraftResume,
  type IndustryContextOutput,
  type JobSignalOutput,
  type RoleFamily,
} from "./schemas";

export const LinkedInExperienceBlockSchema = z.object({
  company: z.string(),
  position: z.string(),
  bullets: z.array(
    z.object({
      bulletId: z.string(),
      text: z.string(),
      evidence: EvidenceRefSchema,
      unresolved: z.boolean(),
    })
  ).max(5),
});

export const LinkedInOptimizerOutputSchema = z.object({
  headlines: z.array(z.string().max(220)).length(3),
  about: z.string().max(2600),
  experience: z.array(LinkedInExperienceBlockSchema),
  diff: z.object({
    originalHeadline: z.string(),
    originalAbout: z.string(),
    addedKeywords: z.array(z.string()),
  }),
  clichesFound: z.array(z.string()),
  unresolved: z.boolean(),
});

export type LinkedInOptimizerOutput = z.infer<typeof LinkedInOptimizerOutputSchema>;

function stripExternalUrls(text: string): string {
  return text.replace(/https?:\/\/\S+/gi, "").replace(/\s{2,}/g, " ").trim();
}

export function optimizeLinkedInProfile(input: {
  currentHeadline: string;
  currentAbout: string;
  targetRoleFamily: RoleFamily;
  draft: DraftResume;
  jobSignals: JobSignalOutput;
  industryCtx: IndustryContextOutput;
  validSourceIds: Set<string>;
}): LinkedInOptimizerOutput {
  const { currentHeadline, currentAbout, draft, jobSignals, industryCtx, validSourceIds } = input;
  const topSkills = jobSignals.mustHaveSkills.slice(0, 4);
  const skillTag = topSkills.join(" · ") || "Distributed Systems";

  const headlines = [
    `${draft.basics.label} | ${skillTag}`.slice(0, 220),
    `${jobSignals.title} — ${topSkills.slice(0, 3).join(", ") || "Production Engineering"}`.slice(0, 220),
    `${draft.basics.name} · ${draft.basics.label} (${topSkills.slice(0, 2).join(" & ") || "Verified Impact"})`.slice(0, 220),
  ];

  // First-200-chars hook + no external URLs inside About
  const firstProof = draft.provenance[0]?.text ?? draft.basics.summary;
  const rawAbout = `${draft.basics.label} focused on ${skillTag}. ${firstProof}\n\nVerified highlights:\n${draft.provenance
    .slice(0, 3)
    .map((p) => `• ${p.text}`)
    .join("\n")}`;
  const about = stripExternalUrls(rawAbout).slice(0, 2600);

  let hasUnresolved = false;
  const experience = draft.work.slice(0, 3).map((w) => ({
    company: w.company,
    position: w.position,
    bullets: w.bullets.slice(0, 5).map((b) => {
      const ok = Boolean(b.evidence?.sourceId && validSourceIds.has(b.evidence.sourceId));
      if (!ok) hasUnresolved = true;
      return {
        bulletId: b.bulletId,
        text: b.text,
        evidence: b.evidence,
        unresolved: !ok,
      };
    }),
  }));

  const corpus = `${headlines.join(" ")} ${about}`.toLowerCase();
  const clichesFound = industryCtx.clicheBlocklist.filter((c) =>
    corpus.includes(c.toLowerCase())
  );
  if (clichesFound.length > 0) hasUnresolved = true;

  const origLower = `${currentHeadline} ${currentAbout}`.toLowerCase();
  const addedKeywords = topSkills.filter((k) => !origLower.includes(k.toLowerCase()));

  return LinkedInOptimizerOutputSchema.parse({
    headlines,
    about,
    experience,
    diff: {
      originalHeadline: currentHeadline,
      originalAbout: currentAbout,
      addedKeywords,
    },
    clichesFound,
    unresolved: hasUnresolved,
  });
}
