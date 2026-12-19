import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyStripeWebhookSignature } from "@/lib/billing/stripe";
import { scrubSentryEvent } from "@/lib/observability/sentry";

interface StripeEvent {
  type: string;
  data?: {
    object?: {
      id?: string;
      customer?: string;
      status?: string;
      current_period_end?: number;
      metadata?: { user_id?: string; plan?: "free" | "pro" | "team"; seats?: string };
    };
  };
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const sig = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "";

  if (!verifyStripeWebhookSignature(rawBody, sig, secret)) {
    scrubSentryEvent({
      message: "Stripe webhook signature verification failed",
      extra: { route: "/api/stripe/webhook" },
    });
    return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(rawBody) as StripeEvent;
  } catch {
    return NextResponse.json({ error: "Malformed payload" }, { status: 400 });
  }

  const obj = event.data?.object;
  const userId = obj?.metadata?.user_id;
  if (!userId) {
    return NextResponse.json({ received: true });
  }

  const admin = createAdminClient();
  const periodEnd = obj?.current_period_end
    ? new Date(obj.current_period_end * 1000).toISOString()
    : null;

  if (
    event.type === "invoice.paid" ||
    event.type === "customer.subscription.updated"
  ) {
    const plan = obj?.metadata?.plan ?? "pro";
    const seats = Number(obj?.metadata?.seats ?? "1");
    const status =
      obj?.status === "past_due"
        ? "past_due"
        : obj?.status === "canceled"
          ? "canceled"
          : "active";

    await admin.from("subscriptions").upsert(
      {
        user_id: userId,
        stripe_customer_id: obj?.customer ?? null,
        stripe_subscription_id: obj?.id ?? null,
        plan,
        status,
        seats: Number.isFinite(seats) && seats > 0 ? seats : 1,
        current_period_end: periodEnd,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
  } else if (event.type === "customer.subscription.deleted") {
    await admin
      .from("subscriptions")
      .update({
        plan: "free",
        status: "canceled",
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);
  }

  return NextResponse.json({ received: true });
}
