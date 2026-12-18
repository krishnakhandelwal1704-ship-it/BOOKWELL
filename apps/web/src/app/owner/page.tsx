"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBookwell } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Copy,
  ExternalLink,
  MailPlus,
  MessageSquare,
  Scissors,
  ShieldAlert,
  Users,
} from "lucide-react";

type OwnerTab = "bookings" | "services" | "staff" | "hours" | "customers";

interface GenericService {
  id: string;
  businessId?: string;
  name: string;
  durationMin?: number;
  bufferMin?: number;
  pricePaise?: number;
  price?: number;
  isActive?: boolean;
}

interface GenericBooking {
  id: string;
  businessId?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  serviceId?: string;
  serviceName?: string;
  staffId?: string;
  staffName?: string;
  date?: string;
  time?: string;
  startsAt?: string;
  amountPaise?: number;
  status?: string;
  cancelReason?: string;
}

interface GenericInvite {
  id: string;
  name: string;
  email: string;
  services?: string[];
  status?: string;
  expiresIn?: string;
}

interface GenericStaffMember {
  id: string;
  name: string;
  email: string;
  specialty?: string;
  roleTitle?: string;
  shiftTiming?: string;
  isBusy?: boolean;
  busyUntil?: string;
}

interface GenericMessage {
  id: string;
  senderRole: "owner" | "staff";
  senderName: string;
  body: string;
  replyEta?: string;
  createdAt?: string;
}

const DEFAULT_WORKING_HOURS = [
  { day: "Monday", hours: "09:30 AM - 08:00 PM", open: true },
  { day: "Tuesday", hours: "09:30 AM - 08:00 PM", open: true },
  { day: "Wednesday", hours: "09:30 AM - 08:00 PM", open: true },
  { day: "Thursday", hours: "09:30 AM - 08:00 PM", open: true },
  { day: "Friday", hours: "10:00 AM - 08:30 PM", open: true },
  { day: "Saturday", hours: "10:00 AM - 08:30 PM", open: true },
  { day: "Sunday", hours: "Closed (Holiday)", open: false },
];

