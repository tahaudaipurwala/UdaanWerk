import { NextResponse } from "next/server";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";
import { runAuditor } from "@/lib/pipeline/auditor";
import { getIndustryContext } from "@/lib/pipeline/industry";
import { DraftResumeSchema } from "@/lib/pipeline/schemas";

const MAX_PDF_BYTES = 5 * 1024 * 1024;

function textToMinimalDraft(resumeText: string, fallbackTitle: string) {
  const lines = resumeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const lower = resumeText.toLowerCase();

  const emailMatch = resumeText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const bullets = lines
    .filter((l) => l.length >= 20)
    .slice(0, 6)
    .map((text, idx) => ({
      bulletId: `free-${idx + 1}`,
      text: text.slice(0, 210),
      evidence: {
        sourceId: "free-upload",
        kind: "manual" as const,
        locator: `line:${idx + 1}`,
      },
    }));

  const hasWork = /\b(experience|work history|employment)\b/i.test(lower);
  const hasEdu = /\b(education|university|b\.tech|b\.s\.|bachelor|master)\b/i.test(lower);
  const hasSkills = /\b(skills|technologies|stack)\b/i.test(lower);
  const hasProjects = /\b(projects|github)\b/i.test(lower);

  return DraftResumeSchema.parse({
    basics: {
      name: lines[0]?.slice(0, 60) || "Candidate",
      label: fallbackTitle,
      email: emailMatch?.[0] ?? "",
      summary: lines.slice(1, 3).join(" ").slice(0, 240),
    },
    work: hasWork
      ? [
          {
            company: "Uploaded Resume",
            position: fallbackTitle,
            startDate: "2022",
            endDate: "Present",
            bullets: bullets.slice(0, 3),
          },
        ]
      : [],
    projects: hasProjects
      ? [
          {
            name: "Extracted Projects",
            keywords: [],
            bullets: bullets.slice(3, 5),
          },
        ]
      : [],
    education: hasEdu
      ? [
          {
            institution: "Detected Education",
            studyType: "Degree",
            area: "",
            startDate: "",
            endDate: "",
          },
        ]
      : [],
    certificates: [],
    skills: hasSkills
      ? [{ category: "Extracted", items: lines.slice(0, 5) }]
      : [],
    provenance: bullets.map((b) => ({
      bulletId: b.bulletId,
      section: "work" as const,
      text: b.text,
      evidence: b.evidence,
      unresolved: false,
    })),
  });
}

/**
 * Deterministic-only free ATS checker (zero LLM calls).
 * Accepts multipart/form-data (file + optional jdText) or JSON ({ resumeText, jdText }).
 */
export async function POST(request: Request) {
  const startedAt = Date.now();
  let resumeText = "";
  let jdText = "";

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    jdText = String(formData.get("jdText") ?? "");
    const rawResumeText = String(formData.get("resumeText") ?? "");

    if (file instanceof File && file.size > 0) {
      if (file.type !== "application/pdf") {
        return NextResponse.json({ error: "Only PDF files are accepted." }, { status: 400 });
      }
      if (file.size > MAX_PDF_BYTES) {
        return NextResponse.json({ error: "PDF must be under 5 MB." }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      try {
        const parsed = await parser.getText({ first: 4 });
        resumeText = parsed.text ?? "";
      } finally {
        await parser.destroy();
      }
    } else {
      resumeText = rawResumeText;
    }
  } else {
    const body = (await request.json().catch(() => ({}))) as {
      resumeText?: string;
      jdText?: string;
    };
    resumeText = body.resumeText ?? "";
    jdText = body.jdText ?? "";
  }

  if (resumeText.trim().length < 20) {
    return NextResponse.json(
      { error: "Please upload a text-selectable PDF or paste at least 20 characters." },
      { status: 400 }
    );
  }

  const effectiveJd =
    jdText.trim().length >= 40
      ? jdText.trim()
      : "Software Engineer\nBuild reliable TypeScript, Python, Go, SQL, Postgres, Redis, and Docker systems with automated CI/CD.";

  const jobSignals = deterministicJobPrePass(effectiveJd);
  const industryCtx = getIndustryContext(jobSignals.roleFamily, "us_uk");
  const draft = textToMinimalDraft(resumeText, jobSignals.title);
  const { report } = await runAuditor(
    draft,
    jobSignals,
    industryCtx,
    "us_uk",
    new Set(["free-upload"])
  );

  return NextResponse.json({
    atsScore: report.atsScore,
    breakdown: report.breakdown,
    extractedParserPreview: report.extractedParserPreview,
    missingKeywords: report.missingKeywords,
    cliches: report.cliches,
    tokenUsage: {
      llmCalls: 0,
      inputTokens: 0,
      outputTokens: 0,
    },
    durationMs: Date.now() - startedAt,
  });
}
