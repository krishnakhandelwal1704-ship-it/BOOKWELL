import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";

export interface ScheduledReminderJob {
  id: string;
  bookingCode: string;
  businessName: string;
  serviceName: string;
  staffName: string;
  customerName: string;
  customerEmail: string;
  appointmentDate: string;
  appointmentTime: string;
  appointmentIso: string;
  offsetMinutes: 60 | 30;
  sendAtIso: string;
  status: "pending" | "sent" | "skipped";
  sentAtIso?: string;
  lastError?: string;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const JOBS_FILE = path.join(DATA_DIR, "scheduled-reminders.json");

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(JOBS_FILE)) {
    fs.writeFileSync(JOBS_FILE, "[]", "utf8");
  }
}

export function readReminderJobs(): ScheduledReminderJob[] {
  try {
    ensureStore();
    const raw = fs.readFileSync(JOBS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeReminderJobs(jobs: ScheduledReminderJob[]) {
  ensureStore();
  fs.writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2), "utf8");
}

function isSmtpConfigured() {
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").trim();
  return (
    user.length > 0 &&
    pass.length > 0 &&
    !user.includes("your-gmail@gmail.com") &&
    !pass.includes("your-16-char")
  );
}

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendMailViaGmailSmtp(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}) {
  if (!isSmtpConfigured()) {
    console.log("[Bookwell SMTP Preview - Set SMTP_USER & SMTP_PASS in .env.local]", {
      to: params.to,
      subject: params.subject,
    });
    return {
      sent: false,
      simulated: true,
      reason: "SMTP_USER / SMTP_PASS not configured yet in .env.local",
    };
  }

  const transporter = getTransporter();
  const from =
    process.env.SMTP_FROM || `"Bookwell Appointments" <${process.env.SMTP_USER}>`;

  const info = await transporter.sendMail({
    from,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });

  return {
    sent: true,
    simulated: false,
    messageId: info.messageId,
  };
}

