import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { LlmCacheEntry, LlmCacheStore } from "@/lib/ai/router";
import type { Json } from "@/lib/supabase/database.types";

export function createSupabaseLlmCache(): LlmCacheStore {
  const admin = createAdminClient();
  return {
    async get(key: string) {
      const { data } = await admin
        .from("llm_cache")
        .select("*")
        .eq("key", key)
        .maybeSingle();
      if (!data) return null;
      return {
        key: data.key,
        provider: data.provider,
        model: data.model,
        prompt_hash: data.prompt_hash,
        response: data.response,
        tokens_in: data.tokens_in,
        tokens_out: data.tokens_out,
        hit_count: data.hit_count,
        created_at: data.created_at,
      } satisfies LlmCacheEntry;
    },
    async set(entry: LlmCacheEntry) {
      await admin.from("llm_cache").upsert({
        key: entry.key,
        provider: entry.provider,
        model: entry.model,
        prompt_hash: entry.prompt_hash,
        response: entry.response as Json,
        tokens_in: entry.tokens_in,
        tokens_out: entry.tokens_out,
        hit_count: entry.hit_count,
        created_at: entry.created_at,
      });
    },
    async incrementHit(key: string) {
      const { data } = await admin
        .from("llm_cache")
        .select("hit_count")
        .eq("key", key)
        .maybeSingle();
      if (data) {
        await admin
          .from("llm_cache")
          .update({ hit_count: (data.hit_count ?? 0) + 1 })
          .eq("key", key);
      }
    },
  };
}

export async function getUserMonthlyTokenUsage(userId: string): Promise<number> {
  const admin = createAdminClient();
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const { data } = await admin
    .from("generations")
    .select("token_usage")
    .eq("user_id", userId)
    .gte("created_at", monthStart.toISOString());

  let total = 0;
  for (const row of data ?? []) {
    const usage = row.token_usage as {
      inputTokens?: number;
      outputTokens?: number;
    } | null;
    if (usage) {
      total += (usage.inputTokens ?? 0) + (usage.outputTokens ?? 0);
    }
  }
  return total;
}
