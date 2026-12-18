import { randomUUID } from "node:crypto";
import { z } from "zod";
import { and, eq, gte, inArray, lte } from "@bookwell-api/lib/orm";
import { db } from "@bookwell-api/lib/db";
import { enqueueHoldExpiryJob } from "@src/lib/server/booking-queue";
import {
  bookings,
  businesses,
  customers,
  memberships,
  services,
  timeOff,
  workingHours,
} from "@bookwell-api/db/schema";

const slugSchema = z.string().min(1).max(120).regex(/^[a-z0-9-]+$/);
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  });
const holdBookingSchema = z.object({
  serviceId: z.string().uuid(),
  staffUserId: z.string().uuid().optional(),
  startsAt: z.string().datetime(),
  customerName: z.string().trim().min(1),
  customerEmail: z.string().trim().email().transform((email) => email.toLowerCase()),
  customerPhone: z.string().max(30).optional(),
});

export class ApiRouteError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
    readonly fieldErrors: Record<string, string[]> = {}
  ) {
    super(message);
    this.name = "ApiRouteError";
  }
}

export function apiErrorResponse(error: unknown): Response {
  if (error instanceof ApiRouteError) {
    return Response.json(
      {
        error: {
          code: error.code,
          message: error.message,
          fieldErrors: error.fieldErrors,
        },
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof z.ZodError) {
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request payload",
          fieldErrors: error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  if (isPgExclusionViolation(error)) {
    return Response.json(
      {
        error: {
          code: "SLOT_UNAVAILABLE",
          message: "Selected time slot is already held or booked",
          fieldErrors: {},
        },
      },
      { status: 409 }
    );
  }

  console.error("Bookwell API route failed", error);
  return Response.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
        fieldErrors: {},
      },
    },
    { status: 500 }
  );
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiRouteError(400, "INVALID_JSON", "Request body must be valid JSON");
  }
}

function isPgExclusionViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { code?: string; cause?: { code?: string } };
  return candidate.code === "23P01" || candidate.cause?.code === "23P01";
}

async function findBusiness(slug: string) {
  const parsedSlug = slugSchema.parse(slug);
  const [business] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, parsedSlug))
    .limit(1);

  if (!business) throw new ApiRouteError(404, "BUSINESS_NOT_FOUND", "Business not found");
  return business;
}

export async function getPublicBusinessInfo(slug: string) {
  const business = await findBusiness(slug);
  const activeServices = await db
    .select()
    .from(services)
    .where(and(eq(services.businessId, business.id), eq(services.isActive, true)));

  return {
    business: {
      id: business.id,
      name: business.name,
      slug: business.slug,
      timezone: business.timezone,
      cancelCutoffMinutes: business.cancelCutoffMinutes,
    },
    services: activeServices,
  };
}

function localParts(date: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );
  const weekdayByName: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: weekdayByName[parts.weekday] ?? 0,
    minutesOfDay: Number(parts.hour) * 60 + Number(parts.minute),
    timestamp: Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute)
    ),
  };
}

function localTimeToUtc(date: string, minutesOfDay: number, timeZone: string): Date | null {
  const [year, month, day] = date.split("-").map(Number);
  const targetTimestamp = Date.UTC(
    year,
    month - 1,
    day,
    Math.floor(minutesOfDay / 60),
    minutesOfDay % 60
  );
  let candidateTimestamp = targetTimestamp;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const represented = localParts(new Date(candidateTimestamp), timeZone);
    const correction = targetTimestamp - represented.timestamp;
    if (correction === 0) return new Date(candidateTimestamp);
    candidateTimestamp += correction;
  }

  const represented = localParts(new Date(candidateTimestamp), timeZone);
  return represented.timestamp === targetTimestamp ? new Date(candidateTimestamp) : null;
}

