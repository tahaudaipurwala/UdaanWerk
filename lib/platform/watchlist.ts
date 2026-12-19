export const WATCHLIST_LIMITS = {
  free: 10,
  byok: 50,
} as const;

export const BLOCKED_SCRAPE_HOSTS = ["linkedin.com", "indeed.com"];

export function isBlockedCareersHost(urlStr: string): boolean {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return BLOCKED_SCRAPE_HOSTS.some(
      (blocked) => host === blocked || host.endsWith(`.${blocked}`)
    );
  } catch {
    return true;
  }
}

export function isAllowedByRobotsTxt(
  robotsTxt: string,
  targetPath: string,
  userAgent = "*"
): boolean {
  const lines = robotsTxt.split(/\r?\n/).map((l) => l.trim());
  let active = false;
  const disallows: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith("#")) continue;
    const lower = line.toLowerCase();
    if (lower.startsWith("user-agent:")) {
      const ua = line.slice(11).trim().toLowerCase();
      active = ua === "*" || ua === userAgent.toLowerCase();
    } else if (active && lower.startsWith("disallow:")) {
      const rule = line.slice(9).trim();
      if (rule) disallows.push(rule);
    }
  }

  return !disallows.some((prefix) => targetPath.startsWith(prefix));
}

export interface WatchlistEventDraft {
  kind: "funding" | "hiring_post" | "leadership_change" | "layoffs" | "other";
  source_url: string;
  summary: string;
  occurred_on: string;
}

export function extractCompanyEventsFromHtml(
  html: string,
  careersUrl: string,
  companyName: string
): WatchlistEventDraft[] {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return [];

  const today = new Date().toISOString().slice(0, 10);
  const events: WatchlistEventDraft[] = [];

  if (/\b(hiring|open roles|engineering|careers|join our team)\b/i.test(text)) {
    events.push({
      kind: "hiring_post",
      source_url: careersUrl,
      summary: `${companyName} has active hiring signals on its public careers page.`,
      occurred_on: today,
    });
  }
  if (/\b(series [a-e]|raised \$|funding round)\b/i.test(text)) {
    events.push({
      kind: "funding",
      source_url: careersUrl,
      summary: `${companyName} public page mentions a funding milestone.`,
      occurred_on: today,
    });
  }

  return events.slice(0, 3);
}

export function formatPlainTextDigest(
  items: Array<{
    companyName: string;
    careersUrl: string;
    events: Array<{ summary: string }>;
  }>
): string {
  const lines = ["UdaanWerk Weekly Company Watchlist Digest", ""];
  for (const item of items) {
    lines.push(`${item.companyName} (${item.careersUrl})`);
    for (const ev of item.events.slice(0, 3)) {
      lines.push(`  - ${ev.summary}`);
    }
    lines.push("");
  }
  return lines.join("\n").trim();
}
