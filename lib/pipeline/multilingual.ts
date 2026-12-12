import { z } from "zod";
import type { DraftResume } from "./schemas";
import type { CoverLetterDraft } from "./cover-letter";

export const SupportedLanguageSchema = z.enum([
  "en",
  "hi",
  "de",
  "fr",
  "pt-BR",
  "es",
]);

export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: "English",
  hi: "Hindi (हिन्दी)",
  de: "German (Deutsch)",
  fr: "French (Français)",
  "pt-BR": "Portuguese (BR)",
  es: "Spanish (Español)",
};

export const SECTION_LABELS: Record<
  SupportedLanguage,
  {
    summary: string;
    experience: string;
    projects: string;
    education: string;
    certifications: string;
    skills: string;
    declaration: string;
    disclosure: string;
  }
> = {
  en: {
    summary: "Summary",
    experience: "Experience",
    projects: "Projects",
    education: "Education",
    certifications: "Certifications",
    skills: "Skills",
    declaration: "Declaration",
    disclosure: "Generated with AI assistance; facts verified by the candidate.",
  },
  hi: {
    summary: "सारांश",
    experience: "कार्य अनुभव",
    projects: "परियोजनाएँ",
    education: "शिक्षा",
    certifications: "प्रमाणपत्र",
    skills: "कौशल",
    declaration: "घोषणा",
    disclosure: "एआई सहायता से निर्मित; तथ्य उम्मीदवार द्वारा सत्यापित।",
  },
  de: {
    summary: "Profil",
    experience: "Berufserfahrung",
    projects: "Projekte",
    education: "Ausbildung",
    certifications: "Zertifikate",
    skills: "Kenntnisse",
    declaration: "Erklärung",
    disclosure: "Mit KI-Unterstützung erstellt; Fakten vom Kandidaten bestätigt.",
  },
  fr: {
    summary: "Résumé",
    experience: "Expérience professionnelle",
    projects: "Projets",
    education: "Formation",
    certifications: "Certifications",
    skills: "Compétences",
    declaration: "Déclaration",
    disclosure: "Généré avec assistance IA ; faits vérifiés par le candidat.",
  },
  "pt-BR": {
    summary: "Resumo",
    experience: "Experiência",
    projects: "Projetos",
    education: "Formação",
    certifications: "Certificações",
    skills: "Habilidades",
    declaration: "Declaração",
    disclosure: "Gerado com assistência de IA; fatos verificados pelo candidato.",
  },
  es: {
    summary: "Resumen",
    experience: "Experiencia",
    projects: "Proyectos",
    education: "Educación",
    certifications: "Certificaciones",
    skills: "Habilidades",
    declaration: "Declaración",
    disclosure: "Generado con asistencia de IA; hechos verificados por el candidato.",
  },
};

export interface MasterTranslations {
  [lang: string]: {
    summary?: string;
    label?: string;
  };
}

/**
 * Applies translations to authored summary/label only — never translates
 * company names, credential names, or proper nouns.
 */
export function applyDraftLanguage(
  draft: DraftResume,
  language: SupportedLanguage,
  translations?: MasterTranslations
): DraftResume {
  if (language === "en") return draft;
  const override = translations?.[language];
  return {
    ...draft,
    basics: {
      ...draft.basics,
      label: override?.label ?? draft.basics.label,
      summary: override?.summary ?? draft.basics.summary,
    },
    // Companies, credentials, and proper nouns remain verbatim
  };
}

export function translateCoverLetterWithProvenance(
  draft: CoverLetterDraft,
  language: SupportedLanguage
): {
  draft: CoverLetterDraft;
  provenanceLinks: Array<{
    paragraphId: string;
    translatedText: string;
    originalEvidenceQuoted: string;
  }>;
} {
  const salutationMap: Record<SupportedLanguage, string> = {
    en: draft.salutation,
    hi: `प्रिय ${draft.company} भर्ती टीम,`,
    de: `Sehr geehrtes ${draft.company}-Recruiting-Team,`,
    fr: `Bonjour l'équipe recrutement de ${draft.company},`,
    "pt-BR": `Olá equipe de recrutamento da ${draft.company},`,
    es: `Estimado equipo de selección de ${draft.company},`,
  };

  return {
    draft: {
      ...draft,
      salutation: salutationMap[language],
    },
    provenanceLinks: draft.paragraphs.map((p) => ({
      paragraphId: p.paragraphId,
      translatedText: p.text,
      originalEvidenceQuoted: p.evidence.map((e) => `${e.kind}:${e.locator}`).join(", "),
    })),
  };
}
