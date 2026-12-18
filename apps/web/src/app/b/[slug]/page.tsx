"use client";

import NightLightsBackground from "@/components/NightLightsBackground";
import { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useBookwell } from "@/lib/store";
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
  Trash2, XCircle,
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

const LOCAL_BOOKINGS_KEY = "bw_customer_bookings_v1";

const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: "s-1",
    name: "Signature Botanical Facial",
    category: "Skin & Facials",
    description: "Deep pore botanical cleanse, lymphatic massage, and hydrating barrier mask.",
    durationMin: 60,
    bufferMin: 15,
    pricePaise: 249900,
  },
  {
    id: "s-2",
    name: "Executive Precision Haircut & Styling",
    category: "Hair & Styling",
    description: "Consultation, scalp wash, tailored precision cut, and blow-dry finish.",
    durationMin: 45,
    bufferMin: 15,
    pricePaise: 119900,
  },
  {
    id: "s-3",
    name: "Ayurvedic Deep-Tissue Abhyanga",
    category: "Spa & Therapy",
    description: "Warm herbal oil full-body therapy to release muscle tension and restore calm.",
    durationMin: 75,
    bufferMin: 15,
    pricePaise: 320000,
  },
];

const DEFAULT_STAFF: StaffItem[] = [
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

function BookingPortalContent({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const slug = resolvedParams?.slug || "aura-wellness-studio";

  const ctx = useBookwell() as unknown as {
    business?: { name: string; slug?: string; timezone: string; cancelCutoffHours?: number };
    services?: ServiceItem[];
    auraStaffRoster?: StaffItem[];
    bookings?: BookingRecord[];
    createBooking?: (payload: Record<string, unknown>) => void;
    addBooking?: (payload: Record<string, unknown>) => void;
    bookSlot?: (payload: Record<string, unknown>) => void;
    cancelBooking?: (bookingId: string, reason?: string) => void;
  };

  const services =
    ctx.services && ctx.services.length > 0 ? ctx.services : DEFAULT_SERVICES;
  const staffList =
    ctx.auraStaffRoster && ctx.auraStaffRoster.length > 0
      ? ctx.auraStaffRoster
      : DEFAULT_STAFF;

  const [activeNav, setActiveNav] = useState<"book" | "manage">("book");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?.id || "s-1");
  const [selectedStaffId, setSelectedStaffId] = useState<string>("ANY");
  const [selectedDate, setSelectedDate] = useState<string>("2026-12-12");
  const [selectedSlot, setSelectedSlot] = useState<string>("11:30 AM");

  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(600);
  const [customerName, setCustomerName] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [lookupEmail, setLookupEmail] = useState<string>("");
  const [localBookings, setLocalBookings] = useState<BookingRecord[]>([]);
  const didHydrateBookingsRef = useRef(false);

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

  const amountRupees = Math.round((activeService?.pricePaise || 150000) / 100);
  const cutoffHours = ctx.business?.cancelCutoffHours || 4;
  const businessName =
    ctx.business?.name ||
    slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const formattedHoldTimer = useMemo(() => {
    const mins = Math.floor(holdSecondsLeft / 60);
    const secs = holdSecondsLeft % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, [holdSecondsLeft]);

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerEmail.trim()) {
      toast.error("Please enter your name and email address");
      return;
    }

    const assignedStaffName = activeStaff ? activeStaff.name : "Best Available Specialist";
    const code = `BW-${"100001"}`;
    const newRecord: BookingRecord = {
      id: `bk-${localBookings.length + 1}`,
      bookingCode: code,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim() || "+91 98000 00000",
      serviceId: activeService.id,
      serviceName: activeService.name,
      staffId: activeStaff?.id,
      staffName: assignedStaffName,
      date: selectedDate,
      time: selectedSlot,
      amountPaise: activeService.pricePaise || amountRupees * 100,
      status: "Confirmed",
    };

    const payload = {
      ...newRecord,
      slot: selectedSlot,
      price: amountRupees,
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
      serviceName: activeService.name,
      staffName: assignedStaffName,
      date: selectedDate,
      time: selectedSlot,
      amountRupees,
      email: customerEmail.trim(),
    });
    setLookupEmail(customerEmail.trim());
    toast.success("Appointment confirmed! Visible in My Bookings.");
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
    if (!lookupEmail.trim()) return mergedBookings;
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
    return mergedBookings.filter((b) => !deletedIds.includes(b.id)).filter(
      (b) =>
        (b.customerEmail || "").toLowerCase().includes(q) ||
        (b.customerName || "").toLowerCase().includes(q) ||
        (b.bookingCode || "").toLowerCase().includes(q)
    );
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

  return (
    <div className="min-h-screen text-[#111827] bg-[#020713] relative overflow-hidden">
      <NightLightsBackground />
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827] bg-[#FAF9F6] hover:bg-[#F3F4F6] border border-[#E5E7EB] px-3 py-1.5 rounded-xl transition shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-9 h-9 rounded-xl bg-[#163024] text-white flex items-center justify-center font-bold text-sm hover:bg-[#0F241B] transition"
              title="Bookwell Home"
            >
              {businessName.charAt(0)}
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
                <MapPin className="w-3 h-3 text-[#3E6B52]" /> C-Scheme, Jaipur · Open till 8:30 PM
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
              My Bookings ({mergedBookings.length})
            </button>
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-br from-[#0F241B] via-[#163326] to-[#0B1913] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full bg-white/10 text-emerald-200 border border-white/15">
              <Sparkles className="w-3.5 h-3.5" /> Certified Wellness & Styling Studio
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {businessName}
            </h1>
            <p className="text-sm text-neutral-200/90 leading-relaxed">
              Reserve bespoke skin, hair, and Ayurvedic therapies with instant slot confirmation
              and flexible rescheduling.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-4 sm:p-5 min-w-[230px] space-y-2">
            <div className="flex items-center gap-1.5 text-amber-300 text-sm font-bold">
              <Star className="w-4 h-4 fill-amber-300" /> 4.9 / 5.0
              <span className="text-xs font-normal text-neutral-300">(420+ verified visits)</span>
            </div>
            <p className="text-xs text-neutral-200 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-300" /> Free cancellation up to{" "}
              {cutoffHours}h before
            </p>
            <p className="text-[11px] text-neutral-300">Instant email confirmation & reminder</p>
          </div>
        </div>
      </section>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-8">
        {activeNav === "manage" ? (
          <div className="max-w-2xl mx-auto bg-white border border-[#E5E7EB] rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#111827]">Manage Your Bookings</h2>
              <p className="text-xs text-[#6B7280] mt-1">
                View your confirmed appointments or filter by email/booking ID. Free cancellation up to{" "}
                {cutoffHours} hours prior.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3" />
              <Input
                placeholder="Filter by email or booking ID (leave blank to see all)"
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
                className="pl-10 h-10 rounded-xl text-xs"
              />
            </div>

            {customerBookings.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-[#E5E7EB] text-center space-y-2">
                <p className="text-sm font-semibold text-[#111827]">No bookings found</p>
                <p className="text-xs text-[#6B7280]">
                  Book a new appointment from the Book Appointment tab to see it listed here.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setActiveNav("book")}
                  className="mt-2 rounded-xl bg-[#163024] text-white text-xs"
                >
                  Explore Services
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {customerBookings.map((b, i) => {
                  const isCancelled = (b.status || "").toLowerCase() === "cancelled";
                  return (
                    <div
                      key={b.id || i}
                      className="p-4 rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#111827]">
                          {b.serviceName || "Wellness Session"}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-0.5">
                          {b.customerName ? `${b.customerName} · ` : ""}With{" "}
                          {b.staffName || "Specialist"} · {b.date || "2026-12-12"} at{" "}
                          {b.time || "11:30 AM"}
                        </p>
                        {b.customerEmail && (
                          <p className="text-[11px] text-[#6B7280] mt-0.5">
                            {b.customerEmail} {b.bookingCode ? `· Ref: ${b.bookingCode}` : ""}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                            isCancelled
                              ? "bg-red-100 text-red-700"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {b.status || "Confirmed"}
                        </span>
                        {!isCancelled && (
                          <button
                            type="button"
                            onClick={() => handleCustomerCancel(b.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCustomerDelete(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-7 space-y-6">
              <section className="bg-white border border-[#E5E7EB] rounded-3xl p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#111827]">1. Select a Service</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`text-xs px-3 py-1 rounded-full font-medium transition ${
                          selectedCategory === cat
                            ? "bg-[#163024] text-white"
                            : "bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {visibleServices.map((srv) => {
                    const selected = srv.id === activeService?.id;
                    const price = Math.round((srv.pricePaise || 0) / 100);
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => { setSelectedServiceId(srv.id); setHoldSecondsLeft(600); }}
                        className={`w-full text-left p-4 rounded-2xl border transition flex items-start justify-between gap-4 ${
                          selected
                            ? "border-[#163024] bg-[#F4F8F6] ring-1 ring-[#163024]"
                            : "border-[#E5E7EB] bg-white hover:border-neutral-400"
                        }`}
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#111827]">{srv.name}</p>
                          {srv.description && (
                            <p className="text-xs text-[#6B7280] leading-relaxed">
                              {srv.description}
                            </p>
                          )}
                          <p className="text-xs text-[#3E6B52] font-medium pt-0.5">
                            {srv.durationMin || 60} mins session
                          </p>
                        </div>
                        <span className="text-base font-bold text-[#111827] shrink-0">
                          ₹{price.toLocaleString("en-IN")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="bg-white border border-[#E5E7EB] rounded-3xl p-6 shadow-xs space-y-4">
                <h2 className="text-base font-bold text-[#111827]">
                  2. Choose Your Specialist
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => { setSelectedStaffId("ANY"); setHoldSecondsLeft(600); }}
                    className={`text-left p-4 rounded-2xl border transition ${
                      selectedStaffId === "ANY"
                        ? "border-[#163024] bg-[#F4F8F6] ring-1 ring-[#163024]"
                        : "border-[#E5E7EB] hover:border-neutral-400"
                    }`}
                  >
                    <div className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#3E6B52]" /> Any Available Specialist
                    </div>
                    <p className="text-xs text-[#6B7280] mt-1">
                      Automatically assigns our earliest open expert
                    </p>
                  </button>

                  {staffList.map((st) => {
                    const selected = selectedStaffId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => { setSelectedStaffId(st.id); setHoldSecondsLeft(600); }}
                        className={`text-left p-4 rounded-2xl border transition ${
                          selected
                            ? "border-[#163024] bg-[#F4F8F6] ring-1 ring-[#163024]"
                            : "border-[#E5E7EB] hover:border-neutral-400"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#111827]">{st.name}</span>
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                              st.isBusy
                                ? "bg-amber-100 text-amber-900"
                                : "bg-emerald-100 text-emerald-900"
                            }`}
                          >
                            {st.isBusy
                              ? `Next free ${st.busyUntil || "04:30 PM"}`
                              : "Available today"}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B7280] mt-1">
                          {st.specialty || st.roleTitle || "Senior Specialist"}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="bg-white border border-[#E5E7EB] rounded-3xl p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#111827] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#3E6B52]" /> 3. Pick Date & Time
                  </h2>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => { setSelectedDate(e.target.value); setHoldSecondsLeft(600); }}
                    className="h-9 w-auto rounded-xl text-xs"
                  />
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {TIME_SLOTS.map((slot) => {
                    const active = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => { setSelectedSlot(slot); setHoldSecondsLeft(600); }}
                        className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${
                          active
                            ? "bg-[#163024] text-white border-[#163024]"
                            : "bg-[#FAF9F6] text-[#111827] border-[#E5E7EB] hover:border-neutral-400"
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-3xl p-6 sm:p-7 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#111827]">Appointment Summary</h2>
                {holdSecondsLeft > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <Clock className="w-3 h-3" /> Reserved {formattedHoldTimer}
                  </span>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E7EB] space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Treatment</span>
                  <span className="font-semibold text-[#111827]">{activeService?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Specialist</span>
                  <span className="font-semibold text-[#111827]">
                    {activeStaff ? activeStaff.name : "Best Available"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Date & Time</span>
                  <span className="font-semibold text-[#111827]">
                    {selectedDate} · {selectedSlot}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-[#E5E7EB] flex justify-between text-base font-bold text-[#111827]">
                  <span>Total</span>
                  <span>₹{amountRupees.toLocaleString("en-IN")}</span>
                </div>
              </div>

              {confirmedReceipt ? (
                <div className="p-5 rounded-2xl bg-[#F4F8F6] border border-[#3E6B52]/30 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#163024] text-sm">
                    <CheckCircle2 className="w-5 h-5 text-[#3E6B52]" /> Booking Confirmed
                  </div>
                  <p className="text-[#374151]">
                    Booking ID: <strong>{confirmedReceipt.bookingCode}</strong>
                  </p>
                  <p className="text-[#374151] leading-relaxed">
                    Your <strong>{confirmedReceipt.serviceName}</strong> with{" "}
                    <strong>{confirmedReceipt.staffName}</strong> is scheduled for{" "}
                    <strong>
                      {confirmedReceipt.date} at {confirmedReceipt.time}
                    </strong>
                    .
                  </p>
                  <p className="text-[11px] text-[#3E6B52]">
                    A calendar invite and reminder have been sent to {confirmedReceipt.email}.
                  </p>
                  <div className="flex gap-2 pt-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveNav("manage")}
                      className="flex-1 rounded-xl bg-[#163024] text-white text-xs"
                    >
                      View in My Bookings
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmedReceipt(null)}
                      className="rounded-xl text-xs"
                    >
                      Book Another
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking} className="space-y-3.5">
                  <div>
                    <Label className="text-xs font-semibold text-[#111827]">Your Name</Label>
                    <Input
                      placeholder="Ananya Sharma"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 h-10 rounded-xl text-xs"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs font-semibold text-[#111827]">Email</Label>
                      <Input
                        type="email"
                        placeholder="ananya@example.com"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="mt-1 h-10 rounded-xl text-xs"
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-[#111827]">Mobile Number</Label>
                      <Input
                        placeholder="+91 98450 11223"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="mt-1 h-10 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-[#163024] hover:bg-[#0F241B] text-white text-xs font-semibold"
                  >
                    Confirm & Pay ₹{amountRupees.toLocaleString("en-IN")}
                  </Button>

                  <p className="text-center text-[11px] text-[#6B7280] flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#3E6B52]" /> Secure online checkout ·
                    Free cancellation up to {cutoffHours}h prior
                  </p>
                </form>
              )}
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

export default function CustomerBookingWebsite({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-xs text-[#6B7280]">
          Loading studio booking page...
        </div>
      }
    >
      <BookingPortalContent params={params} />
    </Suspense>
  );
}
