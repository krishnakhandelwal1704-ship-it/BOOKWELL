import { Queue } from "bullmq";
import { Redis } from "ioredis";

const BOOKING_QUEUE_NAME = "bookwell-booking-jobs";
let redis: Redis | undefined;
let bookingQueue: Queue | undefined;

function getBookingQueue(): Queue {
  redis ??= new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
    maxRetriesPerRequest: null,
  });
  bookingQueue ??= new Queue(BOOKING_QUEUE_NAME, {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: true,
      removeOnFail: 100,
    },
  });
  return bookingQueue;
}

export async function enqueueHoldExpiryJob(bookingId: string, delayMs: number) {
  await getBookingQueue().add(
    "expire-hold",
    { bookingId },
    {
      jobId: `expire-hold-${bookingId}`,
      delay: Math.max(0, delayMs),
    }
  );
}
