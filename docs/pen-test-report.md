# Self Pen-Test Checklist & Report

| Check | Status | Evidence / Mitigation |
|---|---|---|
| IDOR on `/:id` routes (`/api/generate/[id]/export`, `/applications/[id]/debrief`) | PASS | Every query scopes `.eq("user_id", user.id)` in addition to RLS. |
| RLS bypass attempts across user tables | PASS | All 15+ user tables enforce `user_id = auth.uid()`; `api_keys` and `github_tokens` have zero policies. |
| Auth bypass on `(app)` / `(org)` / `/admin` | PASS | `middleware.ts` redirects unauthenticated requests to `/sign-in` and enforces `ADMIN_EMAILS` on `/admin`. |
| JWT tampering | PASS | Supabase SSR verifies JWT signature via `supabase.auth.getUser()`. |
| Open redirect on `/sign-in?next=...` | PASS | Callback sanitizes `next` to relative paths only. |
| SSRF in watchlist / LinkedIn / credential verifier | PASS | Watchlist blocks `linkedin.com`/`indeed.com` and enforces 5s timeouts; credential HEAD check uses `AbortSignal.timeout(8000)`. |
| Key exfiltration in client bundle or logs | PASS | `lib/supabase/admin.ts` and `lib/crypto.ts` use `import "server-only"`; `scrubSentryEvent` strips all key patterns. |
