"use server";

import { appendFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@/lib/supabase/server";

function isAdmin(email: string | undefined): boolean {
  if (!email) return false;
  const allow = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allow.length === 0 || allow.includes(email.toLowerCase());
}

export async function addNoteToBacklogAction(input: {
  route: string;
  severity: string;
  frictionPoint: string;
  verbatimQuote: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdmin(user.email)) {
    return { ok: false, error: "Forbidden" };
  }

  try {
    const backlogPath = path.join(process.cwd(), "docs", "backlog.md");
    const line = `\n- [${input.severity.toUpperCase()}] \`${input.route}\` — ${input.frictionPoint} ("${input.verbatimQuote}") [${new Date().toISOString().slice(0, 10)}]`;
    await appendFile(backlogPath, line, "utf8");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to append to backlog",
    };
  }
}
