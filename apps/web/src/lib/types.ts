export type Role = "owner" | "staff" | "customer";

export type BookingStatus =
  | "held"
  | "confirmed"
  | "completed"
  | "no_show"
  | "cancelled"
  | "expired";

export interface Business {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  address: string;
  timezone: string;
  cancelCutoffMinutes: number;
}

export interface Service {
  id: string;
  businessId: string;
  name: string;
  description: string;
  category: string;
  durationMin: number;
  bufferMin: number;
  pricePaise: number;
  isActive: boolean;
}

export interface StaffMember {
  id: string;
  businessId: string;
  name: string;
  email: string;
  roleTitle: string;
  serviceIds: string[];
  inviteStatus: "active" | "invited";
  inviteExpiresAt?: string;
}

export interface WorkingHour {
  weekday: number;
  dayName: string;
  isOpen: boolean;
  startTime: string;
  endTime: string;
}

export interface TimeOff {
  id: string;
  businessId: string;
  staffId: string | null;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface Booking {
  id: string;
  businessId: string;
  serviceId: string;
  staffId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  date: string;
  startTime: string;
  endTime: string;
  amountPaise: number;
  status: BookingStatus;
  holdExpiresAt?: number;
  cancelToken: string;
  cancelReason?: string;
  razorpayPaymentId?: string;
}

export interface AuthSession {
  role: Role;
  userId: string;
  name: string;
  email: string;
  staffId?: string;
}
