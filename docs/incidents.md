# Incident Response Runbooks

## 1. LLM Provider Outage
- **Trigger:** 5xx rate from Gemini/OpenAI/Anthropic exceeds 1% over 15 minutes (`shouldDisableSecondRetry()` flips `true`).
- **Named On-Call Action:**
  1. Confirm `error-budget.ts` has disabled RetryController's second retry.
  2. Switch `ai_fallback_enabled` flag to `false` in `/admin/flags` and fall back to deterministic `buildDeterministicDraft()` so users still receive 100% provenance-backed drafts.
  3. Update `status.udaanwerk.com` JSON feed to `degraded_performance`.

## 2. Supabase Outage
- **Trigger:** `/api/health` or Supabase DB health checks fail > 2 times in 5 minutes.
- **Named On-Call Action:**
  1. Enable maintenance banner on static marketing site (`/` stays online on CDN).
  2. Serve public `/r/[slug]` snapshots from 24h Cloudflare edge cache.
  3. Pause `/api/cron/watchlist` and `/api/generate` mutations until Postgres primary recovers.

## 3. Stripe Webhook Failure
- **Trigger:** `/api/stripe/webhook` returns 4xx/5xx or Sentry reports signature mismatch spike.
- **Named On-Call Action:**
  1. Verify `STRIPE_WEBHOOK_SECRET` in runtime env matches Stripe Dashboard endpoint secret.
  2. Replay failed events from Stripe Dashboard -> Webhooks -> Failed deliveries.
  3. Confirm grace-period banner (`GRACE_PERIOD_DAYS = 7`) prevents premature downgrades during replay.
