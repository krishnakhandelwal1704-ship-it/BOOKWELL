import { NextResponse } from "next/server";
import { sendBookingConfirmationAndScheduleReminders } from "@/lib/email-reminders";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const customerEmail = String(body.customerEmail || "").trim();
    if (!customerEmail) {
      return NextResponse.json({ error: "customerEmail is required" }, { status: 400 });
    }

    const result = await sendBookingConfirmationAndScheduleReminders({
      bookingCode: String(body.bookingCode || "BW-100001"),
      businessName: String(body.businessName || "Bookwell"),
      serviceName: String(body.serviceName || "Appointment"),
      staffName: String(body.staffName || "Specialist"),
      customerName: String(body.customerName || "Customer"),
      customerEmail,
      appointmentDate: String(body.appointmentDate || "2026-12-16"),
      appointmentTime: String(body.appointmentTime || "11:30 AM"),
      amountRupees: Number(body.amountRupees || 0),
      paymentId: body.paymentId ? String(body.paymentId) : undefined,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send booking email";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
