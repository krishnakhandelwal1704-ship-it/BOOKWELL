import { NextResponse } from "next/server";
import crypto from "crypto";

const processedEventIds = new Set<string>();

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";
    const eventId = req.headers.get("x-razorpay-event-id") || "";
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET || "";

    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (!signature || expected !== signature) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
    }

    if (eventId && processedEventIds.has(eventId)) {
      return NextResponse.json({ status: "already_processed" });
    }
    if (eventId) processedEventIds.add(eventId);

    const event = JSON.parse(rawBody);
    return NextResponse.json({
      status: "ok",
      event: event.event,
    });
  } catch {
    return NextResponse.json({ error: "Webhook error" }, { status: 400 });
  }
}
