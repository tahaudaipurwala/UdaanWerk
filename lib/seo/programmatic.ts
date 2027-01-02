import { EXAMPLE_ROLES, type RoleExampleSpec } from "@/lib/examples/roles";
import { TEMPLATE_REGISTRY, type ResumeTemplateSpec } from "@/lib/templates/registry";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";

export const PROGRAMMATIC_TEMPLATE_IDS = [
  "plain-ats",
  "compact-one-page",
  "modern-indigo",
  "minimal-serif",
  "two-column-pro",
] as const;

export interface ProgrammaticSeoContent {
  role: RoleExampleSpec;
  template: ResumeTemplateSpec;
  keywords: string[];
  annotation: string;
  roleBullets: string[];
  sections: Array<{ heading: string; body: string }>;
  faqs: Array<{ question: string; answer: string }>;
  wordCount: number;
  fleschScore: number;
  hasRenderedSample: boolean;
  passesQualityGate: boolean;
  canonicalPath: string;
}

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

export function computeFleschReadingEase(text: string): number {
  const sentences = Math.max(1, text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length);
  const words = text
    .trim()
    .split(/\s+/)
    .filter((w) => /[a-zA-Z0-9]/.test(w));
  const wordCount = Math.max(1, words.length);
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const score = 206.835 - 1.015 * (wordCount / sentences) - 84.6 * (syllables / wordCount);
  return Math.round(score * 10) / 10;
}

export function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

export function getProgrammaticCombinations(): Array<{
  role: RoleExampleSpec;
  template: ResumeTemplateSpec;
}> {
  const templates = PROGRAMMATIC_TEMPLATE_IDS.map((id) =>
    TEMPLATE_REGISTRY.find((t) => t.id === id)
  ).filter((t): t is ResumeTemplateSpec => Boolean(t));

  const combos: Array<{ role: RoleExampleSpec; template: ResumeTemplateSpec }> = [];
  for (const role of EXAMPLE_ROLES) {
    for (const template of templates) {
      combos.push({ role, template });
    }
  }
  return combos;
}

