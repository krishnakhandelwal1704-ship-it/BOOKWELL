import { pgTable, uuid, text, integer, boolean, timestamp, uniqueIndex, jsonb, } from "drizzle-orm/pg-core";
export const businesses = pgTable("businesses", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    timezone: text("timezone").notNull().default("Asia/Kolkata"),
    cancelCutoffMinutes: integer("cancel_cutoff_minutes").notNull().default(60),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const users = pgTable("users", {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    passwordHash: text("password_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const memberships = pgTable("memberships", {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    businessId: uuid("business_id")
        .notNull()
        .references(() => businesses.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // "owner" | "staff"
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("memberships_user_business_idx").on(table.userId, table.businessId)]);
export const services = pgTable("services", {
    id: uuid("id").defaultRandom().primaryKey(),
    businessId: uuid("business_id")
        .notNull()
        .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    durationMin: integer("duration_min").notNull(),
    bufferMin: integer("buffer_min").notNull().default(0),
    pricePaise: integer("price_paise").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const staffServices = pgTable("staff_services", {
    id: uuid("id").defaultRandom().primaryKey(),
    staffUserId: uuid("staff_user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
        .notNull()
        .references(() => services.id, { onDelete: "cascade" }),
}, (table) => [uniqueIndex("staff_services_unique_idx").on(table.staffUserId, table.serviceId)]);
export const workingHours = pgTable("working_hours", {
    id: uuid("id").defaultRandom().primaryKey(),
    businessId: uuid("business_id")
        .notNull()
        .references(() => businesses.id, { onDelete: "cascade" }),
    staffUserId: uuid("staff_user_id").references(() => users.id, { onDelete: "cascade" }),
    weekday: integer("weekday").notNull(), // 0 = Sun .. 6 = Sat
    startTime: text("start_time").notNull(), // "HH:MM"
    endTime: text("end_time").notNull(), // "HH:MM"
});
export const timeOff = pgTable("time_off", {
    id: uuid("id").defaultRandom().primaryKey(),
    businessId: uuid("business_id")
        .notNull()
        .references(() => businesses.id, { onDelete: "cascade" }),
    staffUserId: uuid("staff_user_id").references(() => users.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    reason: text("reason"),
});
export const customers = pgTable("customers", {
    id: uuid("id").defaultRandom().primaryKey(),
    businessId: uuid("business_id")
        .notNull()
        .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const bookings = pgTable("bookings", {
    id: uuid("id").defaultRandom().primaryKey(),
    businessId: uuid("business_id")
        .notNull()
        .references(() => businesses.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
        .notNull()
        .references(() => services.id, { onDelete: "restrict" }),
    staffUserId: uuid("staff_user_id")
        .notNull()
        .references(() => users.id, { onDelete: "restrict" }),
    customerId: uuid("customer_id")
        .notNull()
        .references(() => customers.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: text("status").notNull().default("held"), // held | confirmed | cancelled | completed | no_show | expired
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
    cancelToken: text("cancel_token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const payments = pgTable("payments", {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
        .notNull()
        .references(() => bookings.id, { onDelete: "cascade" }),
    razorpayOrderId: text("razorpay_order_id").notNull().unique(),
    razorpayPaymentId: text("razorpay_payment_id").unique(),
    amountPaise: integer("amount_paise").notNull(),
    status: text("status").notNull().default("created"), // created | captured | failed
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const webhookEvents = pgTable("webhook_events", {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: text("provider").notNull(), // "razorpay"
    eventId: text("event_id").notNull(),
    payload: jsonb("payload").notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("webhook_provider_event_idx").on(table.provider, table.eventId)]);
