import { NextResponse } from "next/server";
import { processDueReminders, readReminderJobs, startReminderWorker } from "@/lib/email-reminders";

export async function GET() {
  startReminderWorker();
  const result = await processDueReminders();
  const jobs = readReminderJobs();
  return NextResponse.json({ ok: true, ...result, totalJobs: jobs.length, jobs });
}

export async function POST() {
  startReminderWorker();
  const result = await processDueReminders();
  return NextResponse.json({ ok: true, ...result });
}
