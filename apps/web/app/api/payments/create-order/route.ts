import { NextResponse } from "next/server";

const SERVICE_CATALOG_PAISE: Record<string, number> = {
  "s-1": 249900,
  "s-2": 119900,
  "s-3": 320000,
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const serviceId = String(body.serviceId || "s-1");
    const fallbackPaise = Number(body.amountPaise) || 150000;
    const amountPaise = SERVICE_CATALOG_PAISE[serviceId] ?? fallbackPaise;

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret || keyId.includes("xxxx")) {
      return NextResponse.json(
        {
          error:
            "RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are missing in .env.local. Add your rzp_test_ keys and restart npm run dev.",
        },
        { status: 400 }
      );
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `bw_rcpt_${Date.now()}`,
        notes: {
          serviceId,
          customerEmail: String(body.customerEmail || ""),
        },
      }),
    });

    const order = await rzpRes.json();
    if (!rzpRes.ok) {
      return NextResponse.json(
        { error: order?.error?.description || "Razorpay order creation failed" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      keyId,
      orderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
    });
  } catch {
    return NextResponse.json({ error: "Server error creating order" }, { status: 500 });
  }
}