export function parseAppointmentDateTimeIst(dateStr: string, timeStr: string): Date {
  // Parse YYYY-MM-DD and "11:30 AM" / "02:30 PM" in IST (+05:30)
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  let hours = 10;
  let minutes = 0;
  if (match) {
    hours = parseInt(match[1], 10);
    minutes = parseInt(match[2], 10);
    const meridiem = match[3].toUpperCase();
    if (meridiem === "PM" && hours !== 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
  }
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const parsed = new Date(`${dateStr}T${hh}:${mm}:00+05:30`);
  if (Number.isNaN(parsed.getTime())) {
    return new Date(Date.now() + 2 * 60 * 60 * 1000);
  }
  return parsed;
}

export async function sendBookingConfirmationAndScheduleReminders(input: {
  bookingCode: string;
  businessName: string;
  serviceName: string;
  staffName: string;
  customerName: string;
  customerEmail: string;
  appointmentDate: string;
  appointmentTime: string;
  amountRupees: number;
  paymentId?: string;
}) {
  const confirmationSubject = `Booking Confirmed (${input.bookingCode}) · ${input.businessName}`;
  const confirmationText = [
    `Hi ${input.customerName},`,
    ``,
    `Your appointment at ${input.businessName} is confirmed!`,
    `Booking Code: ${input.bookingCode}`,
    `Service: ${input.serviceName}`,
    `Specialist: ${input.staffName}`,
    `Date & Time: ${input.appointmentDate} at ${input.appointmentTime}`,
    `Amount Paid: INR ${input.amountRupees}`,
    input.paymentId ? `Razorpay Payment ID: ${input.paymentId}` : "",
    ``,
    `You will receive automatic email reminders 1 hour and 30 minutes before your appointment.`,
  ]
    .filter(Boolean)
    .join("\n");

  const confirmationHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden;">
      <div style="background: #163024; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">Appointment Confirmed · ${input.bookingCode}</h2>
        <p style="margin: 6px 0 0; font-size: 13px; color: #d1fae5;">${input.businessName}</p>
      </div>
      <div style="padding: 24px; color: #111827; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">Hi <strong>${input.customerName}</strong>,</p>
        <p>Your booking and payment have been confirmed. Here are your appointment details:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #f9fafb; border-radius: 12px;">
          <tr><td style="padding: 8px 12px; color: #6b7280;">Service</td><td style="padding: 8px 12px; font-weight: 600;">${input.serviceName}</td></tr>
          <tr><td style="padding: 8px 12px; color: #6b7280;">Specialist</td><td style="padding: 8px 12px; font-weight: 600;">${input.staffName}</td></tr>
          <tr><td style="padding: 8px 12px; color: #6b7280;">Date &amp; Time</td><td style="padding: 8px 12px; font-weight: 600;">${input.appointmentDate} · ${input.appointmentTime}</td></tr>
          <tr><td style="padding: 8px 12px; color: #6b7280;">Amount Paid</td><td style="padding: 8px 12px; font-weight: 600;">₹${input.amountRupees.toLocaleString("en-IN")}</td></tr>
          ${input.paymentId ? `<tr><td style="padding: 8px 12px; color: #6b7280;">Payment ID</td><td style="padding: 8px 12px; font-family: monospace;">${input.paymentId}</td></tr>` : ""}
        </table>
        <p style="font-size: 12px; color: #4b5563; margin-bottom: 0;">
          We will send you automatic email reminders <strong>1 hour</strong> and <strong>30 minutes</strong> before your scheduled slot.
        </p>
      </div>
    </div>
  `;

  const emailResult = await sendMailViaGmailSmtp({
    to: input.customerEmail,
    subject: confirmationSubject,
    html: confirmationHtml,
    text: confirmationText,
  });

  const appointmentDt = parseAppointmentDateTimeIst(
    input.appointmentDate,
    input.appointmentTime
  );
  const now = Date.now();
  const existingJobs = readReminderJobs().filter(
    (j) => j.bookingCode !== input.bookingCode
  );

  const offsets: Array<60 | 30> = [60, 30];
  const createdJobs: ScheduledReminderJob[] = offsets.map((offsetMinutes) => {
    const sendAtMs = appointmentDt.getTime() - offsetMinutes * 60 * 1000;
    const isPast = sendAtMs < now - 15 * 60 * 1000;
    return {
      id: `rem_${input.bookingCode}_${offsetMinutes}m`,
      bookingCode: input.bookingCode,
      businessName: input.businessName,
      serviceName: input.serviceName,
      staffName: input.staffName,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      appointmentDate: input.appointmentDate,
      appointmentTime: input.appointmentTime,
      appointmentIso: appointmentDt.toISOString(),
      offsetMinutes,
      sendAtIso: new Date(sendAtMs).toISOString(),
      status: isPast ? "skipped" : "pending",
    };
  });

  writeReminderJobs([...existingJobs, ...createdJobs]);
  startReminderWorker();

  return {
    emailResult,
    scheduledReminders: createdJobs,
  };
}

export async function processDueReminders() {
  const jobs = readReminderJobs();
  if (jobs.length === 0) return { processed: 0 };

  const now = Date.now();
  let processed = 0;
  let changed = false;

  for (const job of jobs) {
    if (job.status !== "pending") continue;
    const dueMs = new Date(job.sendAtIso).getTime();
    if (Number.isNaN(dueMs) || dueMs > now) continue;

    const leadText =
      job.offsetMinutes === 60 ? "1 hour" : "30 minutes";

    try {
      await sendMailViaGmailSmtp({
        to: job.customerEmail,
        subject: `Reminder: Your appointment at ${job.businessName} starts in ${leadText} (${job.appointmentTime})`,
        text: [
          `Hi ${job.customerName},`,
          ``,
          `This is a friendly reminder that your appointment at ${job.businessName} starts in ${leadText}.`,
          `Service: ${job.serviceName}`,
          `Specialist: ${job.staffName}`,
          `Date & Time: ${job.appointmentDate} at ${job.appointmentTime}`,
          `Booking Code: ${job.bookingCode}`,
        ].join("\n"),
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden;">
            <div style="background: #0b1f44; color: #ffffff; padding: 18px 24px;">
              <h2 style="margin: 0; font-size: 17px;">Appointment Reminder · Starts in ${leadText}</h2>
              <p style="margin: 4px 0 0; font-size: 12px; color: #bae6fd;">${job.businessName} · ${job.bookingCode}</p>
            </div>
            <div style="padding: 22px 24px; color: #111827; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0;">Hi <strong>${job.customerName}</strong>,</p>
              <p>Your scheduled appointment starts in <strong>${leadText}</strong>:</p>
              <ul style="padding-left: 18px; color: #374151;">
                <li><strong>Service:</strong> ${job.serviceName}</li>
                <li><strong>Specialist:</strong> ${job.staffName}</li>
                <li><strong>Date &amp; Time:</strong> ${job.appointmentDate} at ${job.appointmentTime}</li>
              </ul>
            </div>
          </div>
        `,
      });
      job.status = "sent";
      job.sentAtIso = new Date().toISOString();
      processed += 1;
      changed = true;
    } catch (err) {
      job.lastError = err instanceof Error ? err.message : "Reminder send failed";
      changed = true;
    }
  }

  if (changed) {
    writeReminderJobs(jobs);
  }
  return { processed };
}

declare global {
  var __bookwellReminderInterval: ReturnType<typeof setInterval> | undefined;
}

export function startReminderWorker() {
  if (globalThis.__bookwellReminderInterval) return;
  globalThis.__bookwellReminderInterval = setInterval(() => {
    processDueReminders().catch(() => {});
  }, 30 * 1000);
}
