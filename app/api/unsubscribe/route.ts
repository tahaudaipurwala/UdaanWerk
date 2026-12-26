import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * One-click unsubscribe taking immediate effect within one cycle.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Missing unsubscribe token" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .update({ email_unsubscribed: true })
    .eq("unsubscribe_token", token)
    .select("id")
    .maybeSingle();

  if (!data) {
    return NextResponse.json({ error: "Invalid unsubscribe token" }, { status: 404 });
  }

  return new Response(
    "You have been unsubscribed from UdaanWerk weekly and re-engagement emails immediately.",
    { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } }
  );
}
