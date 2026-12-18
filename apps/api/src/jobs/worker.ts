import "dotenv/config";
import { Worker } from "bullmq";
import { and, eq, lte } from "drizzle-orm";
import { redis } from "../lib/redis.js";
import { db } from "../lib/db.js";
import { bookings } from "../db/schema.js";
import { BOOKING_QUEUE_NAME } from "./queue.js";

export const bookingWorker = new Worker(
  BOOKING_QUEUE_NAME,
  async (job) => {
    if (job.name === "expire-hold") {
      const bookingId = String(job.data?.bookingId || "");
      if (!bookingId) return;

      await db
        .update(bookings)
        .set({ status: "expired", holdExpiresAt: null })
        .where(
          and(
            eq(bookings.id, bookingId),
            eq(bookings.status, "held"),
            lte(bookings.holdExpiresAt, new Date())
          )
        );
    }
  },
  { connection: redis }
);

bookingWorker.on("failed", (job, err) => {
  console.error(`Booking job ${job?.id} failed:`, err);
});
