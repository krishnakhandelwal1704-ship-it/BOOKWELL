import { NextResponse } from "next/server";
import Razorpay from "razorpay";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const amountInRupees = Number(body.amount || 0);
    const customerEmail = String(body.customerEmail || "");
    const serviceName = String(body.serviceName || "Appointment Booking");

    if (!Number.isFinite(amountInRupees) || amountInRupees <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || "";

    if (!keyId || !keySecret || keyId.includes("YOUR_KEY_ID")) {
      return NextResponse.json(
        {
          sandboxFallback: true,
          orderId: `order_local_${Date.now()}`,
          amount: Math.round(amountInRupees * 100),
          currency: "INR",
          keyId: "",
          notice: "Using local sandbox hold because RAZORPAY_KEY_ID/SECRET are not set in .env.local.",
        },
        { status: 200 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount: Math.round(amountInRupees * 100),
      currency: "INR",
      receipt: `bw_${Date.now()}`,
      notes: {
        customerEmail,
        serviceName,
      },
    });

    return NextResponse.json({
      sandboxFallback: false,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Order creation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
