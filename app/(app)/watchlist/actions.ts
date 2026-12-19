"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  isBlockedCareersHost,
  WATCHLIST_LIMITS,
} from "@/lib/platform/watchlist";

const AddCompanySchema = z.object({
  companyName: z.string().trim().min(1).max(120),
  careersUrl: z.string().trim().url(),
});

export async function addWatchlistCompany(input: {
  companyName: string;
  careersUrl: string;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const parsed = AddCompanySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Please provide a valid company name and URL." };
  }

  if (isBlockedCareersHost(parsed.data.careersUrl)) {
    return {
      success: false,
      error: "LinkedIn and Indeed URLs are not supported. Use the company's public careers page.",
    };
  }

  const { count } = await supabase
    .from("watchlist")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  if ((count ?? 0) >= WATCHLIST_LIMITS.free) {
    return {
      success: false,
      error: `Free tier watchlist limit (${WATCHLIST_LIMITS.free} companies) reached.`,
    };
  }

  const { error } = await supabase.from("watchlist").insert({
    user_id: user.id,
    company_name: parsed.data.companyName,
    careers_url: parsed.data.careersUrl,
  });

  if (error) return { success: false, error: error.message };
  revalidatePath("/watchlist");
  return { success: true };
}
