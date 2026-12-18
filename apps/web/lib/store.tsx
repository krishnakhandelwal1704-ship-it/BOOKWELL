"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import {
  AuthSession,
  Booking,
  Business,
  Role,
  Service,
  StaffMember,
  TimeOff,
  WorkingHour,
} from "./types";

const INITIAL_BUSINESS: Business = {
  id: "biz_aura_01",
  name: "Aura Wellness & Salon Studio",
  slug: "aura-wellness-studio",
  tagline: "Precision grooming, holistic therapies & clinical skin care in Bengaluru.",
  address: "100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
  timezone: "Asia/Kolkata",
  cancelCutoffMinutes: 240,
};

const INITIAL_SERVICES: Service[] = [
  {
    id: "srv_1",
    businessId: "biz_aura_01",
    name: "Signature Botanical Facial",
    description: "60-minute deep hydration therapy with cold-pressed saffron and vetiver extracts.",
    category: "Skin & Aesthetics",
    durationMin: 60,
    bufferMin: 15,
    pricePaise: 249900,
    isActive: true,
  },
  {
    id: "srv_2",
    businessId: "biz_aura_01",
    name: "Executive Precision Haircut & Styling",
    description: "Bespoke consultation, scalp detox wash, precision scissor cut, and finish.",
    category: "Hair Studio",
    durationMin: 45,
    bufferMin: 15,
    pricePaise: 119900,
    isActive: true,
  },
  {
    id: "srv_3",
    businessId: "biz_aura_01",
    name: "Ayurvedic Deep-Tissue Abhyanga",
    description: "75-minute warm medicated oil massage to release muscular tension.",
    category: "Body Therapy",
    durationMin: 75,
    bufferMin: 15,
    pricePaise: 320000,
    isActive: true,
  },
];

const INITIAL_STAFF: StaffMember[] = [
  {
    id: "stf_1",
    businessId: "biz_aura_01",
    name: "Rohan Verma",
    email: "rohan@aurawellness.in",
    roleTitle: "Creative Hair Director",
    serviceIds: ["srv_2"],
    inviteStatus: "active",
  },
  {
    id: "stf_2",
    businessId: "biz_aura_01",
    name: "Priya Nair",
    email: "priya@aurawellness.in",
    roleTitle: "Lead Aesthetician & Therapist",
    serviceIds: ["srv_1", "srv_3"],
    inviteStatus: "active",
  },
];

const INITIAL_HOURS: WorkingHour[] = [
  { weekday: 0, dayName: "Sunday", isOpen: false, startTime: "10:00", endTime: "18:00" },
  { weekday: 1, dayName: "Monday", isOpen: true, startTime: "10:00", endTime: "19:00" },
  { weekday: 2, dayName: "Tuesday", isOpen: true, startTime: "10:00", endTime: "19:00" },
  { weekday: 3, dayName: "Wednesday", isOpen: true, startTime: "10:00", endTime: "19:00" },
  { weekday: 4, dayName: "Thursday", isOpen: true, startTime: "10:00", endTime: "20:00" },
  { weekday: 5, dayName: "Friday", isOpen: true, startTime: "10:00", endTime: "20:00" },
  { weekday: 6, dayName: "Saturday", isOpen: true, startTime: "09:30", endTime: "20:00" },
];

const TODAY = new Date().toISOString().split("T")[0];

const INITIAL_BOOKINGS: Booking[] = [
  {
    id: "bk_101",
    businessId: "biz_aura_01",
    serviceId: "srv_1",
    staffId: "stf_2",
    customerName: "Ananya Sharma",
    customerEmail: "ananya.sharma@gmail.com",
    customerPhone: "+91 98450 11223",
    date: TODAY,
    startTime: "11:00",
    endTime: "12:00",
    amountPaise: 249900,
    status: "confirmed",
    cancelToken: "tok_ananya_101",
    razorpayPaymentId: "pay_P9xK29LmQ81",
  },
  {
    id: "bk_102",
    businessId: "biz_aura_01",
    serviceId: "srv_2",
    staffId: "stf_1",
    customerName: "Vikramaditya Menon",
    customerEmail: "vikram.menon@outlook.in",
    customerPhone: "+91 99001 44556",
    date: TODAY,
    startTime: "14:00",
    endTime: "14:45",
    amountPaise: 119900,
    status: "confirmed",
    cancelToken: "tok_vikram_102",
    razorpayPaymentId: "pay_P9xL88ZnR02",
  },
];


