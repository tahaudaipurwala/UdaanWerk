import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { findExpiredGenerationIds } from "@/lib/retention/cleanup";

export async function GET(request: Request) {
  const dryRun = new URL(request.url).searchParams.get("dry_run") === "1";
  const admin = createAdminClient();

  const { data: rows } = await admin
    .from("generations")
    .select("id, starred, created_at")
    .limit(1000);

  const expiredIds = findExpiredGenerationIds(rows ?? []);
  if (!dryRun && expiredIds.length > 0) {
    await admin.from("generations").delete().in("id", expiredIds);
  }

  return NextResponse.json({
    dryRun,
    expiredCount: expiredIds.length,
  });
}