export default function OwnerPortalPage() {
  const router = useRouter();
  const ctx = useBookwell() as unknown as {
    business: {
      id: string;
      name: string;
      slug?: string;
      timezone: string;
      cancelCutoffHours?: number;
    };
    services?: GenericService[];
    bookings?: GenericBooking[];
    staffInvites?: GenericInvite[];
    auraStaffRoster?: GenericStaffMember[];
    messages?: GenericMessage[];
    addService?: (input: {
      name: string;
      durationMin: number;
      bufferMin: number;
      pricePaise: number;
    }) => void;
    inviteStaff?: (input: { name: string; email: string; services: string[] }) => void;
    cancelBooking?: (bookingId: string, reason: string) => void;
    sendDirectMessage?: (payload: {
      senderRole: "owner" | "staff";
      senderName: string;
      recipientEmail?: string;
      targetStaffId?: string;
      body: string;
    }) => void;
    toggleStaffBusyStatus?: (staffId: string, isBusy?: boolean, busyUntil?: string) => void;
  };

  
  useEffect(() => {
    const role = (ctx as unknown as { currentRole?: string | null }).currentRole;
    if (role !== undefined && role !== "owner") {
      router.replace("/login");
    }
  }, [ctx, router]);

  const [activeTab, setActiveTab] = useState<OwnerTab>("bookings");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"day" | "week">("day");
  const [staffFilter, setStaffFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [cancelReason, setCancelReason] = useState<string>("Specialist unavailable");

  // New Service form state (PRD: name, duration_min, buffer_min, price_paise)
  const [srvName, setSrvName] = useState<string>("");
  const [srvDuration, setSrvDuration] = useState<string>("60");
  const [srvBuffer, setSrvBuffer] = useState<string>("15");
  const [srvPriceRupees, setSrvPriceRupees] = useState<string>("1500");

  // Staff Invite form state (PRD: invite by email, 48h expiry, services offered)
  const [inviteName, setInviteName] = useState<string>("");
  const [inviteEmail, setInviteEmail] = useState<string>("");
  const [selectedInviteServices, setSelectedInviteServices] = useState<string[]>([]);

  // Owner -> Staff message state
  const [selectedTargetStaffId, setSelectedTargetStaffId] = useState<string>("");
  const [msgText, setMsgText] = useState<string>("");

  const services: GenericService[] = useMemo(() => {
    const raw = Array.isArray(ctx.services) ? ctx.services : [];
    return raw.map((s, idx) => {
      const item = s as unknown as Record<string, unknown>;
      return {
        id: String(item.id || `srv-${idx + 1}`),
        businessId: typeof item.businessId === "string" ? item.businessId : undefined,
        name: String(item.name || `Service ${idx + 1}`),
        durationMin: Number(item.durationMin ?? 45),
        bufferMin: Number(item.bufferMin ?? 10),
        pricePaise:
          typeof item.pricePaise === "number"
            ? item.pricePaise
            : Math.round((Number(item.price ?? 0) || 0) * 100),
        isActive: item.isActive !== false,
      };
    });
  }, [ctx.services]);

  const ctxStaff = (ctx as { staff?: Array<Record<string, unknown>> }).staff;
  const ctxBusiness = (ctx as { business?: { startTime?: string; endTime?: string; slug?: string } }).business;

  const staffRoster: GenericStaffMember[] = useMemo(() => {
    const rawStaff = Array.isArray((ctx as { staff?: unknown[] }).staff)
      ? ((ctx as { staff?: Array<Record<string, unknown>> }).staff || [])
      : [];
    return rawStaff.map((st, idx) => {
      const roleVal = String(st.roleTitle || st.role || st.specialty || "Specialist");
      return {
        id: String(st.id || `st-${idx + 1}`),
        name: String(st.name || `Staff Member ${idx + 1}`),
        email: String(st.email || "owner@bookwell.in"),
        specialty: roleVal,
        roleTitle: roleVal,
        shiftTiming: String(st.shiftTiming || "10:00 AM - 07:00 PM"),
        isBusy: Boolean(st.isBusy),
        busyUntil: typeof st.busyUntil === "string" ? st.busyUntil : undefined,
      };
    });
  }, [ctx]);

  const bookings: GenericBooking[] = useMemo(() => {
    const raw = Array.isArray((ctx as { bookings?: unknown[] }).bookings)
      ? ((ctx as { bookings?: GenericBooking[] }).bookings || [])
      : [];
    return raw;
  }, [ctx]);

  const filteredBookings: GenericBooking[] = useMemo(() => {
    return bookings.filter((b) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        String(b.customerName || "").toLowerCase().includes(q) ||
        String(b.serviceName || "").toLowerCase().includes(q) ||
        String(b.staffName || "").toLowerCase().includes(q)
      );
    });
  }, [bookings, searchQuery]);

  const invites: GenericInvite[] = useMemo(() => {
    const raw = Array.isArray((ctx as { staffInvites?: unknown[] }).staffInvites)
      ? ((ctx as { staffInvites?: GenericInvite[] }).staffInvites || [])
      : [];
    return raw;
  }, [ctx]);

  const messages: GenericMessage[] = useMemo(() => {
    const raw = Array.isArray((ctx as { messages?: unknown[] }).messages)
      ? ((ctx as { messages?: GenericMessage[] }).messages || [])
      : [];
    return raw;
  }, [ctx]);

  const confirmedRevenueRupees = useMemo(() => {
    const totalPaise = bookings
      .filter((b) => (b.status || "").toLowerCase() === "confirmed")
      .reduce((sum, b) => sum + (b.amountPaise || 0), 0);
    return Math.round(totalPaise / 100);
  }, [bookings]);

  const slug = ctx.business?.slug || "aura-wellness-studio";
  const publicUrlPath = `/b/${slug}`;

  const handleCopyBookingLink = () => {
    if (typeof window !== "undefined") {
      const fullUrl = `${window.location.origin}${publicUrlPath}`;
      navigator.clipboard?.writeText(fullUrl).catch(() => {});
      toast.success(`Copied ${fullUrl}`);
    }
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvName.trim()) {
      toast.error("Enter a service name");
      return;
    }
    const durationMin = Math.max(15, parseInt(srvDuration, 10) || 60);
    const bufferMin = Math.max(0, parseInt(srvBuffer, 10) || 0);
    const pricePaise = Math.max(0, (parseInt(srvPriceRupees, 10) || 0) * 100);

    ctx.addService?.({
      name: srvName.trim(),
      durationMin,
      bufferMin,
      pricePaise,
    });
    toast.success(`Added "${srvName.trim()}" (${durationMin}m + ${bufferMin}m buffer)`);
    setSrvName("");
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) {
      toast.error("Enter staff name and email");
      return;
    }
    ctx.inviteStaff?.({
      name: inviteName.trim(),
      email: inviteEmail.trim(),
      services:
        selectedInviteServices.length > 0
          ? selectedInviteServices
          : services.map((s) => s.name),
    });
    toast.success(`48h invite sent to ${inviteEmail.trim()}`);
    setInviteName("");
    setInviteEmail("");
    setSelectedInviteServices([]);
  };

  const handleCancelBookingWithReason = (bookingId: string) => {
    const reason = cancelReason.trim() || "Cancelled by studio owner";
    ctx.cancelBooking?.(bookingId, reason);
    toast.info(`Booking cancelled (${reason}). Customer notification queued.`);
  };

  const handleSendOwnerMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    const target =
      staffRoster.find((s) => s.id === selectedTargetStaffId) || staffRoster[0];
    ctx.sendDirectMessage?.({
      senderRole: "owner",
      senderName: "Studio Owner",
      recipientEmail: target?.email || "aura.staff@bookwell.in",
      targetStaffId: target?.id,
      body: msgText.trim(),
    });
    setMsgText("");
    toast.success("Message sent to staff (10m reply window)");
  };

  const uniqueStaffNames = useMemo(() => {
    const names = new Set<string>();
    staffRoster.forEach((s) => names.add(s.name));
    bookings.forEach((b) => {
      if (b.staffName) names.add(b.staffName);
    });
    return Array.from(names);
  }, [staffRoster, bookings]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111827]">
      {/* Top Bar */}
      <header className="border-b border-[#E5E7EB] bg-white px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-medium text-[#374151] hover:text-[#111827] border border-[#E5E7EB] rounded-lg px-3 py-1.5 bg-[#FAF9F6]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </Link>
            <span className="text-[#9CA3AF]">/</span>
            <span className="font-medium text-[#4B5563]">Owner Studio Workspace</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyBookingLink}
              className="rounded-xl text-xs gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Link
            </Button>
            <Link
              href={publicUrlPath}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] text-white text-xs font-medium px-3.5 py-2 hover:bg-neutral-800 transition"
            >
              Open Public Booking Page <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Workspace Header Card */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                {ctx.business?.name || "Aura Wellness & Salon Studio"}
              </h1>
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]">
                Owner
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-1 font-mono">
              Timezone: {ctx.business?.timezone || "Asia/Kolkata"} · Cancellation Cutoff:{" "}
              {ctx.business?.cancelCutoffHours || 4}h prior · 10-min slot hold active
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3.5 py-2 text-[#374151]">
              Slug: {publicUrlPath}
            </span>
            <Link
              href="/staff"
              className="text-xs font-semibold border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] rounded-xl px-3.5 py-2 text-[#111827]"
            >
              Staff View →
            </Link>
          </div>
        </section>

        {/* 4 KPI Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span>Confirmed Revenue</span>
              <span className="font-mono">₹</span>
            </div>
            <p className="text-2xl font-bold text-[#111827] mt-3">
              ₹{confirmedRevenueRupees.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span>Total Bookings</span>
              <CalendarDays className="w-4 h-4 text-[#9CA3AF]" />
            </div>
            <p className="text-2xl font-bold text-[#111827] mt-3">{bookings.length}</p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span>Active Services</span>
              <Scissors className="w-4 h-4 text-[#9CA3AF]" />
            </div>
            <p className="text-2xl font-bold text-[#111827] mt-3">{services.length}</p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span>Team Specialists</span>
              <Users className="w-4 h-4 text-[#9CA3AF]" />
            </div>
            <p className="text-2xl font-bold text-[#111827] mt-3">{staffRoster.length}</p>
          </div>
        </section>

        {/* Left Sidebar + Main Workspace Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 bg-white border border-[#E5E7EB] rounded-2xl p-2.5 space-y-1">
            {(
              [
                { id: "bookings", label: "Bookings & Calendar", count: bookings.length },
                { id: "services", label: "Services", count: services.length },
                { id: "staff", label: "Staff & Roster Info", count: staffRoster.length },
                { id: "hours", label: "Working Hours & Time Off", count: undefined },
                { id: "customers", label: "Customers", count: bookings.length },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                    active
                      ? "bg-[#111827] text-white"
                      : "text-[#374151] hover:bg-[#F9FAFB]"
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.count === "number" && (
                    <span
                      className={`text-[11px] font-mono ${
                        active ? "text-neutral-300" : "text-[#9CA3AF]"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </aside>

          {/* Main Tab Panel */}
          <div className="lg:col-span-9 space-y-6">
            {activeTab === "bookings" && (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">
                      Appointment Schedule ({viewMode === "day" ? "Day View" : "Week View"})
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Live bookings across specialists with filter and cancellation reason support.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xl border border-[#E5E7EB] p-0.5 bg-[#FAF9F6]">
                      <button
                        type="button"
                        onClick={() => setViewMode("day")}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                          viewMode === "day" ? "bg-[#111827] text-white" : "text-[#4B5563]"
                        }`}
                      >
                        Day
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("week")}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                          viewMode === "week" ? "bg-[#111827] text-white" : "text-[#4B5563]"
                        }`}
                      >
                        Week
                      </button>
                    </div>

                    <select
                      value={staffFilter}
                      onChange={(e) => setStaffFilter(e.target.value)}
                      className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-white text-xs"
                    >
                      <option value="ALL">All Staff</option>
                      {uniqueStaffNames.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>

                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-white text-xs"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="HELD">Held</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] text-[11px] font-medium text-[#6B7280]">
                        <th className="py-2.5 pr-3">Customer</th>
                        <th className="py-2.5 px-3">Service</th>
                        <th className="py-2.5 px-3">Assigned Staff</th>
                        <th className="py-2.5 px-3">Date & Time (IST)</th>
                        <th className="py-2.5 px-3">Amount</th>
                        <th className="py-2.5 pl-3 text-right">Status & Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6] text-xs">
                      {filteredBookings.map((b, idx) => (
                        <tr key={b.id || idx}>
                          <td className="py-3.5 pr-3">
                            <div className="font-semibold text-[#111827]">
                              {b.customerName || "Guest Customer"}
                            </div>
                            <div className="text-[11px] text-[#6B7280] font-mono">
                              {b.customerPhone || b.customerEmail || "—"}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-[#374151]">
                            {b.serviceName || "Service"}
                          </td>
                          <td className="py-3.5 px-3 text-[#374151]">
                            {b.staffName || "Any Specialist"}
                          </td>
                          <td className="py-3.5 px-3 font-mono text-[#374151]">
                            {b.date || "2026-12-11"} · {b.time || "11:30 AM"}
                          </td>
                          <td className="py-3.5 px-3 font-mono text-[#111827]">
                            ₹{Math.round((b.amountPaise || 0) / 100)}
                          </td>
                          <td className="py-3.5 pl-3 text-right space-x-2">
                            <span className="inline-block text-[11px] px-2.5 py-0.5 rounded-full bg-[#F3F4F6] text-[#374151] font-medium">
                              {b.status || "Confirmed"}
                            </span>
                            {(b.status || "").toLowerCase() !== "cancelled" && (
                              <button
                                type="button"
                                onClick={() => handleCancelBookingWithReason(b.id)}
                                className="text-[11px] text-red-600 hover:underline font-medium"
                              >
                                Cancel
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#374151]" />
                  <span>Cancellation Reason:</span>
                  <Input
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="h-8 max-w-xs text-xs rounded-lg"
                  />
                </div>
              </div>
            )}

            {activeTab === "services" && (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-5">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">
                    Services (Duration, Buffer & Price)
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Configure service length, post-appointment buffer, and price in INR.
                  </p>
                </div>

                <form
                  onSubmit={handleAddService}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                >
                  <div className="sm:col-span-2">
                    <Label className="text-xs font-medium">Service Name</Label>
                    <Input
                      placeholder="Keratin Smoothening"
                      value={srvName}
                      onChange={(e) => setSrvName(e.target.value)}
                      className="mt-1 h-10 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-medium">Duration (min)</Label>
                    <Input
                      type="number"
                      value={srvDuration}
                      onChange={(e) => setSrvDuration(e.target.value)}
                      className="mt-1 h-10 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-medium">Buffer (min)</Label>
                    <Input
                      type="number"
                      value={srvBuffer}
                      onChange={(e) => setSrvBuffer(e.target.value)}
                      className="mt-1 h-10 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-medium">Price (₹)</Label>
                    <div className="mt-1 flex gap-2">
                      <Input
                        type="number"
                        value={srvPriceRupees}
                        onChange={(e) => setSrvPriceRupees(e.target.value)}
                        className="h-10 rounded-xl text-xs"
                      />
                      <Button type="submit" className="h-10 rounded-xl text-xs px-3.5">
                        Add
                      </Button>
                    </div>
                  </div>
                </form>

                <div className="divide-y divide-[#F3F4F6] border-t border-[#E5E7EB]">
                  {services.map((s) => (
                    <div
                      key={s.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#111827]">{s.name}</span>
                        <span className="ml-2 text-[#6B7280] font-mono">
                          {s.durationMin || 60}m · +{s.bufferMin || 0}m buffer
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-[#111827]">
                        ₹{Math.round((s.pricePaise || 0) / 100).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "staff" && (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-5">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">
                    Staff Roster & Live Shift Info
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    View specialist roles, shift timings, busy status, and shared team email.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {staffRoster.map((st) => (
                    <div
                      key={st.id}
                      className="p-4 rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#111827]">{st.name}</span>
                        <span
                          className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${
                            st.isBusy
                              ? "bg-amber-100 text-amber-900"
                              : "bg-emerald-100 text-emerald-900"
                          }`}
                        >
                          {st.isBusy ? `Busy till ${st.busyUntil || "later"}` : "Available"}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#3E6B52]">
                        {st.specialty || st.roleTitle || "Specialist"}
                      </p>
                      <p className="text-[11px] font-mono text-[#6B7280]">
                        Shift: {st.shiftTiming || "10:00 AM - 06:00 PM"} · {st.email}
                      </p>
                      <div className="pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => ctx.toggleStaffBusyStatus?.(st.id)}
                          className="h-7 text-[11px] rounded-lg"
                        >
                          Toggle Busy / Free
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "hours" && (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">
                    Weekly Working Hours & Holidays
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Local wall-clock hours in {ctx.business?.timezone || "Asia/Kolkata"} for slot
                    generation.
                  </p>
                </div>

                <div className="divide-y divide-[#F3F4F6] text-xs">
                  {DEFAULT_WORKING_HOURS.map((wh) => (
                    <div key={wh.day} className="py-3 flex items-center justify-between">
                      <span className="font-semibold text-[#111827] flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#6B7280]" /> {wh.day}
                      </span>
                      <span
                        className={`font-mono ${
                          wh.open ? "text-[#374151]" : "text-amber-700"
                        }`}
                      >
                        {wh.hours}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "customers" && (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-3">
                <h2 className="text-base font-bold text-[#111827]">Customers Directory</h2>
                <div className="divide-y divide-[#F3F4F6] text-xs">
                  {bookings.map((b, i) => (
                    <div key={b.id || i} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-[#111827]">
                          {b.customerName || "Customer"}
                        </p>
                        <p className="text-[11px] text-[#6B7280] font-mono">
                          {b.customerPhone || "—"} · {b.customerEmail || "guest"}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-[#6B7280]">
                        {b.serviceName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Bottom Row: Invite Staff (48h) + Owner <-> Staff Messages */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
                <MailPlus className="w-4 h-4 text-[#374151]" /> Invite Staff by Email (48h)
              </h2>
              <p className="text-xs text-[#6B7280]">
                Send an invite link & assign offered services for{" "}
                {ctx.business?.name || "Aura Wellness & Salon Studio"}.
              </p>
            </div>

            <form onSubmit={handleInviteSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  placeholder="Staff name"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="h-10 rounded-xl text-xs"
                />
                <Input
                  type="email"
                  placeholder="staff@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {services.map((srv) => {
                  const picked = selectedInviteServices.includes(srv.name);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() =>
                        setSelectedInviteServices((prev) =>
                          picked ? prev.filter((x) => x !== srv.name) : [...prev, srv.name]
                        )
                      }
                      className={`text-[11px] px-2.5 py-1 rounded-full border transition ${
                        picked
                          ? "bg-[#111827] text-white border-[#111827]"
                          : "bg-[#FAF9F6] text-[#374151] border-[#E5E7EB]"
                      }`}
                    >
                      {srv.name}
                    </button>
                  );
                })}
              </div>

              <Button type="submit" className="h-10 rounded-xl text-xs font-semibold px-4">
                Send Invite
              </Button>
            </form>

            {invites.length > 0 && (
              <div className="pt-2 border-t border-[#F3F4F6] space-y-2">
                {invites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between text-xs bg-[#FAF9F6] px-3 py-2 rounded-xl"
                  >
                    <span>
                      <strong className="text-[#111827]">{inv.name}</strong> ({inv.email})
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F3F4F6] text-[#4B5563]">
                      {inv.status || "PENDING"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#374151]" /> Owner ↔ Staff Messages
              </h2>
              <p className="text-xs text-[#6B7280]">
                Coordinate shift notes, time off, and booking updates with your team.
              </p>
            </div>

            <div className="max-h-44 overflow-y-auto space-y-2.5 pr-1">
              {messages.length === 0 ? (
                <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E5E7EB] text-xs">
                  <div className="flex items-center justify-between font-semibold text-[#111827]">
                    <span>Studio Owner</span>
                    <span className="text-[10px] font-mono text-[#9CA3AF]">OWNER</span>
                  </div>
                  <p className="text-[#4B5563] mt-1">
                    Welcome to Bookwell. Accept your invite to activate your schedule and mark
                    completed or no-show sessions.
                  </p>
                </div>
              ) : (
                messages.slice(0, 6).map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E5E7EB] text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-[#111827]">
                      <span>{m.senderName}</span>
                      <span className="text-[10px] font-mono text-[#9CA3AF] uppercase">
                        {m.senderRole}
                      </span>
                    </div>
                    <p className="text-[#374151] mt-1">{m.body}</p>
                    {m.replyEta && (
                      <p className="text-[10px] font-mono text-[#3E6B52] mt-1">{m.replyEta}</p>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendOwnerMessage} className="flex items-center gap-2">
              <select
                value={selectedTargetStaffId}
                onChange={(e) => setSelectedTargetStaffId(e.target.value)}
                className="h-10 px-2.5 rounded-xl border border-[#E5E7EB] bg-white text-xs max-w-[140px]"
              >
                {staffRoster.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
              <Input
                placeholder="Write a message to staff..."
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                className="h-10 rounded-xl text-xs"
              />
              <Button
                type="submit"
                className="h-10 rounded-xl bg-[#3E6B52] hover:bg-[#325843] text-white text-xs px-4"
              >
                Send
              </Button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
