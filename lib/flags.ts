import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

interface CachedFlag {
  enabled: boolean;
  rollout_pct: number;
  user_allowlist: string[];
}

const CACHE_TTL_MS = 60_000;
let cachedFlags: Map<string, CachedFlag> = new Map();
let cacheExpiresAt = 0;

async function refreshFlagsIfNeeded(): Promise<void> {
  if (Date.now() < cacheExpiresAt) return;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("feature_flags")
      .select("key, enabled, rollout_pct, user_allowlist");
    const next = new Map<string, CachedFlag>();
    for (const row of data ?? []) {
      next.set(row.key, {
        enabled: row.enabled,
        rollout_pct: row.rollout_pct,
        user_allowlist: row.user_allowlist ?? [],
      });
    }
    cachedFlags = next;
    cacheExpiresAt = Date.now() + CACHE_TTL_MS;
  } catch {
    // Keep existing cache on transient DB error
  }
}

export async function isFeatureEnabled(
  key: string,
  userId?: string
): Promise<boolean> {
  await refreshFlagsIfNeeded();
  const flag = cachedFlags.get(key);
  if (!flag || !flag.enabled) return false;
  if (userId && flag.user_allowlist.includes(userId)) return true;
  if (flag.rollout_pct >= 100) return true;
  if (!userId || flag.rollout_pct <= 0) return false;
  const bucket = hashToBucket(userId, key);
  return bucket < flag.rollout_pct;
}

export function hashToBucket(userId: string, key: string): number {
  const digest = createHash("sha256").update(`${key}:${userId}`).digest();
  return digest[0]! % 100;
}

export function assignExperimentBucket(
  userId: string,
  experimentKey: string
): "A" | "B" {
  return hashToBucket(userId, experimentKey) < 50 ? "A" : "B";
}
