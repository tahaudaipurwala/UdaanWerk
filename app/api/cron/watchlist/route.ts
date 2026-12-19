import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  extractCompanyEventsFromHtml,
  formatPlainTextDigest,
  isAllowedByRobotsTxt,
  isBlockedCareersHost,
} from "@/lib/platform/watchlist";

const robotsCache = new Map<string, string>();

export async function GET(request: Request) {
  const dryRun = new URL(request.url).searchParams.get("dry_run") === "1";
  const admin = createAdminClient();

  const { data: items } = await admin
    .from("watchlist")
    .select("id, company_name, careers_url")
    .limit(100);

  const digestItems: Array<{
    companyName: string;
    careersUrl: string;
    events: Array<{ summary: string }>;
  }> = [];

  for (const item of items ?? []) {
    if (isBlockedCareersHost(item.careers_url)) continue;

    const url = new URL(item.careers_url);
    const origin = url.origin;
    let robotsTxt = robotsCache.get(origin);
    if (robotsTxt === undefined) {
      try {
        const res = await fetch(`${origin}/robots.txt`, {
          signal: AbortSignal.timeout(4000),
        });
        robotsTxt = res.ok ? await res.text() : "";
      } catch {
        robotsTxt = "";
      }
      robotsCache.set(origin, robotsTxt);
    }

    if (!isAllowedByRobotsTxt(robotsTxt, url.pathname)) continue;

    let html = "";
    try {
      const pageRes = await fetch(item.careers_url, {
        signal: AbortSignal.timeout(5000),
      });
      if (pageRes.ok) html = await pageRes.text();
    } catch {
      continue;
    }

    const events = extractCompanyEventsFromHtml(
      html,
      item.careers_url,
      item.company_name
    );

    if (!dryRun && events.length > 0) {
      await admin.from("watchlist_events").insert(
        events.map((ev) => ({
          watchlist_id: item.id,
          ...ev,
        }))
      );
      await admin
        .from("watchlist")
        .update({ last_checked_at: new Date().toISOString() })
        .eq("id", item.id);
    }

    if (events.length > 0) {
      digestItems.push({
        companyName: item.company_name,
        careersUrl: item.careers_url,
        events,
      });
    }
  }

  return NextResponse.json({
    dryRun,
    checkedCount: (items ?? []).length,
    digest: formatPlainTextDigest(digestItems),
  });
}
