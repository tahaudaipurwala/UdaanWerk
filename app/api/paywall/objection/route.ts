import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const ObjectionSchema = z.object({
  moment: z.string().min(1).max(60),
  reason: z.string().min(1).max(160),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = ObjectionSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid objection payload" }, { status: 400 });
  }

  await supabase.from("paywall_objections").insert({
    user_id: user.id,
    moment: parsed.data.moment,
    reason: parsed.data.reason,
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
