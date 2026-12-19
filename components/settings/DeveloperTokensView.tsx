"use client";

import { useState, useTransition } from "react";
import { KeyRound, Webhook } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";
import {
  createApiToken,
  revokeApiToken,
  saveWebhookEndpoint,
} from "@/app/(app)/settings/developer/actions";

interface TokenRow {
  id: string;
  name: string;
  token_prefix: string;
  revoked_at: string | null;
}

interface WebhookRow {
  id: string;
  url: string;
  active: boolean;
}

export function DeveloperTokensView({
  tokens,
  webhooks,
}: {
  tokens: TokenRow[];
  webhooks: WebhookRow[];
}) {
  const copy = MILESTONE9_COPY.developer;
  const [tokenName, setTokenName] = useState("");
  const [newToken, setNewToken] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleCreateToken = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createApiToken(tokenName);
      if (res.success && res.rawToken) {
        setNewToken(res.rawToken);
        setTokenName("");
      }
    });
  };

  const handleSaveWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveWebhookEndpoint(webhookUrl);
      if (res.success && res.secret) {
        setNewSecret(res.secret);
        setWebhookUrl("");
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
        <form onSubmit={handleCreateToken} className="flex flex-wrap gap-3">
          <input
            type="text"
            required
            value={tokenName}
            onChange={(e) => setTokenName(e.target.value)}
            placeholder={copy.tokenNamePlaceholder}
            className="h-10 flex-1 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink"
          />
          <Button type="submit" variant="primary" size="sm" disabled={isPending}>
            <KeyRound aria-hidden="true" className="h-4 w-4" />
            {copy.createTokenButton}
          </Button>
        </form>

        {newToken && (
          <div className="rounded-[12px] border border-emerald-200 bg-emerald-50 p-3 text-xs font-mono text-emerald-900">
            Save this token now (shown once): <strong>{newToken}</strong>
          </div>
        )}

        <ul className="space-y-2">
          {tokens.map((t) => (
            <li key={t.id} className="flex items-center justify-between rounded-[12px] border border-border px-4 py-2.5 text-sm">
              <span>
                <strong>{t.name}</strong> · <code className="text-xs text-muted">{t.token_prefix}…</code>
              </span>
              {t.revoked_at ? (
                <span className="text-xs text-muted">Revoked</span>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={() => startTransition(() => revokeApiToken(t.id))}
                >
                  {copy.revokeButton}
                </Button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
        <form onSubmit={handleSaveWebhook} className="flex flex-wrap gap-3">
          <input
            type="url"
            required
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder={copy.webhookUrlPlaceholder}
            className="h-10 flex-1 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink"
          />
          <Button type="submit" variant="outline" size="sm" disabled={isPending}>
            <Webhook aria-hidden="true" className="h-4 w-4" />
            {copy.saveWebhookButton}
          </Button>
        </form>

        {newSecret && (
          <div className="rounded-[12px] border border-emerald-200 bg-emerald-50 p-3 text-xs font-mono text-emerald-900">
            HMAC Secret: <strong>{newSecret}</strong>
          </div>
        )}

        <ul className="space-y-2 text-xs text-muted">
          {webhooks.map((w) => (
            <li key={w.id}>{w.url}</li>
          ))}
        </ul>

        <a href="/api/v1/openapi.json" className="inline-flex text-xs font-semibold text-brand hover:underline">
          {copy.openApiLabel} →
        </a>
      </div>
    </div>
  );
}