function nextCalendarDate(date: string): string {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export async function getPublicSlots(
  slug: string,
  query: { date: string | null; serviceId: string | null }
) {
  const { date, serviceId } = z
    .object({ date: dateSchema, serviceId: z.string().uuid() })
    .parse(query);
  const business = await findBusiness(slug);
  const [service] = await db
    .select()
    .from(services)
    .where(
      and(
        eq(services.id, serviceId),
        eq(services.businessId, business.id),
        eq(services.isActive, true)
      )
    )
    .limit(1);

  if (!service) throw new ApiRouteError(404, "SERVICE_NOT_FOUND", "Service not found");

  const dayStart = localTimeToUtc(date, 0, business.timezone);
  const nextDayStart = localTimeToUtc(nextCalendarDate(date), 0, business.timezone);
  if (!dayStart || !nextDayStart) {
    throw new ApiRouteError(400, "INVALID_LOCAL_DATE", "Could not resolve the requested date");
  }

  const searchStart = new Date(dayStart.getTime() - 24 * 60 * 60 * 1000);
  const searchEnd = new Date(nextDayStart.getTime() + 24 * 60 * 60 * 1000);
  const [members, hourRows, offRows, existingBookings] = await Promise.all([
    db
      .select({ userId: memberships.userId })
      .from(memberships)
      .where(eq(memberships.businessId, business.id)),
    db.select().from(workingHours).where(eq(workingHours.businessId, business.id)),
    db
      .select()
      .from(timeOff)
      .where(
        and(
          eq(timeOff.businessId, business.id),
          lte(timeOff.startsAt, searchEnd),
          gte(timeOff.endsAt, searchStart)
        )
      ),
    db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.businessId, business.id),
          inArray(bookings.status, ["held", "confirmed"]),
          lte(bookings.startsAt, searchEnd),
          gte(bookings.endsAt, searchStart)
        )
      ),
  ]);
  const staffUserIds = members.map((member) => member.userId);
  const stepMinutes = Math.max(15, service.durationMin + service.bufferMin);
  const slots: Array<{ startsAt: string; endsAt: string; staffUserId: string }> = [];

  for (
    let offsetMinutes = 0;
    offsetMinutes + service.durationMin <= 24 * 60;
    offsetMinutes += stepMinutes
  ) {
    const startsAt = localTimeToUtc(date, offsetMinutes, business.timezone);
    if (!startsAt) continue;

    const localStart = localParts(startsAt, business.timezone);
    if (localStart.date !== date) continue;

    const endsAt = new Date(startsAt.getTime() + service.durationMin * 60 * 1000);
    const busyEndsAt = new Date(
      startsAt.getTime() + (service.durationMin + service.bufferMin) * 60 * 1000
    );

    for (const staffUserId of staffUserIds) {
      const staffHours = hourRows.filter(
        (hours) =>
          hours.weekday === localStart.weekday &&
          (hours.staffUserId === staffUserId || hours.staffUserId === null)
      );
      const withinWorkingHours = staffHours.some((hours) => {
        const startMinutes = timeToMinutes(hours.startTime);
        const endMinutes = timeToMinutes(hours.endTime);
        return (
          localStart.minutesOfDay >= startMinutes &&
          localStart.minutesOfDay + service.durationMin <= endMinutes
        );
      });
      if (!withinWorkingHours) continue;

      const blockedByTimeOff = offRows.some(
        (block) =>
          (block.staffUserId === staffUserId || block.staffUserId === null) &&
          block.startsAt < busyEndsAt &&
          block.endsAt > startsAt
      );
      if (blockedByTimeOff) continue;

      const blockedByBooking = existingBookings.some(
        (booking) =>
          booking.staffUserId === staffUserId &&
          booking.startsAt < busyEndsAt &&
          booking.endsAt > startsAt
      );
      if (blockedByBooking) continue;

      slots.push({
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        staffUserId,
      });
      break;
    }
  }

  return { date, timezone: business.timezone, slots };
}

export async function createPublicBookingHold(slug: string, value: unknown) {
  const input = holdBookingSchema.parse(value);
  const business = await findBusiness(slug);
  const [service] = await db
    .select()
    .from(services)
    .where(
      and(
        eq(services.id, input.serviceId),
        eq(services.businessId, business.id),
        eq(services.isActive, true)
      )
    )
    .limit(1);

  if (!service) throw new ApiRouteError(404, "SERVICE_NOT_FOUND", "Service not found");

  let staffUserId = input.staffUserId;
  if (staffUserId) {
    const [membership] = await db
      .select({ userId: memberships.userId })
      .from(memberships)
      .where(
        and(
          eq(memberships.businessId, business.id),
          eq(memberships.userId, staffUserId)
        )
      )
      .limit(1);
    if (!membership) {
      throw new ApiRouteError(404, "STAFF_NOT_FOUND", "Staff member not found");
    }
  } else {
    const [member] = await db
      .select({ userId: memberships.userId })
      .from(memberships)
      .where(eq(memberships.businessId, business.id))
      .limit(1);
    if (!member) {
      throw new ApiRouteError(400, "NO_STAFF_AVAILABLE", "No staff configured for this business");
    }
    staffUserId = member.userId;
  }

  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(
    startsAt.getTime() + (service.durationMin + service.bufferMin) * 60 * 1000
  );
  const holdExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const cancelToken = randomUUID();

  const createdBooking = await db.transaction(async (tx) => {
    let [customer] = await tx
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.businessId, business.id),
          eq(customers.email, input.customerEmail)
        )
      )
      .limit(1);

    if (!customer) {
      [customer] = await tx
        .insert(customers)
        .values({
          businessId: business.id,
          name: input.customerName,
          email: input.customerEmail,
          phone: input.customerPhone,
        })
        .returning();
    }

    const [booking] = await tx
      .insert(bookings)
      .values({
        businessId: business.id,
        serviceId: service.id,
        staffUserId,
        customerId: customer.id,
        startsAt,
        endsAt,
        status: "held",
        holdExpiresAt,
        cancelToken,
      })
      .returning();

    return booking;
  });

  try {
    await enqueueHoldExpiryJob(createdBooking.id, 10 * 60 * 1000);
  } catch (error) {
    await db
      .update(bookings)
      .set({ status: "expired", holdExpiresAt: null })
      .where(and(eq(bookings.id, createdBooking.id), eq(bookings.businessId, business.id)));
    throw error;
  }

  return { booking: createdBooking };
}
