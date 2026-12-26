const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export interface GenerationRetentionRow {
  id: string;
  starred: boolean;
  created_at: string;
}

/**
 * Returns IDs of unstarred generations older than 90 days.
 * Starred generations are never auto-deleted.
 */
export function findExpiredGenerationIds(
  generations: GenerationRetentionRow[],
  now = new Date()
): string[] {
  const cutoff = now.getTime() - NINETY_DAYS_MS;
  return generations
    .filter((g) => !g.starred && new Date(g.created_at).getTime() < cutoff)
    .map((g) => g.id);
}