export interface StaffInviteItem {
  id: string;
  businessId?: string;
  email: string;
  name?: string;
  serviceIds: string[];
  status?: "pending" | "accepted" | "expired";
  createdAt?: string;
  expiresAt?: string;
}

export interface TimeOffBlock {
  id: string;
  businessId?: string;
  staffId?: string | null;
  title?: string;
  startsAt?: string;
  endsAt?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  reason?: string;
}

export interface DirectMessageItem {
  id: string;
  businessId?: string;
  senderRole: "owner" | "staff";
  senderName: string;
  recipientEmail?: string;
  targetStaffId?: string;
  body: string;
  replyEta?: string;
  createdAt: string;
}

interface BookwellContextType {
  auraStaffRoster?: Array<Record<string, unknown>>;
  toggleStaffBusyStatus?: (staffId: string, busy?: boolean, freeAfter?: string) => void;
  session: AuthSession | null;
  loginAs: (role: Role, staffId?: string) => void;
  logout: () => void;
  business: Business;
  updateBusiness: (patch: Partial<Business>) => void;
  staffInvites: StaffInviteItem[];
  inviteStaffMember: (input: { email: string; name?: string; serviceIds: string[] }) => void;
  acceptStaffInvite: (inviteId: string, password: string, name?: string) => boolean;
  timeOffBlocks: TimeOffBlock[];
  addTimeOffBlock: (input: { staffId?: string | null; startsAt: string; endsAt: string; reason: string }) => void;
  updateBookingStatus: (bookingId: string, status: string, cancelReason?: string) => void;
  messages: DirectMessageItem[];
  sendDirectMessage: (input: { senderRole: "owner" | "staff"; senderName: string; recipientEmail?: string; body: string }) => void;
  registeredBusinesses: Business[];
  switchBusiness: (slug: string) => void;
  createNewWorkspace: (input: {
    name: string;
    slug: string;
    timezone: string;
    staffCount: number;
    staffMembers: Array<{ name: string; role: string; email?: string }>;
    services: Array<{ name: string; durationMin: number; bufferMin?: number; priceRupees: number }>;
    startTime: string;
    endTime: string;
  }) => void;
  services: Service[];
  addService: (srv: Omit<Service, "id" | "businessId" | "isActive">) => void;
  toggleServiceActive: (id: string) => void;
  staff: StaffMember[];
  inviteStaff: (member: Omit<StaffMember, "id" | "businessId" | "inviteStatus">) => void;
  workingHours: WorkingHour[];
  updateWorkingHour: (weekday: number, patch: Partial<WorkingHour>) => void;
  timeOffs: TimeOff[];
  addTimeOff: (item: Omit<TimeOff, "id" | "businessId">) => void;
  bookings: Booking[];
  createHeldBooking: (
    data: Omit<Booking, "id" | "businessId" | "status" | "cancelToken" | "holdExpiresAt">
  ) => Booking;
  confirmBookingPayment: (bookingId: string, razorpayPaymentId: string) => void;
  getAvailableSlots: (serviceId: string, date: string, staffId?: string) => { time: string; staffId: string }[];
}

