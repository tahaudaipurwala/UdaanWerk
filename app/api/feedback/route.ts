import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const FeedbackSchema = z.object({
  route: z.string().min(1).max(200),
  lastAction: z.string().max(200).optional(),
  message: z.string().trim().min(3).max(2000),
});

export async function POST(request: Request) {
  const parsed = FeedbackSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feedback payload" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("feedback").insert({
    user_id: user?.id ?? null,
    route: parsed.data.route,
    last_action: parsed.data.lastAction ?? null,
    message: parsed.data.message,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