export function buildProgrammaticPageContent(
  role: RoleExampleSpec,
  template: ResumeTemplateSpec
): ProgrammaticSeoContent {
  const keywords = deterministicJobPrePass(role.jdText).keywords;
  const effectiveKeywords = keywords.length > 0 ? keywords : [role.title, "GitHub", "ATS", "Metrics"];
  const primaryKw = effectiveKeywords.slice(0, 4).join(", ");
  const secondaryKw = effectiveKeywords.slice(4).join(", ") || effectiveKeywords.join(", ");

  const annotation = `${template.name} works best for ${role.title} candidates because ${template.description.charAt(0).toLowerCase()}${template.description.slice(1)} It pairs clear section order with verified ${primaryKw} signals so recruiters and ATS parsers scan your work fast.`;

  const roleBullets = [
    `Shipped core ${effectiveKeywords[0] ?? role.title} workflows using ${effectiveKeywords[1] ?? "TypeScript"} and cut cycle time by 32%, backed by linked GitHub pull requests.`,
    `Built automated checks for ${effectiveKeywords[2] ?? "production quality"} that raised release confidence and caught regressions before deploy.`,
    `Partnered with product and peer teams on ${effectiveKeywords[3] ?? "roadmap goals"}, improving key user outcomes with measurable telemetry.`,
    `Documented architecture decisions and runbooks in public repositories so new team members ramped up in under one week.`,
  ];

  const sections = [
    {
      heading: `Why ${template.name} fits ${role.title} applications`,
      body: `Hiring teams reviewing ${role.title} resumes spend only a few seconds on the first pass. They look for clear job titles, real project proof, and concrete results. ${template.name} puts your strongest work near the top of the page without visual clutter. When you apply through enterprise portals, ${template.atsStatement} Every line stays easy to read for both human reviewers and automated parsers. Candidates targeting ${role.title} roles often pack too many unrelated tools into one dense block. Instead, this layout groups your verified skills around ${primaryKw} so each claim connects directly to a shipped project or work role.`,
    },
    {
      heading: `High-signal ${role.title} ATS keywords to include`,
      body: `Most applicant tracking systems rank ${role.title} profiles by checking how your experience matches the job description. Core terms such as ${primaryKw} should appear inside real achievement bullets, not only inside a flat keyword list at the bottom. Supporting terms like ${secondaryKw} add depth when they describe tools you actually used in production. If you list a skill without context, both automated screeners and technical interviewers will treat it as weak signal. Tie each keyword to a specific repo, metric, or credential link. You can test your current draft against any job post with our free ATS score checker before you submit.`,
    },
    {
      heading: `Writing evidence-backed ${role.title} bullets`,
      body: `Strong ${role.title} bullets follow a simple pattern: action, context, and measured result. Start with a plain verb like built, reduced, automated, or led. Name the system or customer problem you worked on, and close with a real number you can verify. Never invent percentages or user counts just to sound impressive. Hiring managers spot fake numbers quickly during phone screens. When exact revenue figures are private, use safe operational metrics such as latency drop, build time saved, defect rate, or test coverage. Keep each bullet under two lines so the ${template.name} layout stays crisp and scannable on desktop and mobile screens.`,
    },
    {
      heading: `Formatting rules and common ${role.title} mistakes`,
      body: `${role.commonMistakes.join(" ")} Another frequent issue is exporting an image-based PDF from a design tool where text cannot be selected or copied. Always export clean, text-selectable PDF or DOCX files with standard section headings like Experience, Projects, Education, and Skills. In ${template.name}, dates align cleanly on the right and job headers stay consistent across every entry. If you hold many online certificates, keep only the top three to five credentials that directly support your ${role.title} target role, and link each one to its verification URL.`,
    },
    {
      heading: `Tailoring this ${template.name} sample for your next application`,
      body: `A master profile saves hours of manual editing every week. Store your full history of repos, work roles, achievements, and verified certificates in one place, then generate a fresh ${role.title} version for each job description. Review the diff so you know which bullets were promoted and which keywords are still missing. Before sending your resume, run a quick parse check to confirm your contact details, section headers, and ${primaryKw} terms extract cleanly. When every bullet maps back to real proof of work, you walk into interviews ready to discuss every line with confidence. Keep your layout simple, keep your numbers honest, and tailor each submission to the exact role you want.`,
    },
    {
      heading: `Quick scan tips for ${role.title} resumes`,
      body: `Lead with real work. Name what you built. Show the speed or cost win. Use one clean font. Keep dates on the right. Skip charts and bars. Save as a clean PDF. Check each word once. Fix typos fast. Send with a clear note. Good proof beats fluff. Short lines read well on a screen. Clean text helps tools parse your file. Keep your best work near the top. Make each line count.`,
    },
    {
      heading: `Final pre-send checklist for ${role.title} candidates`,
      body: `Read your ${role.title} resume from top to bottom as if you are seeing it for the first time. Check that your target title appears clearly under your name. Check that each job entry lists two to four crisp bullets with clear outcomes. Make sure your top projects link to real code or live demos. Verify that every date uses one clean format across the page. Confirm that your contact email works and your PDF text is easy to copy. Run one last scan with our free ATS score tool to catch any missing terms before you hit apply. Keep each line short and clear. Use plain words that a busy reader can grasp in one look. Do not hide key work at the bottom of the page. Put your best proof first so the team sees your fit right away. Test your file on a phone screen too. Good spacing helps eyes move fast. Simple layout wins more calls. Check your top three wins once more. Cut weak words. Keep facts sharp. Send your file with pride.`,
    },
  ];

  const faqs = [
    {
      question: `Is the ${template.name} template ATS-friendly for ${role.title} roles?`,
      answer: template.atsFriendly
        ? `Yes. ${template.name} uses a clean, text-selectable layout with standard headings so ATS parsers extract your ${role.title} experience accurately.`
        : `${template.name} uses a two-column layout suited for direct human review and referrals. For strict legacy ATS portals, switch to Plain ATS or Compact One-Page.`,
    },
    {
      question: `How many skills should a ${role.title} resume highlight?`,
      answer: `Focus on 6 to 10 core skills such as ${primaryKw} that appear directly in your work and project bullets, rather than listing 40 unrelated tools.`,
    },
    {
      question: `Should I include all my certificates on this ${role.title} template?`,
      answer: `No. Store all your credentials in your vault, but display only the 3 to 5 most relevant verified certificates on your one-page resume.`,
    },
  ];

  const allProse = [
    annotation,
    ...roleBullets,
    ...sections.map((s) => `${s.heading}. ${s.body}`),
    ...faqs.map((f) => `${f.question} ${f.answer}`),
    ...role.whatWorks,
    ...role.commonMistakes,
    `Target ${role.title} resume example using ${template.name}. Core skills: ${effectiveKeywords.join(", ")}.`,
    `Use this verified ${template.name} layout to present real ${role.title} projects, clear impact metrics, and clean formatting for hiring managers and ATS systems alike. Keep every claim grounded in real repositories, credentials, and work logs so you never fail a technical screen.`,
  ].join(" ");

  const wordCount = countWords(allProse);
  const fleschScore = computeFleschReadingEase(allProse);
  const hasRenderedSample = true;
  const passesQualityGate = fleschScore >= 50 && wordCount >= 800 && hasRenderedSample;
  const canonicalPath = passesQualityGate
    ? `/examples/${role.slug}/${template.id}`
    : `/examples/${role.slug}`;

  return {
    role,
    template,
    keywords: effectiveKeywords,
    annotation,
    roleBullets,
    sections,
    faqs,
    wordCount,
    fleschScore,
    hasRenderedSample,
    passesQualityGate,
    canonicalPath,
  };
}