const BookwellContext = createContext<BookwellContextType | null>(null);

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60).toString().padStart(2, "0");
  const m = (mins % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export function BookwellProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>({
    role: "owner",
    userId: "usr_owner_1",
    name: "Aditya Pareek",
    email: "aditya@aurawellness.in",
  });
  const [business, setBusiness] = useState<Business>(INITIAL_BUSINESS);
  const [registeredBusinesses, setRegisteredBusinesses] = useState<Business[]>(() => {
    const defaults: Business[] = [
      INITIAL_BUSINESS,
      {
        ...INITIAL_BUSINESS,
        id: "biz-verve-clinic",
        name: "Verve Dental & Skin Clinic",
        slug: "verve-dental-clinic",
        tagline: "Preventive dental care, laser aesthetics & calm consults.",
        address: "24 MG Road, Indiranagar, Bengaluru 560038",
        timezone: "Asia/Kolkata",
        cancelCutoffMinutes: 360,
      },
      {
        ...INITIAL_BUSINESS,
        id: "biz-kora-grooming",
        name: "Kora Men's Grooming Lounge",
        slug: "kora-grooming-lounge",
        tagline: "Precision haircuts, beard rituals & express studio slots.",
        address: "12 Linking Road, Bandra West, Mumbai 400050",
        timezone: "Asia/Kolkata",
        cancelCutoffMinutes: 180,
      },
    ];
    if (typeof window === "undefined") return defaults;
    try {
      const merged = new Map<string, Business>();
      for (const d of defaults) merged.set(d.slug.toLowerCase(), d);
      const savedListRaw = window.localStorage.getItem("bw_registered_businesses_v1");
      if (savedListRaw) {
        const parsed = JSON.parse(savedListRaw);
        if (Array.isArray(parsed)) {
          for (const b of parsed) {
            if (b && typeof b.slug === "string" && b.slug.trim()) {
              merged.set(b.slug.trim().toLowerCase(), b);
            }
          }
        }
      }
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith("bw_ws_snap_v1_")) {
          const snapRaw = window.localStorage.getItem(key);
          if (snapRaw) {
            const snap = JSON.parse(snapRaw);
            const snapBiz = snap?.business;
            if (snapBiz && typeof snapBiz.slug === "string" && snapBiz.slug.trim()) {
              merged.set(snapBiz.slug.trim().toLowerCase(), snapBiz);
            }
          }
        }
      }
      return Array.from(merged.values());
    } catch {
      return defaults;
    }
  });
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [workingHours, setWorkingHours] = useState<WorkingHour[]>(INITIAL_HOURS);
  const [timeOffs, setTimeOffs] = useState<TimeOff[]>([
    {
      id: "to_1",
      businessId: "biz_aura_01",
      staffId: null,
      title: "Republic Day Holiday",
      date: "2027-01-26",
      startTime: "00:00",
      endTime: "23:59",
    },
  ]);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setBookings((prev) =>
        prev.map((b) =>
          b.status === "held" && b.holdExpiresAt && b.holdExpiresAt < now
            ? { ...b, status: "expired" }
            : b
        )
      );
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const loginAs = (role: Role, staffId?: string) => {
    if (role === "owner") {
      setSession({
        role: "owner",
        userId: "usr_owner_1",
        name: "Aditya Pareek",
        email: "aditya@aurawellness.in",
      });
    } else if (role === "staff") {
      const chosen = staff.find((s) => s.id === staffId) || staff[0];
      setSession({
        role: "staff",
        userId: `usr_${chosen.id}`,
        name: chosen.name,
        email: chosen.email,
        staffId: chosen.id,
      });
    } else {
      setSession({
        role: "customer",
        userId: "usr_guest",
        name: "Guest Customer",
        email: "guest@bookwell.app",
      });
    }
  };

  const logout = () => setSession(null);

  const updateBusiness = (patch: Partial<Business>) =>
    setBusiness((prev) => ({ ...prev, ...patch }));

  const addService = (srv: Omit<Service, "id" | "businessId" | "isActive">) => {
    const newSrv: Service = {
      ...srv,
      id: `srv_${Date.now()}`,
      businessId: business.id,
      isActive: true,
    };
    setServices((prev) => [newSrv, ...prev]);
    setStaff((prev) =>
      prev.map((st, idx) =>
        idx === 0 ? { ...st, serviceIds: [...st.serviceIds, newSrv.id] } : st
      )
    );
  };

  const toggleServiceActive = (id: string) =>
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s))
    );

  const inviteStaff = (member: Omit<StaffMember, "id" | "businessId" | "inviteStatus">) => {
    const newMember: StaffMember = {
      ...member,
      id: `stf_${Date.now()}`,
      businessId: business.id,
      inviteStatus: "active",
      inviteExpiresAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
    };
    setStaff((prev) => [...prev, newMember]);
  };

  const updateWorkingHour = (weekday: number, patch: Partial<WorkingHour>) =>
    setWorkingHours((prev) =>
      prev.map((wh) => (wh.weekday === weekday ? { ...wh, ...patch } : wh))
    );

  const addTimeOff = (item: Omit<TimeOff, "id" | "businessId">) =>
    setTimeOffs((prev) => [
      { ...item, id: `to_${Date.now()}`, businessId: business.id },
      ...prev,
    ]);

  const createHeldBooking = (
    data: Omit<Booking, "id" | "businessId" | "status" | "cancelToken" | "holdExpiresAt">
  ): Booking => {
    const created: Booking = {
      ...data,
      id: `bk_${Math.floor(100 + Math.random() * 900)}`,
      businessId: business.id,
      status: "held",
      holdExpiresAt: Date.now() + 10 * 60 * 1000,
      cancelToken: `tok_${Math.random().toString(36).slice(2, 10)}`,
    };
    setBookings((prev) => [created, ...prev]);
    return created;
  };

  const confirmBookingPayment = (bookingId: string, razorpayPaymentId: string) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? { ...b, status: "confirmed", razorpayPaymentId, holdExpiresAt: undefined }
          : b
      )
    );
  };

  const updateBookingStatus = (
    bookingId: string,
    status: Booking["status"],
    cancelReason?: string
  ) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, status, cancelReason: cancelReason || b.cancelReason } : b
      )
    );
  };

  const getAvailableSlots = (serviceId: string, date: string, preferredStaffId?: string) => {
    const service = services.find((s) => s.id === serviceId);
    if (!service) return [];

    const dayIdx = new Date(`${date}T00:00:00`).getDay();
    const hours = workingHours.find((w) => w.weekday === dayIdx);
    if (!hours || !hours.isOpen) return [];

    const bizHoliday = timeOffs.find((t) => t.date === date && t.staffId === null);
    if (bizHoliday) return [];

    const eligibleStaff = staff.filter(
      (s) =>
        s.serviceIds.includes(serviceId) &&
        (!preferredStaffId || preferredStaffId === "any" || s.id === preferredStaffId)
    );
    if (eligibleStaff.length === 0) return [];

    const startMins = timeToMinutes(hours.startTime);
    const endMins = timeToMinutes(hours.endTime);
    const totalBlock = service.durationMin + service.bufferMin;
    const slots: { time: string; staffId: string }[] = [];

    for (let cursor = startMins; cursor + service.durationMin <= endMins; cursor += 30) {
      const slotEndWithBuffer = cursor + totalBlock;

      for (const member of eligibleStaff) {
        const onLeave = timeOffs.some((t) => {
          if (t.date !== date || t.staffId !== member.id) return false;
          const tStart = timeToMinutes(t.startTime);
          const tEnd = timeToMinutes(t.endTime);
          return cursor < tEnd && slotEndWithBuffer > tStart;
        });
        if (onLeave) continue;

        const hasConflict = bookings.some((b) => {
          if (b.date !== date || b.staffId !== member.id) return false;
          if (!["held", "confirmed"].includes(b.status)) return false;
          const bSrv = services.find((s) => s.id === b.serviceId);
          const bStart = timeToMinutes(b.startTime);
          const bEnd = timeToMinutes(b.endTime) + (bSrv?.bufferMin || 0);
          return cursor < bEnd && slotEndWithBuffer > bStart;
        });

        if (!hasConflict) {
          slots.push({ time: minutesToTime(cursor), staffId: member.id });
          break;
        }
      }
    }

    return slots;
  };


  const saveWorkspaceSnapshot = (
    targetSlug: string,
    snap: {
      business: Business;
      services: Service[];
      staff: StaffMember[];
      workingHours: WorkingHour[];
      bookings: Booking[];
    }
  ) => {
    if (typeof window === "undefined" || !targetSlug) return;
    try {
      window.localStorage.setItem(`bw_ws_snap_v1_${targetSlug}`, JSON.stringify(snap));
    } catch {}
  };

  const switchBusiness = (slug: string) => {
    const clean = slug.trim().toLowerCase();
    const matched = registeredBusinesses.find((item) => item.slug.toLowerCase() === clean);
    if (!matched) return;

    // Save current workspace snapshot before switching
    saveWorkspaceSnapshot(business.slug, {
      business,
      services,
      staff,
      workingHours,
      bookings,
    });

    setBusiness(matched);
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(`bw_ws_snap_v1_${matched.slug}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.services)) setServices(parsed.services);
          if (Array.isArray(parsed.staff)) setStaff(parsed.staff);
          if (Array.isArray(parsed.workingHours)) setWorkingHours(parsed.workingHours);
          if (Array.isArray(parsed.bookings)) setBookings(parsed.bookings);
        }
      } catch {}
    }
  };

  const createNewWorkspace = (input: {
    name: string;
    slug: string;
    timezone: string;
    staffCount: number;
    staffMembers: Array<{ name: string; role: string; email?: string }>;
    services: Array<{ name: string; durationMin: number; bufferMin?: number; priceRupees: number }>;
    startTime: string;
    endTime: string;
  }) => {
    saveWorkspaceSnapshot(business.slug, {
      business,
      services,
      staff,
      workingHours,
      bookings,
    });

    const cleanSlug =
      input.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "") || `workspace-${Date.now()}`;
    const bizId = `biz_${cleanSlug.replace(/-/g, "_")}_${Date.now().toString(36)}`;

    const freshBusiness: Business = {
      ...business,
      id: bizId,
      name: input.name.trim(),
      slug: cleanSlug,
      tagline: `${input.name.trim()} — Fresh workspace & instant booking.`,
      timezone: input.timezone || "Asia/Kolkata",
    };

    const freshServices: Service[] = input.services
      .filter((s) => s.name.trim().length > 0)
      .map((s, idx) => ({
        id: `srv_${bizId}_${idx + 1}`,
        businessId: bizId,
        name: s.name.trim(),
        description: `${s.name.trim()} session at ${input.name.trim()}`,
        category: "General",
        durationMin: Math.max(15, Number(s.durationMin) || 45),
        bufferMin: Math.max(0, Number(s.bufferMin) || 10),
        pricePaise: Math.max(0, Math.round((Number(s.priceRupees) || 0) * 100)),
        isActive: true,
      }));

    const targetCount = Math.max(0, Math.min(20, Number(input.staffCount) || 0));
    const freshStaff: StaffMember[] = Array.from({ length: targetCount }, (_, idx) => {
      const provided = input.staffMembers[idx];
      const memberName = (provided?.name || "").trim() || `Staff Member ${idx + 1}`;
      const memberRole = (provided?.role || "").trim() || "Specialist";
      const slugPart = memberName.toLowerCase().replace(/[^a-z0-9]+/g, ".") || `staff${idx + 1}`;
      return {
        id: `stf_${bizId}_${idx + 1}`,
        businessId: bizId,
        name: memberName,
        role: memberRole,
        roleTitle: memberRole,
        email: (provided?.email || "").trim() || `${slugPart}@${cleanSlug}.local`,
        phone: "",
        inviteStatus: "active",
        serviceIds: freshServices.map((s) => s.id),
      };
    });

    const startT = input.startTime || "09:00";
    const endT = input.endTime || "18:00";
    const freshHours: WorkingHour[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      id: `wh_${bizId}_${weekday}`,
      businessId: bizId,
      weekday,
      dayName: ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][weekday],
      startTime: startT,
      endTime: endT,
      isOpen: weekday !== 0,
      isClosed: weekday === 0,
    }));
    setRegisteredBusinesses((prev) => {
      const filtered = prev.filter((item) => item.slug.toLowerCase() !== cleanSlug);
      const nextList = [freshBusiness, ...filtered];
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem("bw_registered_businesses_v1", JSON.stringify(nextList));
        } catch {}
      }
      return nextList;
    });

    setBusiness(freshBusiness);
    setServices(freshServices);
    setStaff(freshStaff);
    setWorkingHours(freshHours);
    setBookings([]);

    saveWorkspaceSnapshot(cleanSlug, {
      business: freshBusiness,
      services: freshServices,
      staff: freshStaff,
      workingHours: freshHours,
      bookings: [],
    });
  };

  const [staffInvites, setStaffInvites] = useState<StaffInviteItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem(`bw_staff_invites_v1_${business?.slug || business?.id || "default"}`);
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return [
      {
        id: "inv-demo-1",
        businessId: business.id,
        email: "meera.staff@bookwell.in",
        name: "Meera Nair",
        serviceIds: [],
        status: "pending",
        expiresAt: "2026-12-12T00:00:00.000Z",
      },
    ];
  });

  const [timeOffBlocks, setTimeOffBlocks] = useState<TimeOffBlock[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem("bw_time_off_v1");
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  const [messages, setMessages] = useState<DirectMessageItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem("bw_messages_v1");
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return [
      {
        id: "msg-init-1",
        businessId: business.id,
        senderRole: "owner",
        senderName: "Studio Owner",
        body: "Welcome to Bookwell. Accept your invite to activate your schedule and mark completed or no-show sessions.",
        createdAt: "2026-12-10T00:00:00.000Z",
      },
    ];
  });

  const inviteStaffMember = ({
    email,
    name,
    serviceIds,
  }: {
    email: string;
    name?: string;
    serviceIds: string[];
  }) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;
    const newInvite: StaffInviteItem = {
      id: "inv-" + Date.now(),
      businessId: business.id,
      email: cleanEmail,
      name: (name || cleanEmail.split("@")[0] || "Staff Member").trim(),
      serviceIds,
      status: "pending",
      expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    };
    setStaffInvites((prev) => [newInvite, ...prev]);
  };

  const acceptStaffInvite = (inviteId: string, password: string, name?: string) => {
    if (!password || password.trim().length < 6) return false;
    const target = staffInvites.find((inv) => inv.id === inviteId);
    if (!target || target.status !== "pending") return false;
    if (new Date(target.expiresAt || 0).getTime() < Date.now()) {
      setStaffInvites((prev) =>
        prev.map((inv) => (inv.id === inviteId ? { ...inv, status: "expired" } : inv))
      );
      return false;
    }

    const displayName = (name || target.name || target.email.split("@")[0]).trim();
    const newStaffId = "staff-" + Date.now();

    setStaffInvites((prev) =>
      prev.map((inv) => (inv.id === inviteId ? { ...inv, status: "accepted" } : inv))
    );

    if (typeof setStaff === "function") {
      setStaff((prev: StaffMember[]) => [
        ...prev,
        {
          id: newStaffId,
          businessId: String(business?.id || ""),
          name: displayName,
          email: target.email,
          role: "Specialist",
          roleTitle: "Staff Member",
          inviteStatus: "active",
          active: true,
          serviceIds: target.serviceIds,
        } as StaffMember,
      ]);
    }

    if (typeof loginAs === "function") {
      loginAs("staff", newStaffId);
    }
    return true;
  };

  const addTimeOffBlock = ({
    staffId,
    startsAt,
    endsAt,
    reason,
  }: {
    staffId?: string | null;
    startsAt: string;
    endsAt: string;
    reason: string;
  }) => {
    setTimeOffBlocks((prev) => [
      {
        id: "toff-" + Date.now(),
        businessId: business.id,
        staffId: staffId ?? null,
        startsAt,
        endsAt,
        reason: reason.trim() || "Time off",
      },
      ...prev,
    ]);
  };


  const sendDirectMessage = ({
    senderRole,
    senderName,
    recipientEmail,
    body,
  }: {
    senderRole: "owner" | "staff";
    senderName: string;
    recipientEmail?: string;
    body: string;
  }) => {
    const cleanBody = body.trim();
    if (!cleanBody) return;
    setMessages((prev) => [
      ...prev,
      {
        id: "msg-" + Date.now(),
        businessId: business.id,
        senderRole,
        senderName,
        recipientEmail: recipientEmail?.trim().toLowerCase(),
        body: cleanBody,
        createdAt: "2026-12-10T00:00:00.000Z",
      },
    ]);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(`bw_staff_invites_v1_${business?.slug || business?.id || "default"}`, JSON.stringify(staffInvites));
      window.localStorage.setItem("bw_time_off_v1", JSON.stringify(timeOffBlocks));
      window.localStorage.setItem("bw_messages_v1", JSON.stringify(messages));
    } catch {}
  }, [staffInvites, timeOffBlocks, messages, business?.id, business?.slug]);

  return (
    <BookwellContext.Provider
      value={{
        session,
        loginAs,
        logout,
        business,
        updateBusiness,
        registeredBusinesses,
        switchBusiness,
        createNewWorkspace,
        staffInvites,
        inviteStaffMember,
        acceptStaffInvite,
        timeOffBlocks,
        addTimeOffBlock,
        updateBookingStatus: updateBookingStatus as BookwellContextType["updateBookingStatus"],
        messages,
        sendDirectMessage,
        services,
        addService,
        toggleServiceActive,
        staff,
        inviteStaff,
        workingHours,
        updateWorkingHour,
        timeOffs,
        addTimeOff,
        bookings,
        createHeldBooking,
        confirmBookingPayment,
        getAvailableSlots,
      }}
    >
      {children}
    </BookwellContext.Provider>
  );
}

export function useBookwell() {
  const ctx = useContext(BookwellContext);
  if (!ctx) throw new Error("useBookwell must be used inside BookwellProvider");
  return ctx;
}

export function formatINR(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}
