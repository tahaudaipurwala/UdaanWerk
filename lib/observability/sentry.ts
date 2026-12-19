const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}/g;
const KEY_RE = /\b(?:sk-[A-Za-z0-9_-]{10,}|AIza[0-9A-Za-z_-]{20,}|whsec_[A-Za-z0-9]{10,}|uw_[A-Za-z0-9]{10,})\b/g;

const REDACTED_KEYS = new Set([
  "prompt",
  "resume",
  "resumeText",
  "jdText",
  "draft",
  "raw_text",
  "plaintextKey",
  "api_key",
  "encrypted_key",
  "email",
  "phone",
]);

function scrubString(input: string): string {
  return input
    .replace(EMAIL_RE, "[REDACTED_EMAIL]")
    .replace(PHONE_RE, "[REDACTED_PHONE]")
    .replace(KEY_RE, "[REDACTED_KEY]");
}

function scrubValue(val: unknown): unknown {
  if (typeof val === "string") return scrubString(val);
  if (Array.isArray(val)) return val.map(scrubValue);
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = REDACTED_KEYS.has(k) ? "[REDACTED]" : scrubValue(v);
    }
    return out;
  }
  return val;
}

export interface SentryLikeEvent {
  message?: string;
  user?: { id?: string; email?: string; [k: string]: unknown };
  extra?: Record<string, unknown>;
  contexts?: Record<string, unknown>;
  request?: { data?: unknown; headers?: Record<string, unknown> };
  [k: string]: unknown;
}

/**
 * Sentry beforeSend PII scrubber: strips emails, phone numbers, resume text,
 * prompts, and API key material before any event leaves the app.
 */
export function scrubSentryEvent<T extends SentryLikeEvent>(event: T): T {
  const scrubbed = scrubValue(event) as T;
  if (scrubbed.user) {
    delete scrubbed.user.email;
  }
  return scrubbed;
}
