"use client";

import NightLightsBackground from "@/components/NightLightsBackground";
import { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useBookwell } from "@/lib/store";
import { RazorpayCheckoutScript } from "@/components/RazorpayCheckoutScript";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Trash2,
  XCircle,
} from "lucide-react";

interface ServiceItem {
  id: string;
  name: string;
  category?: string;
  description?: string;
  durationMin?: number;
  bufferMin?: number;
  pricePaise?: number;
}

interface StaffItem {
  id: string;
  name: string;
  specialty?: string;
  roleTitle?: string;
  role?: string;
  rating?: string;
  isBusy?: boolean;
  busyUntil?: string;
}

interface BookingRecord {
  id: string;
  bookingCode?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  serviceId?: string;
  serviceName?: string;
  staffId?: string;
  staffName?: string;
  date?: string;
  time?: string;
  amountPaise?: number;
  status?: string;
}

interface WorkspaceSnapshot {
  business?: {
    id?: string;
    name?: string;
    slug?: string;
    tagline?: string;
    address?: string;
    timezone?: string;
    cancelCutoffHours?: number;
    cancelCutoffMinutes?: number;
  };
  services?: ServiceItem[];
  staff?: StaffItem[];
  bookings?: BookingRecord[];
}

const LOCAL_BOOKINGS_KEY = "bw_customer_bookings_v1";

const AURA_SERVICES: ServiceItem[] = [
  {
    id: "s-1",
    name: "Signature Botanical Facial",
    category: "Skin & Facials",
    description: "Deep pore botanical cleanse, lymphatic massage, and hydrating barrier mask.",
    bufferMin: 15,
    pricePaise: 249900,
  },
  {
    id: "s-2",
    name: "Executive Precision Haircut & Styling",
    category: "Hair & Styling",
    description: "Consultation, scalp wash, tailored precision cut, and blow-dry finish.",
    bufferMin: 15,
    pricePaise: 119900,
  },
  {
    id: "s-3",
    name: "Ayurvedic Deep-Tissue Abhyanga",
    category: "Spa & Therapy",
    description: "Warm herbal oil full-body therapy to release muscle tension and restore calm.",
    bufferMin: 15,
    pricePaise: 320000,
  },
];

const AURA_STAFF: StaffItem[] = [
  {
    id: "st-1",
    name: "Ananya Verma",
    specialty: "Skin & Hydra Facials",
    roleTitle: "Senior Aesthetician",
    rating: "4.9",
    isBusy: true,
    busyUntil: "04:30 PM",
  },
  {
    id: "st-2",
    name: "Rohan Mehta",
    specialty: "Hair Styling & Keratin",
    roleTitle: "Creative Director",
    rating: "4.8",
    isBusy: false,
  },
  {
    id: "st-3",
    name: "Meera Nair",
    specialty: "Aromatherapy & Spa",
    roleTitle: "Lead Wellness Therapist",
    rating: "5.0",
    isBusy: true,
    busyUntil: "05:00 PM",
  },
];

const TIME_SLOTS = [
  "10:00 AM",
  "11:30 AM",
  "01:00 PM",
  "02:30 PM",
  "04:00 PM",
  "05:30 PM",
  "07:00 PM",
];

