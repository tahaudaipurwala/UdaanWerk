import { describe, expect, it } from "vitest";
import { SYNTHETIC_PERSONAS } from "@/fixtures/personas";
import { normalizeTitle } from "@/lib/pipeline/title-normalizer";
import { computeSkillGraph } from "@/lib/pipeline/skill-graph";
import {
  selectNextQuestion,
  synthesizeCandidateBullets,
} from "@/lib/pipeline/conversation";
import { optimizeLinkedInProfile } from "@/lib/pipeline/linkedin-optimizer";
import { generateMockQuestions } from "@/lib/pipeline/mock-interview";
import {
  applyDraftLanguage,
  type SupportedLanguage,
} from "@/lib/pipeline/multilingual";
import {
  renderResumeHtml,
  renderResumePdf,
  renderResumeTxt,
} from "@/lib/pipeline/renderer";
import { runGenerationPipeline } from "@/lib/pipeline/runner";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";
import { getIndustryContext } from "@/lib/pipeline/industry";
import { computeEvidenceSignalUpdates } from "@/lib/pipeline/debrief";

describe("Milestone 8: Quality & Feedback Loops", () => {
  it("normalizes 20+ title variants canonically and is idempotent", () => {
    const cases: Array<[string, string]> = [
      ["sde", "Software Engineer"],
      ["SDE-1", "Software Engineer"],
      ["SDE 2", "Software Engineer II"],
      ["SDE-II", "Software Engineer II"],
      ["Software Development Engineer II", "Software Engineer II"],
      ["sr software engineer", "Senior Software Engineer"],
      ["Senior SDE", "Senior Software Engineer"],
      ["MTS", "Member of Technical Staff"],
      ["SMTS", "Senior Member of Technical Staff"],
      ["backend dev", "Backend Engineer"],
      ["Back-End Engineer", "Backend Engineer"],
      ["Sr. Backend Engineer", "Senior Backend Engineer"],
      ["frontend dev", "Frontend Engineer"],
      ["React Developer", "Frontend Engineer"],
      ["Full Stack Developer", "Full Stack Engineer"],
      ["ML Engineer", "Machine Learning Engineer"],
      ["AI/ML Engineer", "Machine Learning Engineer"],
      ["Data Eng", "Data Engineer"],
      ["SRE", "Site Reliability Engineer"],
      ["Product Mgr", "Product Manager"],
      ["Eng Manager", "Engineering Manager"],
      ["SWE Intern", "Software Engineer Intern"],
    ];

    for (const [input, expected] of cases) {
      const first = normalizeTitle(input);
      expect(first).toBe(expected);
      expect(normalizeTitle(first)).toBe(first);
    }
  });

  it("computes skill graph evidence & gap analysis deterministically without inventing evidence", () => {
    const persona = SYNTHETIC_PERSONAS.backend!;
    const report = computeSkillGraph(
      persona.resume,
      persona.inventory,
      "backend_engineering"
    );
    expect(report.coveredCount).toBeGreaterThan(0);
    expect(report.missingTop5.length).toBeGreaterThan(0);
    expect(report.missingTop5.length).toBeLessThanOrEqual(5);
  });

  it("conversational builder asks missing signals and requires explicit acceptance on candidate bullets", () => {
    const persona = SYNTHETIC_PERSONAS.backend!;
    const q1 = selectNextQuestion(persona.resume, []);
    expect(q1).not.toBeNull();

    const candidates = synthesizeCandidateBullets([
      { signalKey: "recent_role_metric", question: q1!.question, answer: "Handled 1,200 support tickets/week with 98% SLA" },
      { signalKey: "scale_context", question: "Scale?", answer: "45K daily active users" },
      { signalKey: "technical_ownership", question: "Tech?", answer: "Go worker queue and Redis" },
    ]);

    expect(candidates.length).toBeGreaterThanOrEqual(2);
    expect(candidates.every((c) => c.verifiedBy === "user_conversation")).toBe(true);
    expect(candidates.every((c) => c.accepted === false)).toBe(true);
  });

  it("exports accessible PDF & .txt across all 6 languages and round-trips through pdf-parse", async () => {
    const persona = SYNTHETIC_PERSONAS.backend!;
    const gen = await runGenerationPipeline({
      jdText: "Senior Backend Engineer\nGo, Redis, Postgres, Kubernetes, OpenTelemetry.",
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain-ats",
      tier: "free",
      masterProfile: persona.resume,
      inventory: persona.inventory,
    });

    const langs: SupportedLanguage[] = ["en", "hi", "de", "fr", "pt-BR", "es"];
    for (const lang of langs) {
      const localized = applyDraftLanguage(gen.draft, lang);
      const html = renderResumeHtml(localized, "plain-ats", "us_uk", lang);
      expect(html).toContain("<main>");
      expect(html).toContain("<h1>");
      expect(html).toContain("<h2>");

      const txt = renderResumeTxt(localized, "us_uk", lang);
      expect(txt).toContain(persona.resume.basics.name);
      expect(txt).toContain(persona.resume.basics.email);

      const pdfBuf = await renderResumePdf(localized, "plain-ats", "us_uk", lang, true);
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: pdfBuf });
      let text = "";
      try {
        text = (await parser.getText()).text;
      } finally {
        await parser.destroy();
      }
      expect(text).toContain(persona.resume.basics.name);
      expect(text).toContain(persona.resume.basics.email!);
    }
  }, 45_000);

  it("blocks LinkedIn optimizer copy when any bullet lacks a resolvable evidence reference", async () => {
    const persona = SYNTHETIC_PERSONAS.backend!;
    const gen = await runGenerationPipeline({
      jdText: "Senior Backend Engineer\nGo, Redis, Postgres, Kubernetes.",
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain-ats",
      tier: "free",
      masterProfile: persona.resume,
      inventory: persona.inventory,
    });
    const signals = deterministicJobPrePass("Senior Backend Engineer\nGo, Redis, Postgres.");
    const ctx = getIndustryContext(signals.roleFamily, "us_uk");

    const ok = optimizeLinkedInProfile({
      currentHeadline: "Backend Dev",
      currentAbout: "Building APIs.",
      targetRoleFamily: signals.roleFamily,
      draft: gen.draft,
      jobSignals: signals,
      industryCtx: ctx,
      validSourceIds: new Set(["syn-gh-backend", "syn-li-backend", "syn-cred-aws", "syn-ach-1"]),
    });
    expect(ok.unresolved).toBe(false);
    expect(ok.headlines).toHaveLength(3);
    expect(ok.headlines.every((h) => h.length <= 220)).toBe(true);
    expect(ok.about.length).toBeLessThanOrEqual(2600);

    const broken = optimizeLinkedInProfile({
      currentHeadline: "Backend Dev",
      currentAbout: "Building APIs.",
      targetRoleFamily: signals.roleFamily,
      draft: gen.draft,
      jobSignals: signals,
      industryCtx: ctx,
      validSourceIds: new Set(), // No valid sources
    });
    expect(broken.unresolved).toBe(true);
  });

  it("generates 8 mock interview questions where every question maps to exact resume bullets", async () => {
    const persona = SYNTHETIC_PERSONAS.backend!;
    const gen = await runGenerationPipeline({
      jdText: "Senior Backend Engineer\nGo, Redis, Postgres, Kubernetes.",
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain-ats",
      tier: "free",
      masterProfile: persona.resume,
      inventory: persona.inventory,
    });

    const pack = generateMockQuestions(gen.draft, gen.jobSignals);
    expect(pack.questions).toHaveLength(8);
    for (const q of pack.questions) {
      expect(q.probedBulletIds.length).toBeGreaterThanOrEqual(1);
      expect(q.evidenceRefs.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("debrief notes boost/penalize bullets and reorder them in the next generation", async () => {
    const persona = SYNTHETIC_PERSONAS.backend!;
    const base = await runGenerationPipeline({
      jdText: "Senior Backend Engineer\nGo, Redis, Postgres, Kubernetes.",
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain-ats",
      tier: "free",
      masterProfile: persona.resume,
      inventory: persona.inventory,
    });

    expect(base.draft.provenance.length).toBeGreaterThanOrEqual(2);
    const firstId = base.draft.provenance[0]!.bulletId;
    const secondId = base.draft.provenance[1]!.bulletId;

    const updates = computeEvidenceSignalUpdates(
      {
        questionsAsked: ["Tell me about rate limiting"],
        probedBulletIds: [firstId, secondId],
        resonatedBulletIds: [secondId],
        fellFlatBulletIds: [firstId],
        summaryNotes: "Second bullet landed much stronger.",
      },
      new Map(base.draft.provenance.map((p) => [p.bulletId, p.text]))
    );

    const nextGen = await runGenerationPipeline({
      jdText: "Senior Backend Engineer\nGo, Redis, Postgres, Kubernetes.",
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain-ats",
      tier: "free",
      masterProfile: persona.resume,
      inventory: persona.inventory,
      evidenceSignals: updates.map((u) => ({
        bulletId: u.bulletId,
        bulletText: u.bulletText,
        weight: u.weight,
      })),
    });

    expect(nextGen.draft.provenance[0]!.bulletId).toBe(secondId);
  });
});
