import { createHash } from "node:crypto";

export interface StructuredLogInput {
  request_id: string;
  user_id?: string | null;
  route: string;
  latency_ms: number;
  error_code?: string | null;
  level?: "info" | "warn" | "error";
}

export function hashUserIdForLog(userId: string): string {
  return createHash("sha256").update(userId).digest("hex").slice(0, 16);
}

/**
 * Builds a structured JSON log line containing only safe operational metadata.
 * Never accepts or emits prompt text, resume content, emails, or API keys.
 */
export function formatStructuredLog(input: StructuredLogInput): string {
  return JSON.stringify({
    timestamp: new Date().toISOString(),
    level: input.level ?? (input.error_code ? "error" : "info"),
    request_id: input.request_id,
    user_id: input.user_id ? hashUserIdForLog(input.user_id) : null,
    route: input.route,
    latency_ms: Math.max(0, Math.round(input.latency_ms)),
    error_code: input.error_code ?? null,
  });
}
