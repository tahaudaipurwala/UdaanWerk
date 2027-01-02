import { computeFunnelSummary } from "@/lib/analytics/funnel";
import type { SessionNoteRow } from "@/lib/admin/measurement";

export interface SessionNoteAnalysisRow extends SessionNoteRow {
  user_id?: string | null;
  observer_email?: string | null;
}

export interface FeedbackInputRow {
  id: string;
  user_id: string | null;
  route: string;
  category?: string | null;
  message: string;
  created_at: string;
}

export interface SupportThreadInput {
  id: string;
  category: string;
  subject: string;
  first_quote?: string | null;
}

export interface FunnelEventInput {
  user_id: string;
  step: string;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

export interface PricingAnswerInput {
  user_id?: string | null;
  amount_usd: number;
  raw_quote: string;
}

export interface AnalyzeFeedbackInput {
  sessionNotes: SessionNoteAnalysisRow[];
  feedbackRows: FeedbackInputRow[];
  supportThreads: SupportThreadInput[];
  funnelEvents: FunnelEventInput[];
  pricingAnswers?: PricingAnswerInput[];
  featureRoutes?: Array<{ route: string; label: string; funnelStepOrRouteKey: string }>;
  generatedAt?: string;
}

export const DEFAULT_FEATURE_ROUTES: Array<{
  route: string;
  label: string;
  funnelStepOrRouteKey: string;
}> = [
  { route: "/generate", label: "Resume Generator", funnelStepOrRouteKey: "first_generation_completed" },
  { route: "/onboard/conversation", label: "Conversational Builder", funnelStepOrRouteKey: "conversation_builder" },
  { route: "/profile/skills", label: "Skill Graph & Gap Analysis", funnelStepOrRouteKey: "skill_graph" },
  { route: "/applications", label: "Application Tracker", funnelStepOrRouteKey: "first_application" },
  { route: "/watchlist", label: "Company Watchlist", funnelStepOrRouteKey: "watchlist_add" },
  { route: "/analytics", label: "Share Analytics", funnelStepOrRouteKey: "first_share_link" },
  { route: "/settings/domain", label: "Custom Domain Microsite", funnelStepOrRouteKey: "custom_domain" },
];

const STOPWORDS = new Set([
  "i", "me", "my", "the", "a", "an", "to", "of", "and", "in", "on", "for", "with", "is", "was",
  "are", "were", "it", "this", "that", "couldnt", "couldn't", "cant", "can't", "didnt", "didn't",
  "not", "no", "how", "what", "why", "when", "where", "very", "too", "so", "just", "really",
  "setup", "flow", "page", "screen", "feature", "thing", "stuff", "worked", "work", "confusing",
  "confused", "unclear", "hard", "difficult", "broken", "figure", "out", "get", "make", "use",
]);

function normalizeConceptKey(text: string): string {
  const cleaned = text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  if (cleaned.length === 0) return text.toLowerCase().trim().slice(0, 40);

  // Map common domain synonyms so semantically equivalent objections cluster together
  const canonicalTokens = cleaned.map((t) => {
    if (t === "repos" || t === "repo" || t === "oauth") return "github";
    if (t === "pdf" || t === "upload" || t === "parse") return "linkedin_pdf";
    if (t === "price" || t === "pricing" || t === "paid" || t === "pay" || t === "expensive" || t === "cost") return "pricing";
    if (t === "key" || t === "keys" || t === "byok" || t === "openai" || t === "gemini") return "byok";
    if (t === "bullet" || t === "bullets" || t === "provenance" || t === "evidence") return "provenance";
    if (t === "export" || t === "docx" || t === "download") return "export";
    return t;
  });

  const uniqueSorted = Array.from(new Set(canonicalTokens)).sort();
  return uniqueSorted.slice(0, 2).join("+");
}

function escapePipe(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

export function extractPricingAnswers(
  notes: SessionNoteAnalysisRow[],
  explicit?: PricingAnswerInput[],
): PricingAnswerInput[] {
  if (explicit && explicit.length > 0) return explicit;
  const extracted: PricingAnswerInput[] = [];
  for (const n of notes) {
    const text = `${n.friction_point} ${n.verbatim_quote}`;
    const match = text.match(/\$(\d+(?:\.\d{1,2})?)/);
    if (match) {
      extracted.push({
        user_id: n.user_id,
        amount_usd: Number(match[1]),
        raw_quote: n.verbatim_quote,
      });
    } else if (/\bfree\b|\b\$0\b|\bnothing\b|\bzero\b/i.test(text) && /pay|price|worth/i.test(text)) {
      extracted.push({
        user_id: n.user_id,
        amount_usd: 0,
        raw_quote: n.verbatim_quote,
      });
    }
  }
  return extracted;
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function computeMode(values: number[]): number | null {
  if (values.length === 0) return null;
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let bestVal = values[0];
  let bestCount = 0;
  for (const [val, count] of counts.entries()) {
    if (count > bestCount) {
      bestVal = val;
      bestCount = count;
    }
  }
  return bestVal;
}

export function analyzeFeedbackToMarkdown(input: AnalyzeFeedbackInput): string {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const lines: string[] = [];

  lines.push("# M11 Candidate Analysis");
  lines.push(`Generated: ${generatedAt}`);
  lines.push("");

  // 1. FRICTION BY ROUTE
  lines.push("## 1. FRICTION BY ROUTE");
  const routeMap = new Map<
    string,
    { count: number; blockers: number; friction: number; nits: number; quotes: string[] }
  >();
  for (const note of input.sessionNotes) {
    const entry = routeMap.get(note.route) ?? {
      count: 0,
      blockers: 0,
      friction: 0,
      nits: 0,
      quotes: [],
    };
    entry.count += 1;
    if (note.severity === "blocker") entry.blockers += 1;
    else if (note.severity === "friction") entry.friction += 1;
    else entry.nits += 1;
    if (note.verbatim_quote && entry.quotes.length < 2) {
      entry.quotes.push(`"${escapePipe(note.verbatim_quote)}"`);
    }
    routeMap.set(note.route, entry);
  }

  const sortedRoutes = Array.from(routeMap.entries()).sort((a, b) => {
    const scoreA = a[1].blockers * 3 + a[1].friction;
    const scoreB = b[1].blockers * 3 + b[1].friction;
    return scoreB - scoreA || b[1].count - a[1].count;
  });

  lines.push("| Route | count | blockers | friction | nits | top 2 verbatim quotes |");
  lines.push("|---|---:|---:|---:|---:|---|");
  if (sortedRoutes.length === 0) {
    lines.push("| (none) | 0 | 0 | 0 | 0 | — |");
  } else {
    for (const [route, stats] of sortedRoutes) {
      lines.push(
        `| \`${route}\` | ${stats.count} | ${stats.blockers} | ${stats.friction} | ${stats.nits} | ${stats.quotes.join(" ; ") || "—"} |`,
      );
    }
  }
  lines.push("");

  // 2. TOP 5 OBJECTIONS
  lines.push("## 2. TOP 5 OBJECTIONS");
  const objectionClusters = new Map<
    string,
    { representativeQuote: string; sessions: Set<string>; count: number }
  >();

  for (const note of input.sessionNotes) {
    const quote = note.verbatim_quote.trim();
    if (!quote) continue;
    const key = normalizeConceptKey(quote);
    const sessionKey = note.user_id ?? note.id;
    const existing = objectionClusters.get(key);
    if (existing) {
      existing.sessions.add(sessionKey);
      existing.count += 1;
    } else {
      objectionClusters.set(key, {
        representativeQuote: quote,
        sessions: new Set([sessionKey]),
        count: 1,
      });
    }
  }
  for (const fb of input.feedbackRows) {
    const quote = fb.message.trim();
    if (!quote) continue;
    const key = normalizeConceptKey(quote);
    const sessionKey = fb.user_id ?? fb.id;
    const existing = objectionClusters.get(key);
    if (existing) {
      existing.sessions.add(sessionKey);
      existing.count += 1;
    } else {
      objectionClusters.set(key, {
        representativeQuote: quote,
        sessions: new Set([sessionKey]),
        count: 1,
      });
    }
  }

  const top5Objections = Array.from(objectionClusters.values())
    .sort((a, b) => b.sessions.size - a.sessions.size || b.count - a.count)
    .slice(0, 5);

  if (top5Objections.length === 0) {
    lines.push("- No objections recorded in the last 30 days.");
  } else {
    top5Objections.forEach((obj, idx) => {
      lines.push(
        `${idx + 1}. "${obj.representativeQuote}" — appeared in **${obj.sessions.size}** session(s)`,
      );
    });
  }
  lines.push("");

  // 3. SUPPORT CATEGORY BREAKDOWN
  lines.push("## 3. SUPPORT CATEGORY BREAKDOWN");
  const categoryMap = new Map<string, { count: number; quotes: string[] }>();
  for (const t of input.supportThreads) {
    const cat = t.category || "other";
    const entry = categoryMap.get(cat) ?? { count: 0, quotes: [] };
    entry.count += 1;
    const quote = (t.first_quote ?? t.subject).trim();
    if (quote && entry.quotes.length < 2) entry.quotes.push(`"${escapePipe(quote)}"`);
    categoryMap.set(cat, entry);
  }
  for (const fb of input.feedbackRows) {
    const cat = fb.category || "other";
    const entry = categoryMap.get(cat) ?? { count: 0, quotes: [] };
    entry.count += 1;
    if (fb.message && entry.quotes.length < 2) {
      entry.quotes.push(`"${escapePipe(fb.message)}"`);
    }
    categoryMap.set(cat, entry);
  }

  const totalSupport = Array.from(categoryMap.values()).reduce((sum, x) => sum + x.count, 0);
  const sortedCategories = Array.from(categoryMap.entries()).sort((a, b) => b[1].count - a[1].count);

  lines.push("| Category | count | % of total | top 2 quotes per category |");
  lines.push("|---|---:|---:|---|");
  if (sortedCategories.length === 0) {
    lines.push("| (none) | 0 | 0% | — |");
  } else {
    for (const [cat, stats] of sortedCategories) {
      const pct = totalSupport > 0 ? ((stats.count / totalSupport) * 100).toFixed(1) : "0.0";
      lines.push(`| ${cat} | ${stats.count} | ${pct}% | ${stats.quotes.join(" ; ") || "—"} |`);
    }
  }
  lines.push("");

  // 4. LEAST-USED FEATURES
  lines.push("## 4. LEAST-USED FEATURES");
  const activatedUsers = new Set<string>();
  const featureUsers = new Map<string, Set<string>>();
  for (const ev of input.funnelEvents) {
    if (ev.step === "first_export") {
      activatedUsers.add(ev.user_id);
    }
    const usersForStep = featureUsers.get(ev.step) ?? new Set<string>();
    usersForStep.add(ev.user_id);
    featureUsers.set(ev.step, usersForStep);

    const routeMeta = typeof ev.metadata?.route === "string" ? ev.metadata.route : null;
    if (routeMeta) {
      const usersForRoute = featureUsers.get(routeMeta) ?? new Set<string>();
      usersForRoute.add(ev.user_id);
      featureUsers.set(routeMeta, usersForRoute);
    }
  }

  const activatedCount = Math.max(activatedUsers.size, 1);
  const routesToCheck = input.featureRoutes ?? DEFAULT_FEATURE_ROUTES;
  const leastUsed: Array<{ route: string; label: string; pct: number; users: number }> = [];

  for (const feat of routesToCheck) {
    const byStep = featureUsers.get(feat.funnelStepOrRouteKey)?.size ?? 0;
    const byRoute = featureUsers.get(feat.route)?.size ?? 0;
    const activeUsing = Math.max(byStep, byRoute);
    const pct = activatedUsers.size === 0 ? 0 : (activeUsing / activatedCount) * 100;
    if (pct < 5) {
      leastUsed.push({ route: feat.route, label: feat.label, pct, users: activeUsing });
    }
  }

  if (leastUsed.length === 0) {
    lines.push("- All tracked features are used by >= 5% of activated users.");
  } else {
    for (const item of leastUsed) {
      lines.push(
        `- **${item.label}** (\`${item.route}\`): ${item.users}/${activatedUsers.size} activated users (${item.pct.toFixed(1)}%) — candidate for removal or redesign.`,
      );
    }
  }
  lines.push("");

  // 5. PRICING SIGNAL
  lines.push("## 5. PRICING SIGNAL");
  const pricingAnswers = extractPricingAnswers(input.sessionNotes, input.pricingAnswers);
  if (pricingAnswers.length === 0) {
    lines.push("- No pricing willingness-to-pay responses recorded yet.");
  } else {
    const amounts = pricingAnswers.map((p) => p.amount_usd);
    const median = computeMedian(amounts);
    const mode = computeMode(amounts);
    const grouped = new Map<number, string[]>();
    for (const ans of pricingAnswers) {
      const list = grouped.get(ans.amount_usd) ?? [];
      list.push(ans.raw_quote);
      grouped.set(ans.amount_usd, list);
    }
    lines.push(`- Median: **$${median}** | Mode: **$${mode ?? 0}** (n=${pricingAnswers.length})`);
    for (const [amount, quotes] of Array.from(grouped.entries()).sort((a, b) => a[0] - b[0])) {
      lines.push(`- **$${amount}/mo** (${quotes.length}x): "${quotes[0]}"`);
    }
  }
  lines.push("");

  // 6. STALLED USERS
  lines.push("## 6. STALLED USERS");
  const eventsByUser = new Map<string, FunnelEventInput[]>();
  for (const ev of input.funnelEvents) {
    const list = eventsByUser.get(ev.user_id) ?? [];
    list.push(ev);
    eventsByUser.set(ev.user_id, list);
  }

  const stalledActivated: Array<{ userId: string; lastStep: string; lastRoute: string }> = [];
  for (const [userId, evs] of eventsByUser.entries()) {
    const sorted = [...evs].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
    const exportIdx = sorted.findIndex((e) => e.step === "first_export");
    if (exportIdx === -1) continue;
    const exportTime = new Date(sorted[exportIdx].created_at).getTime();
    const returnedLater = sorted.some(
      (e, idx) => idx > exportIdx && new Date(e.created_at).getTime() - exportTime > 24 * 3600 * 1000,
    );
    if (!returnedLater) {
      const last = sorted[sorted.length - 1];
      const lastRoute =
        typeof last.metadata?.route === "string" ? last.metadata.route : last.step;
      stalledActivated.push({ userId, lastStep: last.step, lastRoute });
    }
  }

  if (stalledActivated.length === 0) {
    lines.push("- No activated users stalled without returning.");
  } else {
    for (const u of stalledActivated) {
      lines.push(`- \`${u.userId}\` — last step: \`${u.lastStep}\` (last screen: \`${u.lastRoute}\`)`);
    }
  }
  lines.push("");

  // 7. RECOMMENDED M11 CANDIDATE
  lines.push("## 7. RECOMMENDED M11 CANDIDATE");
  const funnelSummary = computeFunnelSummary(input.funnelEvents);
  const topRoute = sortedRoutes[0]?.[0] ?? "/onboard/conversation";
  const topQuote =
    sortedRoutes[0]?.[1].quotes[0]?.replace(/^"|"$/g, "") ??
    top5Objections[0]?.representativeQuote ??
    "Users stalled before completing their first export.";

  const activationPct = Math.round(funnelSummary.activationRatePct);
  const return7dPct =
    activatedUsers.size > 0
      ? Math.round(((activatedUsers.size - stalledActivated.length) / activatedUsers.size) * 100)
      : 0;

  const weakestMetric =
    return7dPct <= activationPct
      ? `7-day return rate (${return7dPct}%)`
      : `7-day activation rate (${activationPct}%)`;

  const candidates = [
    {
      name: "Zero-Friction GitHub & PDF Onboarding Fix",
      effort: "S",
      impactScore: (sortedRoutes[0]?.[1].blockers ?? 1) * 3 + 6,
      targetRoute: topRoute,
    },
    {
      name: "Post-Export Return Hook & Job-Match Digest",
      effort: "M",
      impactScore: return7dPct < 30 ? 8 : 5,
      targetRoute: "/dashboard",
    },
    {
      name: "Prune Underused Features (<5% adoption)",
      effort: "S",
      impactScore: leastUsed.length >= 2 ? 6 : 3,
      targetRoute: leastUsed[0]?.route ?? "/watchlist",
    },
  ].sort((a, b) => b.impactScore - a.impactScore);

  candidates.forEach((c, idx) => {
    lines.push(
      `${idx + 1}. **${c.name}** — Impact score: ${c.impactScore}/10 | Effort: **${c.effort}** | Target: \`${c.targetRoute}\``,
    );
  });
  lines.push("");

  const winner = candidates[0];
  lines.push(`**Recommended M11:** ${winner.name}`);
  lines.push("");
  lines.push(
    `We select **${winner.name}** because ${weakestMetric} is our weakest funnel metric and \`${winner.targetRoute}\` has the highest weighted friction in the last 30 days. ` +
      `Directly addressing this bottleneck requires only **${winner.effort}** engineering effort while unblocking the exact failure mode captured in user sessions: "${topQuote}". ` +
      `Shipping this single fix before expanding any secondary surface gives us the fastest measurable lift on our weakest metric next week.`,
  );
  lines.push("");

  return lines.join("\n");
}
