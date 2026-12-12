import titlesKb from "@/lib/knowledge/titles.v1.json";

const ALIASES: Record<string, string> = titlesKb.aliases;
const CANONICAL_BY_LOWER = new Map<string, string>(
  Object.values(ALIASES).map((v) => [v.toLowerCase(), v])
);

/**
 * Normalizes job titles across US, UK, EU, and India variants to canonical forms.
 * Idempotent: normalizeTitle(normalizeTitle(x)) === normalizeTitle(x).
 */
export function normalizeTitle(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[()]/g, "");
  if (!cleaned) return "Software Engineer";

  const key = cleaned.toLowerCase();
  if (ALIASES[key]) {
    return ALIASES[key]!;
  }
  if (CANONICAL_BY_LOWER.has(key)) {
    return CANONICAL_BY_LOWER.get(key)!;
  }

  // Handle common prefix/suffix patterns idempotently
  const normalizedKey = key
    .replace(/^sr\.?\s+/, "senior ")
    .replace(/^jr\.?\s+/, "junior ");
  if (ALIASES[normalizedKey]) {
    return ALIASES[normalizedKey]!;
  }
  if (CANONICAL_BY_LOWER.has(normalizedKey)) {
    return CANONICAL_BY_LOWER.get(normalizedKey)!;
  }

  // Title-case fallback preserving Roman numerals II/III and minor words
  return cleaned
    .split(" ")
    .map((word, idx) => {
      if (/^(i|ii|iii|iv|ml|ai|qa|sre|ui|ux)$/i.test(word)) {
        return word.toUpperCase();
      }
      if (idx > 0 && /^(of|and|for|in|at)$/i.test(word)) {
        return word.toLowerCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}