function humanizeSlug(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function buildWorkspaceFallbackData(slug: string, displayName: string) {
  const cleanSlug = slug.trim().toLowerCase();
  if (cleanSlug === "aura-wellness-studio") {
    return {
      services: AURA_SERVICES,
      staff: AURA_STAFF,
      address: "C-Scheme, Jaipur · Open till 8:30 PM",
      tagline: "Instant slot confirmation & flexible rescheduling",
    };
  }

  const isCoachingOrTutor =
    cleanSlug.includes("tutor") ||
    cleanSlug.includes("coaching") ||
    cleanSlug.includes("academy") ||
    cleanSlug.includes("classes") ||
    displayName.toLowerCase().includes("tutor") ||
    displayName.toLowerCase().includes("coaching");

  if (isCoachingOrTutor) {
    return {
      services: [
        {
          id: `srv_${cleanSlug}_1`,
          name: "1-on-1 Concept & Doubt Session",
          category: "Sessions",
          description: `Focused one-on-one mentoring & problem solving with ${displayName}.`,
          bufferMin: 10,
          pricePaise: 79900,
        },
        {
          id: `srv_${cleanSlug}_2`,
          name: "Weekly Test Review & Strategy",
          category: "Mentorship",
          description: `Detailed performance review, topic roadmap, and practice guidance.`,
          bufferMin: 10,
          pricePaise: 59900,
        },
      ],
      staff: [
        {
          id: `stf_${cleanSlug}_1`,
          name: `${displayName} Lead Mentor`,
          specialty: "Core Subject Mastery & Doubt Solving",
          roleTitle: "Senior Mentor",
          rating: "4.9",
          isBusy: false,
        },
        {
          id: `stf_${cleanSlug}_2`,
          name: "Academic Specialist",
          specialty: "Exam Practice & Concept Revision",
          roleTitle: "Subject Specialist",
          rating: "4.8",
          isBusy: false,
        },
      ],
      address: `${displayName} · Scheduled Slots Available`,
      tagline: `${displayName} · Verified tutors, specialities & instant slot booking`,
    };
  }

  return {
    services: [
      {
        id: `srv_${cleanSlug}_1`,
        name: `${displayName} Standard Session`,
        category: "Appointments",
        description: `Dedicated appointment slot with ${displayName}.`,
        bufferMin: 10,
        pricePaise: 99900,
      },
      {
        id: `srv_${cleanSlug}_2`,
        name: `${displayName} Extended Consultation`,
        category: "Consultations",
        description: `In-depth session tailored to your requirements at ${displayName}.`,
        bufferMin: 15,
        pricePaise: 149900,
      },
    ],
    staff: [
      {
        id: `stf_${cleanSlug}_1`,
        name: `${displayName} Specialist`,
        specialty: `${displayName} Core Services`,
        roleTitle: "Lead Specialist",
        rating: "4.9",
        isBusy: false,
      },
    ],
    address: `${displayName} · Instant Slot Booking`,
    tagline: `${displayName} · Dedicated specialists & instant slot confirmation`,
  };
}

function BookingPortalContent({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const rawSlug = resolvedParams?.slug || "aura-wellness-studio";
  const slug = rawSlug.trim().toLowerCase();

  const ctx = useBookwell() as unknown as {
    business?: {
      id?: string;
      name: string;
      slug?: string;
      tagline?: string;
      address?: string;
      timezone: string;
      cancelCutoffHours?: number;
      cancelCutoffMinutes?: number;
    };
    registeredBusinesses?: Array<{
      id?: string;
      name: string;
      slug: string;
      tagline?: string;
      address?: string;
      timezone?: string;
      cancelCutoffMinutes?: number;
    }>;
    services?: ServiceItem[];
    staff?: StaffItem[];
    auraStaffRoster?: StaffItem[];
    bookings?: BookingRecord[];
    createBooking?: (payload: Record<string, unknown>) => void;
    addBooking?: (payload: Record<string, unknown>) => void;
    bookSlot?: (payload: Record<string, unknown>) => void;
    cancelBooking?: (bookingId: string, reason?: string) => void;
  };

  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(`bw_ws_snap_v1_${slug}`);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkspaceSnapshot;
        setSnapshot(parsed);
      } else {
        setSnapshot(null);
      }
    } catch {
      setSnapshot(null);
    }
  }, [slug]);

  const registeredMatch = useMemo(() => {
    const list = Array.isArray(ctx.registeredBusinesses) ? ctx.registeredBusinesses : [];
    return list.find((b) => (b.slug || "").trim().toLowerCase() === slug) || null;
  }, [ctx.registeredBusinesses, slug]);

  const isCurrentCtxBusiness = (ctx.business?.slug || "").trim().toLowerCase() === slug;

  const businessName =
    snapshot?.business?.name ||
    registeredMatch?.name ||
    (isCurrentCtxBusiness ? ctx.business?.name : undefined) ||
    humanizeSlug(slug);

  const fallbackPack = useMemo(
    () => buildWorkspaceFallbackData(slug, businessName),
    [slug, businessName]
  );

  const services = useMemo<ServiceItem[]>(() => {
    if (snapshot?.services && snapshot.services.length > 0) {
      return snapshot.services;
    }
    if (isCurrentCtxBusiness && ctx.services && ctx.services.length > 0) {
      return ctx.services;
    }
    return fallbackPack.services;
  }, [snapshot?.services, isCurrentCtxBusiness, ctx.services, fallbackPack.services]);

  const staffList = useMemo<StaffItem[]>(() => {
    const rawStaff =
      (snapshot?.staff && snapshot.staff.length > 0 ? snapshot.staff : null) ||
      (isCurrentCtxBusiness && ctx.staff && ctx.staff.length > 0 ? ctx.staff : null) ||
      (isCurrentCtxBusiness && ctx.auraStaffRoster && ctx.auraStaffRoster.length > 0
        ? ctx.auraStaffRoster
        : null) ||
      fallbackPack.staff;

    return rawStaff.map((st, idx) => ({
      ...st,
      specialty:
        st.specialty ||
        st.roleTitle ||
        st.role ||
        fallbackPack.staff[idx % fallbackPack.staff.length]?.specialty ||
        "Specialist",
      roleTitle: st.roleTitle || st.role || "Specialist",
      rating: st.rating || "4.9",
    }));
  }, [snapshot?.staff, isCurrentCtxBusiness, ctx.staff, ctx.auraStaffRoster, fallbackPack.staff]);

  const locationLabel =
    snapshot?.business?.address ||
    registeredMatch?.address ||
    (isCurrentCtxBusiness ? ctx.business?.address : undefined) ||
    fallbackPack.address;

  const taglineLabel =
    snapshot?.business?.tagline ||
    registeredMatch?.tagline ||
    (isCurrentCtxBusiness ? ctx.business?.tagline : undefined) ||
    fallbackPack.tagline;

  const [activeNav, setActiveNav] = useState<"book" | "manage">("book");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [selectedStaffId, setSelectedStaffId] = useState<string>("ANY");
  const [selectedDate, setSelectedDate] = useState<string>("2026-12-15");
  const [selectedSlot, setSelectedSlot] = useState<string>("11:30 AM");

  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(600);
  const [customerName, setCustomerName] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [lookupEmail, setLookupEmail] = useState<string>("");
  const [localBookings, setLocalBookings] = useState<BookingRecord[]>([]);
  const didHydrateBookingsRef = useRef(false);

  useEffect(() => {
    setSelectedCategory("All");
    setSelectedServiceId(services[0]?.id || "");
    setSelectedStaffId("ANY");
  }, [slug, services]);

  useEffect(() => {
    if (didHydrateBookingsRef.current) return;
    didHydrateBookingsRef.current = true;
    try {
      const raw = window.localStorage.getItem(LOCAL_BOOKINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          queueMicrotask(() => setLocalBookings(parsed));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const [razorpayCheckoutData, setRazorpayCheckoutData] = useState<{
    keyId: string;
    orderId: string;
    amountPaise: number;
    currency: string;
    businessName: string;
    serviceName: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
  } | null>(null);
  const [pendingBookingDraft, setPendingBookingDraft] = useState<{
    code: string;
    assignedStaffName: string;
    amountPaise: number;
  } | null>(null);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);

  const [confirmedReceipt, setConfirmedReceipt] = useState<{
    bookingCode: string;
    serviceName: string;
    staffName: string;
    date: string;
    time: string;
    amountRupees: number;
    email: string;
  } | null>(null);

  useEffect(() => {
    if (holdSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setHoldSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [holdSecondsLeft]);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    services.forEach((s) => {
      if (s.category) set.add(s.category);
    });
    return Array.from(set);
  }, [services]);

  const visibleServices = useMemo(() => {
    if (selectedCategory === "All") return services;
    return services.filter((s) => (s.category || "All") === selectedCategory);
  }, [services, selectedCategory]);

  const activeService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || services[0],
    [services, selectedServiceId]
  );

  const activeStaff = useMemo(
    () =>
      selectedStaffId === "ANY"
        ? null
        : staffList.find((st) => st.id === selectedStaffId) || null,
    [staffList, selectedStaffId]
  );

  const amountRupees = Math.round((activeService?.pricePaise || 79900) / 100);
  const totalPaise = Math.max(100, amountRupees * 100);
  const cutoffHours =
    ctx.business?.cancelCutoffHours ||
    (ctx.business?.cancelCutoffMinutes
      ? Math.max(1, Math.round(ctx.business.cancelCutoffMinutes / 60))
      : 4);

  const formattedHoldTimer = useMemo(() => {
    const mins = Math.floor(holdSecondsLeft / 60);
    const secs = holdSecondsLeft % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, [holdSecondsLeft]);

  const finalizeConfirmedBooking = (paymentMeta?: {
    orderId: string;
    paymentId: string;
    method: string;
  }) => {
    if (!pendingBookingDraft) return;
    const { code, assignedStaffName, amountPaise } = pendingBookingDraft;

    const newRecord: BookingRecord = {
      id: `bk-${Date.now()}`,
      bookingCode: code,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim() || "+91 98000 00000",
      serviceId: activeService?.id,
      serviceName: activeService?.name || "Appointment",
      staffId: activeStaff?.id,
      staffName: assignedStaffName,
      date: selectedDate,
      time: selectedSlot,
      amountPaise,
      status: paymentMeta ? `Confirmed (${paymentMeta.method} Test Paid)` : "Confirmed",
    };

    const payload = {
      ...newRecord,
      slot: selectedSlot,
      price: amountRupees,
      businessSlug: slug,
      businessName,
      razorpayOrderId: paymentMeta?.orderId,
      razorpayPaymentId: paymentMeta?.paymentId,
    };

    ctx.createBooking?.(payload);
    ctx.addBooking?.(payload);
    ctx.bookSlot?.(payload);

    setLocalBookings((prev) => {
      const next = [newRecord, ...prev];
      try {
        window.localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage write errors
      }
      return next;
    });

    setConfirmedReceipt({
      bookingCode: code,
      serviceName: activeService?.name || "Appointment",
      staffName: assignedStaffName || "Specialist",
      date: selectedDate,
      time: selectedSlot,
      amountRupees,
      email: customerEmail.trim(),
    });
    setLookupEmail(customerEmail.trim());
    setPendingBookingDraft(null);
    setRazorpayCheckoutData(null);
    toast.success("Razorpay test payment verified — appointment confirmed!");

    fetch("/api/notifications/booking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingCode: code,
        businessName,
        serviceName: activeService?.name || "Appointment",
        staffName: assignedStaffName,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        appointmentDate: selectedDate,
        appointmentTime: selectedSlot,
        amountRupees,
        paymentId: paymentMeta?.paymentId,
      }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (res?.emailResult?.sent) {
          toast.success("Confirmation email sent + 1h & 30m reminders scheduled!");
        } else {
          toast.info("1h & 30m reminders scheduled! Add Gmail App Password in .env.local to deliver live emails.");
        }
      })
      .catch(() => {});
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerEmail.trim()) {
      toast.error("Please enter your name and email address");
      return;
    }
    if (isCreatingOrder) return;

    const assignedStaffName = activeStaff ? activeStaff.name : "Best Available Specialist";
    const code = `BW-${100001 + localBookings.length}`;
    const amountPaise = totalPaise;

    setPendingBookingDraft({ code, assignedStaffName, amountPaise });
    setIsCreatingOrder(true);

    try {
      let orderId = `order_test_${Date.now().toString(36)}`;
      let orderAmount = amountPaise;
      let orderCurrency = "INR";

      const res = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountRupees,
          currency: "INR",
          receipt: code,
          customerEmail: customerEmail.trim(),
          serviceName: activeService?.name || "Appointment",
          notes: {
            businessSlug: slug,
            businessName,
            serviceName: activeService?.name || "Appointment",
            customerEmail: customerEmail.trim(),
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.id || data?.orderId) {
          orderId = String(data.id || data.orderId);
        }
        if (typeof data?.amount === "number" && data.amount > 0) {
          orderAmount = data.amount;
        }
        if (typeof data?.currency === "string" && data.currency) {
          orderCurrency = data.currency;
        }
      }

      await openRazorpayCheckout();

      
    } catch {
      
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const mergedBookings = useMemo(() => {
    const map = new Map<string, BookingRecord>();
    for (const b of localBookings) {
      map.set(b.id, b);
    }
    for (const b of ctx.bookings || []) {
      if (b && b.id && !map.has(b.id)) {
        map.set(b.id, b);
      }
    }
    return Array.from(map.values());
  }, [localBookings, ctx.bookings]);

  const customerBookings = useMemo(() => {
    const q = lookupEmail.trim().toLowerCase();
    const deletedIds: string[] = (() => {
      try {
        const raw = window.localStorage.getItem("bw_deleted_booking_ids_v1");
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    })();
    return mergedBookings
      .filter((b) => !deletedIds.includes(b.id))
      .filter((b) => {
        if (!q) return true;
        return (
          (b.customerEmail || "").toLowerCase().includes(q) ||
          (b.customerName || "").toLowerCase().includes(q) ||
          (b.bookingCode || "").toLowerCase().includes(q)
        );
      });
  }, [mergedBookings, lookupEmail]);

  const handleCustomerDelete = (bookingId: string) => {
    ctx.cancelBooking?.(bookingId, "Deleted by customer");
    try {
      const raw = window.localStorage.getItem("bw_deleted_booking_ids_v1");
      const parsed = raw ? JSON.parse(raw) : [];
      const existing = Array.isArray(parsed) ? parsed : [];
      const nextIds = existing.includes(bookingId) ? existing : [...existing, bookingId];
      window.localStorage.setItem("bw_deleted_booking_ids_v1", JSON.stringify(nextIds));
    } catch {}
    setLocalBookings((prev) => {
      const next = prev.filter((b) => b.id !== bookingId);
      try {
        window.localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    toast.success("Booking deleted.");
  };

  const handleCustomerCancel = (bookingId: string) => {
    ctx.cancelBooking?.(bookingId, "Cancelled by customer");
    setLocalBookings((prev) => {
      const next = prev.map((b) => (b.id === bookingId ? { ...b, status: "Cancelled" } : b));
      try {
        window.localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    toast.info("Appointment cancelled.");
  };

  const finalizeRazorpayBooking = async (
    paymentMeta?: {
      paymentId?: string;
      orderId?: string;
      signature?: string;
    },
    directDraft?: {
      code: string;
      assignedStaffName: string;
      amountPaise: number;
    }
  ) => {
    const activeDraft = directDraft || pendingBookingDraft;
    if (!activeDraft) return;
    const { code, assignedStaffName, amountPaise } = activeDraft;
    const amountRupees = Math.round(amountPaise / 100);
    const staffObj =
      selectedStaffId === "auto"
        ? activeStaff || staffList?.[0]
        : staffList?.find((s) => s.id === selectedStaffId) || activeStaff;

    const created: BookingRecord = {
      id: `bk_${Date.now()}`,
      bookingCode: code,
      serviceId: activeService?.id || "svc-custom",
      serviceName: activeService?.name || "Appointment",
      staffId: staffObj?.id || "staff-auto",
      staffName: assignedStaffName || staffObj?.name || "Specialist",
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(),
      date: selectedDate,
      time: selectedSlot,
      status: "Confirmed",
    };

    const storePayload = {
      ...created,
      amountPaise,
      slot: created.time || selectedSlot,
      price: amountRupees,
      businessSlug: slug,
      businessName,
      razorpayOrderId: paymentMeta?.orderId,
      razorpayPaymentId: paymentMeta?.paymentId,
    };
    ctx.createBooking?.(storePayload);
    ctx.addBooking?.(storePayload);
    ctx.bookSlot?.(storePayload);

    setLocalBookings((prev) => {
      const next = [created, ...prev];
      try {
        window.localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    setConfirmedReceipt({
      bookingCode: code,
      serviceName: created.serviceName || "Appointment",
      staffName: created.staffName || "Specialist",
      date: created.date || selectedDate,
      time: created.time || selectedSlot,
      amountRupees,
      email: customerEmail.trim(),
    });
    setLookupEmail(customerEmail.trim());
    setPendingBookingDraft(null);
    setRazorpayCheckoutData(null);
    toast.success("Razorpay payment verified — appointment confirmed!");

    fetch("/api/notifications/booking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingCode: code,
        businessName,
        serviceName: activeService?.name || "Appointment",
        staffName: created.staffName,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        appointmentDate: selectedDate,
        appointmentTime: selectedSlot,
        amountRupees,
        paymentId: paymentMeta?.paymentId,
      }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (res?.emailResult?.sent) {
          toast.success("Confirmation email sent + 1h & 30m reminders scheduled!");
        } else {
          toast.info("1h & 30m reminders scheduled!");
        }
      })
      .catch(() => {});
  };

  const openRazorpayCheckout = async () => {
    if (!customerName.trim() || !customerEmail.trim()) {
      toast.error("Please enter your name and email before confirming payment.");
      return;
    }
        if (isCreatingOrder) return;

    const computedRupees =
      typeof amountRupees === "number" && amountRupees > 0
        ? amountRupees
        : Number(
            (activeService as unknown as { priceInr?: number; price?: number })?.priceInr ||
              (activeService as unknown as { priceInr?: number; price?: number })?.price ||
              799
          );
    const amountPaise = Math.round(computedRupees * 100);
    const code = `BW-${Date.now().toString().slice(-6)}`;
    const assignedStaffName =
      selectedStaffId === "auto"
        ? activeStaff?.name || staffList?.[0]?.name || "Specialist"
        : staffList?.find((s) => s.id === selectedStaffId)?.name || activeStaff?.name || "Specialist";

    setIsCreatingOrder(true);
    try {
      const res = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: computedRupees,
          currency: "INR",
          receipt: code,
          customerEmail: customerEmail.trim(),
          serviceName: activeService?.name || "Appointment",
          notes: {
            businessSlug: slug,
            businessName,
            serviceName: activeService?.name || "Appointment",
            customerEmail: customerEmail.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || "Could not initialize Razorpay order.");
        return;
      }

      const keyId =
        data?.keyId ||
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
        "rzp_test_XDRctGOBALFxsU";
      const orderId = String(data?.orderId || `order_local_${Date.now()}`);
      const finalAmountPaise =
        typeof data?.amount === "number" && data.amount > 0 ? data.amount : amountPaise;

      setPendingBookingDraft({
        code,
        assignedStaffName,
        amountPaise: finalAmountPaise,
      });

      const w = window as unknown as {
        Razorpay?: new (opts: Record<string, unknown>) => {
          open: () => void;
          on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
        };
      };

      if (!w.Razorpay) {
        await new Promise<void>((resolve) => {
          const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
          if (existing) {
            existing.addEventListener("load", () => resolve(), { once: true });
            existing.addEventListener("error", () => resolve(), { once: true });
            setTimeout(() => resolve(), 2500);
            return;
          }
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () => resolve();
          document.body.appendChild(script);
        });
      }

      if (!w.Razorpay) {
        toast.error("Razorpay checkout script could not load.");
        return;
      }

      const rzp = new w.Razorpay({
        key: keyId,
        amount: finalAmountPaise,
        currency: data?.currency || "INR",
        name: businessName,
        description: `${activeService?.name || "Appointment"} · ${selectedDate} ${selectedSlot}`,
        order_id: orderId,
        prefill: {
          name: customerName.trim(),
          email: customerEmail.trim(),
          contact: customerPhone.trim(),
        },
        notes: {
          bookingCode: code,
          businessSlug: slug,
          staffName: assignedStaffName,
        },
        theme: { color: "#163024" },
        handler: async (response: {
          razorpay_payment_id?: string;
          razorpay_order_id?: string;
          razorpay_signature?: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || verifyData?.verified === false) {
              toast.error(verifyData?.error || "Payment signature verification failed.");
              return;
            }
            await finalizeRazorpayBooking(
              {
                paymentId: response.razorpay_payment_id,
                orderId: response.razorpay_order_id || orderId,
                signature: response.razorpay_signature,
              },
              {
                code,
                assignedStaffName,
                amountPaise: finalAmountPaise,
              }
            );
          } catch {
            toast.error("Could not verify Razorpay payment.");
          }
        },
        modal: {
          ondismiss: () => {
            setPendingBookingDraft(null);
            toast.info("Razorpay checkout closed.");
          },
        },
      });

      rzp.on("payment.failed", (resp) => {
        toast.error(resp?.error?.description || "Payment failed.");
      });

      setRazorpayCheckoutData({
        keyId,
        orderId,
        amountPaise: finalAmountPaise,
        currency: data?.currency || "INR",
        businessName,
        serviceName: activeService?.name || "Appointment",
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
      });
      rzp.open();
    } catch {
      toast.error("Unable to reach Razorpay order API.");
    } finally {
      setIsCreatingOrder(false);
    }
  };

  return (
    <div className="min-h-screen text-[#111827] bg-[#020713] relative overflow-hidden">
      <NightLightsBackground />
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/customer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827] bg-[#FAF9F6] hover:bg-[#F3F4F6] border border-[#E5E7EB] px-3 py-1.5 rounded-xl transition shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Companies
            </Link>
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="w-9 h-9 rounded-xl bg-[#163024] text-white flex items-center justify-center font-bold text-sm hover:bg-[#0F241B] transition"
                title="Bookwell Home"
              >
                {businessName.charAt(0).toUpperCase()}
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold tracking-tight text-[#111827] leading-none">
                    {businessName}
                  </p>
                  <span className="text-[#D1D5DB]">·</span>
                  <Link
                    href="/"
                    className="text-[11px] font-semibold text-[#3E6B52] hover:underline"
                  >
                    Home
                  </Link>
                </div>
                <p className="text-[11px] text-[#6B7280] mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#3E6B52]" /> {locationLabel}
                </p>
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setActiveNav("book")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeNav === "book"
                  ? "bg-[#163024] text-white"
                  : "text-[#374151] hover:bg-[#F3F4F6]"
              }`}
            >
              Book Appointment
            </button>
            <button
              type="button"
              onClick={() => setActiveNav("manage")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeNav === "manage"
                  ? "bg-[#163024] text-white"
                  : "text-[#374151] hover:bg-[#F3F4F6]"
              }`}
            >
              My Bookings ({customerBookings.length})
            </button>
          </nav>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/95 px-5 py-3.5">
          <div>
            <p className="text-sm font-bold text-[#111827]">{businessName}</p>
            <p className="text-xs text-[#6B7280]">{taglineLabel}</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            Workspace: /b/{slug}
          </span>
        </div>

        {activeNav === "book" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <section className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="text-base font-bold text-[#111827]">
                    1. Select a Service at {businessName}
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                          selectedCategory === cat
                            ? "bg-[#163024] text-white"
                            : "bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {visibleServices.map((srv) => {
                    const isSelected = activeService?.id === srv.id;
                    const priceRs = Math.round((srv.pricePaise || 79900) / 100);
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => setSelectedServiceId(srv.id)}
                        className={`w-full text-left rounded-2xl border p-4 transition ${
                          isSelected
                            ? "border-[#163024] bg-[#F4F8F6] ring-1 ring-[#163024]"
                            : "border-[#E5E7EB] bg-white hover:bg-[#FAF9F6]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-[#111827]">{srv.name}</p>
                            {srv.description && (
                              <p className="text-xs text-[#6B7280] mt-1">{srv.description}</p>
                            )}
                            <p className="text-[11px] font-medium text-[#374151] mt-2">
                              {srv.durationMin || 45} mins session
                              {srv.category ? ` · ${srv.category}` : ""}
                            </p>
                          </div>
                          <span className="text-sm font-bold text-[#111827] shrink-0">
                            ₹{priceRs.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-2xs">
                <h2 className="text-base font-bold text-[#111827] mb-4">
                  2. Choose Your Specialist at {businessName}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedStaffId("ANY")}
                    className={`text-left rounded-2xl border p-4 transition ${
                      selectedStaffId === "ANY"
                        ? "border-[#163024] bg-[#F4F8F6] ring-1 ring-[#163024]"
                        : "border-[#E5E7EB] bg-white hover:bg-[#FAF9F6]"
                    }`}
                  >
                    <p className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#3E6B52]" />
                      Any Available Specialist
                    </p>
                    <p className="text-[11px] text-[#6B7280] mt-1">
                      Automatically assigns the earliest open specialist at {businessName}.
                    </p>
                  </button>

                  {staffList.map((st) => {
                    const isSelected = selectedStaffId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSelectedStaffId(st.id)}
                        className={`text-left rounded-2xl border p-4 transition ${
                          isSelected
                            ? "border-[#163024] bg-[#F4F8F6] ring-1 ring-[#163024]"
                            : "border-[#E5E7EB] bg-white hover:bg-[#FAF9F6]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#111827]">{st.name}</p>
                            <p className="text-[11px] font-medium text-[#3E6B52] mt-0.5">
                              Speciality: {st.specialty}
                            </p>
                            {st.roleTitle && (
                              <p className="text-[11px] text-[#6B7280] mt-0.5">{st.roleTitle}</p>
                            )}
                          </div>
                          {st.rating && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                              {st.rating}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-2xs">
                <h2 className="text-base font-bold text-[#111827] mb-4">
                  3. Select Date &amp; Time Slot
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="slot-date" className="text-xs font-semibold text-[#111827]">
                      Date
                    </Label>
                    <Input
                      id="slot-date"
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-semibold text-[#111827]">Time Slot</Label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            selectedSlot === slot
                              ? "border-[#163024] bg-[#163024] text-white"
                              : "border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#FAF9F6]"
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>

            <div className="lg:col-span-5">
              <form
                className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-2xs space-y-4"
               onSubmit={(e) => { e.preventDefault(); void openRazorpayCheckout(); }}>
                <div className="flex items-center justify-between border-b border-[#F3F4F6] pb-3.5">
                  <h2 className="text-base font-bold text-[#111827]">Appointment Summary</h2>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                    Reserved {formattedHoldTimer}
                  </span>
                </div>

                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#6B7280]">Company</dt>
                    <dd className="font-semibold text-[#111827]">{businessName}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#6B7280]">Service</dt>
                    <dd className="font-semibold text-[#111827]">{activeService?.name}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#6B7280]">Specialist</dt>
                    <dd className="font-semibold text-[#111827]">
                      {activeStaff ? `${activeStaff.name} (${activeStaff.specialty})` : "Best Available"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#6B7280]">Date &amp; Time</dt>
                    <dd className="font-semibold text-[#111827]">
                      {selectedDate} · {selectedSlot}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-[#F3F4F6] pt-2.5 text-sm">
                    <dt className="font-bold text-[#111827]">Total</dt>
                    <dd className="font-bold text-[#111827]">
                      ₹{amountRupees.toLocaleString("en-IN")}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-3 pt-2">
                  <div>
                    <Label htmlFor="cust-name" className="text-xs font-semibold text-[#111827]">
                      Your Name
                    </Label>
                    <Input
                      id="cust-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your full name"
                      className="mt-1"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="cust-email" className="text-xs font-semibold text-[#111827]">
                      Email
                    </Label>
                    <Input
                      id="cust-email"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="cust-phone" className="text-xs font-semibold text-[#111827]">
                      Mobile Number
                    </Label>
                    <Input
                      id="cust-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98000 00000"
                      className="mt-1"
                    />
                  </div>
                </div>

                <Button type="button"
                  className="w-full rounded-xl bg-[#163024] py-3 text-xs font-semibold text-white hover:bg-[#0F241B]"
                 onClick={() => { void openRazorpayCheckout(); }}>
                  Confirm &amp; Pay ₹{amountRupees.toLocaleString("en-IN")}
                </Button>

                <p className="text-[11px] text-[#6B7280] flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#3E6B52]" />
                  Free cancellation up to {cutoffHours}h prior
                </p>

                {confirmedReceipt && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      Confirmed · {confirmedReceipt.bookingCode}
                    </p>
                    <p>
                      {confirmedReceipt.serviceName} with {confirmedReceipt.staffName}
                    </p>
                    <p>
                      {confirmedReceipt.date} at {confirmedReceipt.time} · ₹
                      {confirmedReceipt.amountRupees.toLocaleString("en-IN")}
                    </p>
                  </div>
                )}
              </form>
            </div>
          </div>
        ) : (
          <section className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">My Bookings at {businessName}</h2>
                <p className="text-xs text-[#6B7280]">
                  Filter by your email, name, or booking code.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="Search email or code..."
                  className="pl-8 text-xs"
                />
              </div>
            </div>

            {customerBookings.length === 0 ? (
              <p className="text-xs text-[#6B7280] py-6 text-center">
                No bookings found yet for {businessName}.
              </p>
            ) : (
              <div className="space-y-3">
                {customerBookings.map((bk) => (
                  <div
                    key={bk.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#111827]">
                        {bk.serviceName} ·{" "}
                        <span className="font-normal text-[#6B7280]">{bk.bookingCode}</span>
                      </p>
                      <p className="text-[#6B7280] mt-1 flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {bk.date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {bk.time}
                        </span>
                        {bk.staffName && (
                          <span className="inline-flex items-center gap-1">
                            <UserCheck className="w-3 h-3" /> {bk.staffName}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                        {bk.status || "Confirmed"}
                      </span>
                      {bk.status !== "Cancelled" && (
                        <button
                          type="button"
                          onClick={() => handleCustomerCancel(bk.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11px] font-medium text-[#374151] hover:bg-gray-50"
                        >
                          <XCircle className="w-3 h-3" /> Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCustomerDelete(bk.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
      <RazorpayCheckoutScript />
    </div>
  );
}

export default function BusinessBookingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#020713] p-8 text-xs text-[#6B7280]">
          Loading booking portal...
        </div>
      }
    >
      <BookingPortalContent params={params} />
    </Suspense>
  );
}
