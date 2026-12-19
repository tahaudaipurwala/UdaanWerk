import { createHash, createHmac, timingSafeEqual } from "node:crypto";
export { checkRateLimit } from "@/lib/rate-limit";

export function hashApiToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function signWebhookPayload(
  payloadJson: string,
  secret: string,
  timestamp = Math.floor(Date.now() / 1000)
): string {
  const mac = createHmac("sha256", secret)
    .update(`${timestamp}.${payloadJson}`)
    .digest("hex");
  return `t=${timestamp},v1=${mac}`;
}

export function verifyWebhookSignature(
  payloadJson: string,
  signatureHeader: string,
  secret: string
): boolean {
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim() ?? "", v?.trim() ?? ""];
    })
  );
  const t = Number(parts.t);
  const v1 = parts.v1;
  if (!t || !v1) return false;

  const expected = createHmac("sha256", secret)
    .update(`${t}.${payloadJson}`)
    .digest("hex");
  const a = Buffer.from(v1, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export const OPENAPI_V1_SPEC = {
  openapi: "3.1.0",
  info: {
    title: "UdaanWerk Public API",
    version: "1.0.0",
    description:
      "Read your verified JSON Resume and trigger deterministic/AI resume generations with webhook callbacks.",
  },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/me/profile": {
      get: {
        summary: "Get authenticated user's master JSON Resume",
        responses: {
          "200": { description: "JSON Resume object" },
          "401": { description: "Invalid or revoked API token" },
          "429": { description: "Rate limit exceeded (60 req/min)" },
        },
      },
    },
    "/generations": {
      post: {
        summary: "Create a tailored resume generation",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["jdText"],
                properties: {
                  jdText: { type: "string", minLength: 40 },
                  templateId: { type: "string", default: "plain-ats" },
                  regionMode: {
                    type: "string",
                    enum: ["us_uk", "india_corporate", "india_campus", "eu"],
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Generation created" },
          "400": { description: "Invalid request body" },
          "401": { description: "Invalid or revoked API token" },
          "429": { description: "Rate limit exceeded (60 req/min)" },
        },
      },
    },
  },
} as const;
