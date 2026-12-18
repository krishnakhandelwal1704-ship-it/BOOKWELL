import { Queue } from "bullmq";
import { redis } from "../lib/redis.js";

export const BOOKING_QUEUE_NAME = "bookwell-booking-jobs";

export const bookingQueue = new Queue(BOOKING_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: true,
    removeOnFail: 100,
  },
});

export async function enqueueHoldExpiryJob(bookingId: string, delayMs: number) {
  await bookingQueue.add(
    "expire-hold",
    { bookingId },
    {
      jobId: `expire-hold-${bookingId}`,
      delay: Math.max(0, delayMs),
    }
  );
}
