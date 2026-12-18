import { Router } from "express";
import crypto from "node:crypto";
import { z } from "zod";
import { and, eq, gte, inArray, lte, or, isNull } from "drizzle-orm";
import { db } from "../lib/db.js";
import { businesses, memberships, services, users, workingHours, timeOff, customers, bookings, payments, webhookEvents, } from "../db/schema.js";
import { requireRole, requireTenantAuth } from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";
import { enqueueHoldExpiryJob } from "../jobs/queue.js";
const router = Router();
const HOLD_TTL_MINUTES = 10;
const createBusinessSchema = z.object({
    name: z.string().min(2),
    slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
    timezone: z.string().min(1).default("Asia/Kolkata"),
    cancelCutoffMinutes: z.number().int().min(0).max(10080).default(60),
    ownerEmail: z.string().email(),
    ownerName: z.string().min(1),
});
const createServiceSchema = z.object({
    name: z.string().min(1),
    durationMin: z.number().int().min(5).max(720),
    bufferMin: z.number().int().min(0).max(240).default(0),
    pricePaise: z.number().int().min(0).default(0),
    isActive: z.boolean().default(true),
});
const workingHoursSchema = z.object({
    hours: z.array(z.object({
        staffUserId: z.string().uuid().nullable().optional(),
        weekday: z.number().int().min(0).max(6),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
    })),
});
const timeOffSchema = z.object({
    staffUserId: z.string().uuid().nullable().optional(),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    reason: z.string().max(240).optional(),
});
const holdBookingSchema = z.object({
    serviceId: z.string().uuid(),
    staffUserId: z.string().uuid().optional(),
    startsAt: z.string().datetime(),
    customerName: z.string().min(1),
    customerEmail: z.string().email(),
    customerPhone: z.string().max(30).optional(),
});
const bookingStatusSchema = z.object({
    status: z.enum(["confirmed", "completed", "no_show", "cancelled"]),
});
function parseHhMmToMinutes(hhmm) {
    const [hh, mm] = hhmm.split(":").map(Number);
    return hh * 60 + mm;
}
function getLocalPartsInTimezone(date, timeZone) {
    const fmt = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        weekday: "short",
        hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(date).filter((p) => p.type !== "literal").map((p) => [p.type, p.value]));
    const weekdayMap = {
        Sun: 0,
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6,
    };
    return {
        dateStr: `${parts.year}-${parts.month}-${parts.day}`,
        weekday: weekdayMap[parts.weekday] ?? 0,
        minutesOfDay: Number(parts.hour) * 60 + Number(parts.minute),
    };
}
function isPgExclusionViolation(err) {
    if (!err || typeof err !== "object")
        return false;
    const e = err;
    return e.code === "23P01" || e.cause?.code === "23P01";
}
router.post("/businesses", async (req, res, next) => {
    try {
        const input = createBusinessSchema.parse(req.body);
        const created = await db.transaction(async (tx) => {
            let [ownerUser] = await tx.select().from(users).where(eq(users.email, input.ownerEmail)).limit(1);
            if (!ownerUser) {
                [ownerUser] = await tx
                    .insert(users)
                    .values({ email: input.ownerEmail, name: input.ownerName })
                    .returning();
            }
            const [biz] = await tx
                .insert(businesses)
                .values({
                name: input.name,
                slug: input.slug,
                timezone: input.timezone,
                cancelCutoffMinutes: input.cancelCutoffMinutes,
            })
                .returning();
            await tx.insert(memberships).values({
                userId: ownerUser.id,
                businessId: biz.id,
                role: "owner",
            });
            return { business: biz, owner: ownerUser };
        });
        res.status(201).json(created);
    }
    catch (err) {
        next(err);
    }
});
router.get("/businesses/me", requireTenantAuth, async (req, res, next) => {
    try {
        const [biz] = await db
            .select()
            .from(businesses)
            .where(eq(businesses.id, req.auth.businessId))
            .limit(1);
        if (!biz)
            throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found");
        res.json({ business: biz, role: req.auth.role });
    }
    catch (err) {
        next(err);
    }
});
router.get("/services", requireTenantAuth, async (req, res, next) => {
    try {
        const rows = await db.select().from(services).where(eq(services.businessId, req.auth.businessId));
        res.json({ services: rows });
    }
    catch (err) {
        next(err);
    }
});
router.post("/services", requireTenantAuth, requireRole("owner"), async (req, res, next) => {
    try {
        const input = createServiceSchema.parse(req.body);
        const [created] = await db
            .insert(services)
            .values({ businessId: req.auth.businessId, ...input })
            .returning();
        res.status(201).json({ service: created });
    }
    catch (err) {
        next(err);
    }
});
router.patch("/services/:id", requireTenantAuth, requireRole("owner"), async (req, res, next) => {
    try {
        const input = createServiceSchema.partial().parse(req.body);
        const [updated] = await db
            .update(services)
            .set(input)
            .where(and(eq(services.id, req.params.id), eq(services.businessId, req.auth.businessId)))
            .returning();
        if (!updated)
            throw new AppError(404, "SERVICE_NOT_FOUND", "Service not found in active business");
        res.json({ service: updated });
    }
    catch (err) {
        next(err);
    }
});
router.get("/working-hours", requireTenantAuth, async (req, res, next) => {
    try {
        const rows = await db
            .select()
            .from(workingHours)
            .where(eq(workingHours.businessId, req.auth.businessId));
        res.json({ workingHours: rows });
    }
    catch (err) {
        next(err);
    }
});
router.put("/working-hours", requireTenantAuth, requireRole("owner"), async (req, res, next) => {
    try {
        const input = workingHoursSchema.parse(req.body);
        const updated = await db.transaction(async (tx) => {
            await tx.delete(workingHours).where(eq(workingHours.businessId, req.auth.businessId));
            if (input.hours.length === 0)
                return [];
            return tx
                .insert(workingHours)
                .values(input.hours.map((h) => ({
                businessId: req.auth.businessId,
                staffUserId: h.staffUserId ?? null,
                weekday: h.weekday,
                startTime: h.startTime,
                endTime: h.endTime,
            })))
                .returning();
        });
        res.json({ workingHours: updated });
    }
    catch (err) {
        next(err);
    }
});
router.get("/time-off", requireTenantAuth, async (req, res, next) => {
    try {
        const rows = await db.select().from(timeOff).where(eq(timeOff.businessId, req.auth.businessId));
        res.json({ timeOff: rows });
    }
    catch (err) {
        next(err);
    }
});
router.post("/time-off", requireTenantAuth, requireRole("owner"), async (req, res, next) => {
    try {
        const input = timeOffSchema.parse(req.body);
        const startsAt = new Date(input.startsAt);
        const endsAt = new Date(input.endsAt);
        if (endsAt <= startsAt) {
            throw new AppError(400, "INVALID_TIME_RANGE", "endsAt must be after startsAt");
        }
        const [created] = await db
            .insert(timeOff)
            .values({
            businessId: req.auth.businessId,
            staffUserId: input.staffUserId ?? null,
            startsAt,
            endsAt,
            reason: input.reason,
        })
            .returning();
        res.status(201).json({ timeOff: created });
    }
    catch (err) {
        next(err);
    }
});
router.get("/public/:slug/info", async (req, res, next) => {
    try {
        const [biz] = await db
            .select({
            id: businesses.id,
            name: businesses.name,
            slug: businesses.slug,
            timezone: businesses.timezone,
            cancelCutoffMinutes: businesses.cancelCutoffMinutes,
        })
            .from(businesses)
            .where(eq(businesses.slug, req.params.slug))
            .limit(1);
        if (!biz)
            throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found");
        const activeServices = await db
            .select()
            .from(services)
            .where(and(eq(services.businessId, biz.id), eq(services.isActive, true)));
        res.json({ business: biz, services: activeServices });
    }
    catch (err) {
        next(err);
    }
});
router.get("/public/:slug/slots", async (req, res, next) => {
    try {
        const dateParam = typeof req.query.date === "string" ? req.query.date : "";
        const serviceId = typeof req.query.serviceId === "string" ? req.query.serviceId : "";
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam) || !serviceId) {
            throw new AppError(400, "INVALID_SLOT_QUERY", "date (YYYY-MM-DD) and serviceId are required");
        }
        const [biz] = await db.select().from(businesses).where(eq(businesses.slug, req.params.slug)).limit(1);
        if (!biz)
            throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found");
        const [svc] = await db
            .select()
            .from(services)
            .where(and(eq(services.id, serviceId), eq(services.businessId, biz.id), eq(services.isActive, true)))
            .limit(1);
        if (!svc)
            throw new AppError(404, "SERVICE_NOT_FOUND", "Service not found");
        const members = await db
            .select({ userId: memberships.userId, role: memberships.role })
            .from(memberships)
            .where(eq(memberships.businessId, biz.id));
        const candidateStaffIds = members.map((m) => m.userId);
        const dayStart = new Date(`${dateParam}T00:00:00.000Z`);
        const dayEnd = new Date(`${dateParam}T23:59:59.999Z`);
        const searchStart = new Date(dayStart.getTime() - 24 * 60 * 60 * 1000);
        const searchEnd = new Date(dayEnd.getTime() + 24 * 60 * 60 * 1000);
        const whRows = await db.select().from(workingHours).where(eq(workingHours.businessId, biz.id));
        const offRows = await db
            .select()
            .from(timeOff)
            .where(and(eq(timeOff.businessId, biz.id), lte(timeOff.startsAt, searchEnd), gte(timeOff.endsAt, searchStart)));
        const existingBookings = await db
            .select()
            .from(bookings)
            .where(and(eq(bookings.businessId, biz.id), inArray(bookings.status, ["held", "confirmed"]), lte(bookings.startsAt, searchEnd), gte(bookings.endsAt, searchStart)));
        const stepMin = Math.max(15, svc.durationMin + svc.bufferMin);
        const slots = [];
        for (let offsetMin = 0; offsetMin + svc.durationMin <= 24 * 60; offsetMin += stepMin) {
            const slotStart = new Date(dayStart.getTime() + offsetMin * 60 * 1000);
            const slotEnd = new Date(slotStart.getTime() + svc.durationMin * 60 * 1000);
            const slotBusyEnd = new Date(slotStart.getTime() + (svc.durationMin + svc.bufferMin) * 60 * 1000);
            const localStart = getLocalPartsInTimezone(slotStart, biz.timezone);
            if (localStart.dateStr !== dateParam)
                continue;
            for (const staffId of candidateStaffIds) {
                const staffHours = whRows.filter((w) => w.weekday === localStart.weekday && (w.staffUserId === staffId || w.staffUserId === null));
                const withinWorkingHours = staffHours.some((w) => {
                    const startM = parseHhMmToMinutes(w.startTime);
                    const endM = parseHhMmToMinutes(w.endTime);
                    return localStart.minutesOfDay >= startM && localStart.minutesOfDay + svc.durationMin <= endM;
                });
                if (!withinWorkingHours)
                    continue;
                const blockedByTimeOff = offRows.some((o) => (o.staffUserId === staffId || o.staffUserId === null) &&
                    o.startsAt < slotBusyEnd &&
                    o.endsAt > slotStart);
                if (blockedByTimeOff)
                    continue;
                const blockedByBooking = existingBookings.some((b) => b.staffUserId === staffId && b.startsAt < slotBusyEnd && b.endsAt > slotStart);
                if (blockedByBooking)
                    continue;
                slots.push({
                    startsAt: slotStart.toISOString(),
                    endsAt: slotEnd.toISOString(),
                    staffUserId: staffId,
                });
                break;
            }
        }
        res.json({ date: dateParam, timezone: biz.timezone, slots });
    }
    catch (err) {
        next(err);
    }
});
router.post("/public/:slug/bookings/hold", async (req, res, next) => {
    try {
        const input = holdBookingSchema.parse(req.body);
        const [biz] = await db.select().from(businesses).where(eq(businesses.slug, req.params.slug)).limit(1);
        if (!biz)
            throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found");
        const [svc] = await db
            .select()
            .from(services)
            .where(and(eq(services.id, input.serviceId), eq(services.businessId, biz.id), eq(services.isActive, true)))
            .limit(1);
        if (!svc)
            throw new AppError(404, "SERVICE_NOT_FOUND", "Service not found");
        const startsAt = new Date(input.startsAt);
        const endsAt = new Date(startsAt.getTime() + (svc.durationMin + svc.bufferMin) * 60 * 1000);
        const holdExpiresAt = new Date(Date.now() + HOLD_TTL_MINUTES * 60 * 1000);
        const cancelToken = crypto.randomUUID();
        let staffUserId = input.staffUserId;
        if (!staffUserId) {
            const [firstMember] = await db
                .select({ userId: memberships.userId })
                .from(memberships)
                .where(eq(memberships.businessId, biz.id))
                .limit(1);
            if (!firstMember) {
                throw new AppError(400, "NO_STAFF_AVAILABLE", "No staff configured for this business");
            }
            staffUserId = firstMember.userId;
        }
        const createdBooking = await db.transaction(async (tx) => {
            let [cust] = await tx
                .select()
                .from(customers)
                .where(and(eq(customers.businessId, biz.id), eq(customers.email, input.customerEmail)))
                .limit(1);
            if (!cust) {
                [cust] = await tx
                    .insert(customers)
                    .values({
                    businessId: biz.id,
                    name: input.customerName,
                    email: input.customerEmail,
                    phone: input.customerPhone,
                })
                    .returning();
            }
            const [row] = await tx
                .insert(bookings)
                .values({
                businessId: biz.id,
                serviceId: svc.id,
                staffUserId: staffUserId,
                customerId: cust.id,
                startsAt,
                endsAt,
                status: "held",
                holdExpiresAt,
                cancelToken,
            })
                .returning();
            return row;
        });
        await enqueueHoldExpiryJob(createdBooking.id, HOLD_TTL_MINUTES * 60 * 1000);
        res.status(201).json({ booking: createdBooking });
    }
    catch (err) {
        if (isPgExclusionViolation(err)) {
            return next(new AppError(409, "SLOT_UNAVAILABLE", "Selected time slot is already held or booked"));
        }
        return next(err);
    }
});
router.post("/public/:slug/bookings/:id/pay", async (req, res, next) => {
    try {
        const [biz] = await db.select().from(businesses).where(eq(businesses.slug, req.params.slug)).limit(1);
        if (!biz)
            throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found");
        const [booking] = await db
            .select()
            .from(bookings)
            .where(and(eq(bookings.id, req.params.id), eq(bookings.businessId, biz.id)))
            .limit(1);
        if (!booking)
            throw new AppError(404, "BOOKING_NOT_FOUND", "Booking not found");
        if (booking.status !== "held") {
            throw new AppError(409, "INVALID_BOOKING_STATE", `Cannot pay for booking in ${booking.status} state`);
        }
        const [svc] = await db
            .select()
            .from(services)
            .where(and(eq(services.id, booking.serviceId), eq(services.businessId, biz.id)))
            .limit(1);
        const amountPaise = svc?.pricePaise ?? 0;
        if (amountPaise === 0) {
            const [confirmed] = await db
                .update(bookings)
                .set({ status: "confirmed", holdExpiresAt: null })
                .where(eq(bookings.id, booking.id))
                .returning();
            return res.json({ booking: confirmed, paymentRequired: false });
        }
        const orderId = `order_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
        const [paymentRow] = await db
            .insert(payments)
            .values({
            bookingId: booking.id,
            razorpayOrderId: orderId,
            amountPaise,
            status: "created",
        })
            .returning();
        res.status(201).json({
            paymentRequired: true,
            order: {
                id: paymentRow.razorpayOrderId,
                amount: paymentRow.amountPaise,
                currency: "INR",
                bookingId: booking.id,
            },
        });
    }
    catch (err) {
        next(err);
    }
});
router.post("/bookings/:id/cancel", async (req, res, next) => {
    try {
        const cancelToken = typeof req.query.token === "string" ? req.query.token : undefined;
        const [booking] = await db.select().from(bookings).where(eq(bookings.id, req.params.id)).limit(1);
        if (!booking)
            throw new AppError(404, "BOOKING_NOT_FOUND", "Booking not found");
        if (!cancelToken || cancelToken !== booking.cancelToken) {
            throw new AppError(403, "INVALID_CANCEL_TOKEN", "Valid cancellation token is required");
        }
        const [biz] = await db.select().from(businesses).where(eq(businesses.id, booking.businessId)).limit(1);
        const cutoffMs = (biz?.cancelCutoffMinutes ?? 60) * 60 * 1000;
        if (booking.startsAt.getTime() - Date.now() < cutoffMs) {
            throw new AppError(409, "CANCEL_CUTOFF_PASSED", "Cancellation window has closed for this booking");
        }
        const [updated] = await db
            .update(bookings)
            .set({ status: "cancelled", holdExpiresAt: null })
            .where(eq(bookings.id, booking.id))
            .returning();
        res.json({ booking: updated });
    }
    catch (err) {
        next(err);
    }
});
router.patch("/bookings/:id/status", requireTenantAuth, async (req, res, next) => {
    try {
        const input = bookingStatusSchema.parse(req.body);
        const [updated] = await db
            .update(bookings)
            .set({ status: input.status, holdExpiresAt: null })
            .where(and(eq(bookings.id, req.params.id), eq(bookings.businessId, req.auth.businessId)))
            .returning();
        if (!updated)
            throw new AppError(404, "BOOKING_NOT_FOUND", "Booking not found in active business");
        res.json({ booking: updated });
    }
    catch (err) {
        next(err);
    }
});
router.post("/webhooks/razorpay", async (req, res, next) => {
    try {
        const eventId = req.header("x-razorpay-event-id")?.trim() ||
            (typeof req.body?.id === "string" ? req.body.id : "");
        if (!eventId) {
            throw new AppError(400, "MISSING_EVENT_ID", "Webhook event identifier is required");
        }
        const result = await db.transaction(async (tx) => {
            const [existing] = await tx
                .select()
                .from(webhookEvents)
                .where(and(eq(webhookEvents.provider, "razorpay"), eq(webhookEvents.eventId, eventId)))
                .limit(1);
            if (existing) {
                return { duplicate: true, eventId };
            }
            await tx.insert(webhookEvents).values({
                provider: "razorpay",
                eventId,
                payload: req.body ?? {},
            });
            const bookingId = req.body?.payload?.payment?.entity?.notes?.bookingId;
            const paymentId = req.body?.payload?.payment?.entity?.id;
            const orderId = req.body?.payload?.payment?.entity?.order_id;
            const amount = Number(req.body?.payload?.payment?.entity?.amount ?? 0);
            if (typeof bookingId === "string" && bookingId.length > 0) {
                const [b] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
                if (b && b.status === "held") {
                    await tx
                        .update(bookings)
                        .set({ status: "confirmed", holdExpiresAt: null })
                        .where(eq(bookings.id, b.id));
                    if (typeof orderId === "string" && orderId.length > 0) {
                        await tx
                            .insert(payments)
                            .values({
                            bookingId: b.id,
                            razorpayOrderId: orderId,
                            razorpayPaymentId: typeof paymentId === "string" ? paymentId : null,
                            amountPaise: Number.isFinite(amount) ? amount : 0,
                            status: "captured",
                        })
                            .onConflictDoNothing();
                    }
                }
            }
            return { duplicate: false, eventId };
        });
        res.status(200).json({ ok: true, ...result });
    }
    catch (err) {
        next(err);
    }
});
router.get("/bookings", requireTenantAuth, async (req, res, next) => {
    try {
        const rows = await db
            .select()
            .from(bookings)
            .where(and(eq(bookings.businessId, req.auth.businessId), req.auth.role === "owner" ? undefined : eq(bookings.staffUserId, req.auth.userId), or(isNull(bookings.holdExpiresAt), gte(bookings.holdExpiresAt, new Date(0)))));
        res.json({ bookings: rows });
    }
    catch (err) {
        next(err);
    }
});
export default router;
