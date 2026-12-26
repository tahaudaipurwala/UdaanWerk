import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildWeeklyValueEmail } from "@/lib/retention/weekly-email";
import {
  selectNextReengagementEmail,
  type ReengagementStage,
} from "@/lib/retention/reengagement";

export async function GET(request: Request) {
  const dryRun = new URL(request.url).searchParams.get("dry_run") === "1";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://udaanwerk.com";
  const admin = createAdminClient();

  const { data: profiles } = await admin
    .from("profiles")
    .select("id, display_name, email_unsubscribed, unsubscribe_token, last_visited_at")
    .eq("email_unsubscribed", false)
    .limit(200);

  const weeklySent: Array<{ userId: string; subject: string }> = [];
  const reengagementSent: Array<{ userId: string; stage: ReengagementStage }> = [];

  for (const p of profiles ?? []) {
    const [gensRes, achsRes, reengRes] = await Promise.all([
      admin
        .from("generations")
        .select("score, starred, created_at, jobs(title)")
        .eq("user_id", p.id)
        .eq("status", "complete")
        .order("created_at", { ascending: false })
        .limit(5),
      admin
        .from("achievements")
        .select("id", { count: "exact", head: true })
        .eq("user_id", p.id),
      admin
        .from("reengagement_log")
        .select("stage")
        .eq("user_id", p.id),
    ]);

    const gens = gensRes.data ?? [];
    const unsubUrl = `${appUrl}/api/unsubscribe?token=${p.unsubscribe_token ?? p.id}`;
    const starredGen = gens.find((g) => g.starred);
    const starredTitle =
      (starredGen?.jobs as { title?: string } | null)?.title ?? null;

    const weekly = buildWeeklyValueEmail({
      displayName: p.display_name ?? "there",
      emailUnsubscribed: p.email_unsubscribed,
      hasGeneration: gens.length > 0,
      latestScore: gens[0]?.score ?? null,
      previousScore: gens[1]?.score ?? null,
      roleFamily: "backend_engineering",
      achievementCount: achsRes.count ?? 0,
      starredResumeTitle: starredTitle,
      appUrl,
      unsubscribeUrl: unsubUrl,
    });

    if (weekly) {
      weeklySent.push({ userId: p.id, subject: weekly.subject });
    }

    const lastActivity = gens[0]?.created_at ?? p.last_visited_at;
    const nextReeng = selectNextReengagementEmail({
      emailUnsubscribed: p.email_unsubscribed,
      lastActivityAt: lastActivity,
      lastVisitedAt: p.last_visited_at,
      sentStages: (reengRes.data ?? []).map((r) => r.stage),
      targetRoleTitle: "Software Engineer",
      newKeywords: ["OpenTelemetry", "Postgres", "Go"],
      appUrl,
      unsubscribeUrl: unsubUrl,
    });

    if (nextReeng) {
      reengagementSent.push({ userId: p.id, stage: nextReeng.stage });
      if (!dryRun) {
        await admin.from("reengagement_log").insert({
          user_id: p.id,
          stage: nextReeng.stage,
        });
      }
    }
  }

  return NextResponse.json({
    dryRun,
    weeklyCount: weeklySent.length,
    reengagementCount: reengagementSent.length,
  });
}
