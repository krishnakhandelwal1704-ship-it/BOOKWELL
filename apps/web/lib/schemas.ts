import { z } from "zod";

export const createServiceSchema = z.object({
  name: z.string().min(2, "Service name must be at least 2 characters"),
  description: z.string().min(5, "Short description is required"),
  category: z.string().min(2, "Category is required"),
  durationMin: z.coerce.number().min(15).max(240),
  bufferMin: z.coerce.number().min(0).max(60),
  priceInr: z.coerce.number().min(0, "Price cannot be negative"),
});

export const inviteStaffSchema = z.object({
  name: z.string().min(2, "Staff name is required"),
  email: z.string().email("Enter a valid email address"),
  roleTitle: z.string().min(2, "Role title is required"),
  serviceIds: z.array(z.string()).min(1, "Assign at least one service"),
});

export const customerBookingSchema = z.object({
  customerName: z.string().min(2, "Full name is required"),
  customerEmail: z.string().email("Valid email required for confirmation"),
  customerPhone: z.string().min(10, "Valid 10-digit Indian phone number required"),
});

export const timeOffSchema = z.object({
  title: z.string().min(2, "Reason is required"),
  date: z.string().min(10, "Select a date"),
  startTime: z.string().min(4),
  endTime: z.string().min(4),
});
