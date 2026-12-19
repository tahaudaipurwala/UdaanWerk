import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyStripeWebhookSignature(
  rawBody: string,
  sigHeader: string | null,
  webhookSecret: string
): boolean {
  if (!sigHeader || !webhookSecret) return false;
  const parts = sigHeader.split(",");
  let timestamp = "";
  const signatures: string[] = [];

  for (const part of parts) {
    const [k, v] = part.split("=");
    if (k === "t" && v) timestamp = v;
    if (k === "v1" && v) signatures.push(v);
  }
  if (!timestamp || signatures.length === 0) return false;

  const expected = createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");

  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, "hex");
    return (
      sigBuf.length === expectedBuf.length && timingSafeEqual(sigBuf, expectedBuf)
    );
  });
}

export function buildStripeCheckoutRedirect(plan: "pro" | "team", seats = 1): string {
  const base = process.env.STRIPE_CHECKOUT_URL ?? "https://checkout.stripe.com/pay/test";
  return `${base}?plan=${plan}&seats=${seats}`;
}

export function buildStripePortalRedirect(): string {
  return process.env.STRIPE_PORTAL_URL ?? "https://billing.stripe.com/p/login/test";
}
