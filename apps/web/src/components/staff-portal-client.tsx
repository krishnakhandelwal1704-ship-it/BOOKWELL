"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useBookwell } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  MessageSquare,
  Send,
  Sparkles,
  UserX,
  Users,
} from "lucide-react";

interface StaffShiftSlot {
  day: string;
  hours: string;
  status: "Available" | "Booked" | "Break";
}

interface AuraStaffProfile {
  id: string;
  businessId: string;
  name: string;
  email: string;
  specialty: string;
  roleTitle: string;
  shiftTiming: string;
  busyUntil?: string;
  isBusy?: boolean;
  timetable: StaffShiftSlot[];
}

interface BookingItem {
  id: string;
  businessId?: string;
  staffId?: string;
  assignedStaff?: string;
  customerName?: string;
  serviceName?: string;
  service?: string;
  date?: string;
  startsAt?: string;
  time?: string;
  status?: string;
}

interface MessageRecord {
  id: string;
  businessId: string;
  senderRole: "owner" | "staff";
  senderName: string;
  recipientEmail?: string;
  targetStaffId?: string;
  body: string;
  replyEta?: string;
  createdAt: string;
}

export default function StaffPortalClient() {
  const {
    business,
    bookings,
    auraStaffRoster,
    toggleStaffBusyStatus,
    updateBookingStatus,
    messages,
    sendDirectMessage,
  } = useBookwell();

  const roster = useMemo(
    () => (auraStaffRoster || []) as unknown as AuraStaffProfile[],
    [auraStaffRoster]
  );

  const [selectedStaffId, setSelectedStaffId] = useState<string>("aura-st-1");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [busyUntilInput, setBusyUntilInput] = useState<string>("05:00 PM");
  const [msgText, setMsgText] = useState<string>("");

  const activeMember = useMemo(
    () => roster.find((s) => s.id === selectedStaffId) || roster[0],
    [roster, selectedStaffId]
  );

  const bookingList = (bookings || []) as BookingItem[];
  const messageList = (messages || []) as MessageRecord[];

  const myBookings = useMemo(() => {
    return bookingList.filter((b) => {
      if (b.businessId && b.businessId !== business.id) return false;
      if (statusFilter !== "all" && (b.status || "confirmed") !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [bookingList, business.id, statusFilter]);

  const bizMessages = useMemo(
    () => messageList.filter((m) => m.businessId === business.id),
    [messageList, business.id]
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111827]">
      <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111827] bg-[#FAF9F6] hover:bg-[#F3F4F6] border border-[#E5E7EB] px-3 py-1.5 rounded-lg transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-[#3E6B52]" />
                <span className="font-semibold text-sm">{business.name}</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#EDF3EF] text-[#3E6B52]">
                  Staff Portal · 5 Specialists
                </span>
              </div>
              <p className="text-[11px] text-[#6B7280]">
                Shared Email: <span className="font-mono">aura.staff@bookwell.in</span> ·{" "}
                {business.timezone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <Link href="/owner" className="font-medium text-[#3E6B52] hover:underline">
              Owner Portal
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* 1. 5 Aura Staff Members: Identity, Specialty, Shift & Timetable */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#3E6B52]" />
                <h1 className="text-base font-semibold">
                  Aura Staff Roster, Specialties & Timetables
                </h1>
              </div>
              <p className="text-xs text-[#6B7280] mt-0.5">
                All 5 specialists share <span className="font-mono">aura.staff@bookwell.in</span>. Select a member to view shift timetable or toggle busy status.
              </p>
            </div>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-[#FAF9F6] border border-[#E5E7EB] text-[#6B7280]">
              {roster.length} connected staff
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            {roster.map((member) => {
              const selected = activeMember?.id === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setSelectedStaffId(member.id)}
                  className={`text-left p-3.5 rounded-xl border transition ${
                    selected
                      ? "bg-[#EDF3EF]/70 border-[#3E6B52]"
                      : "bg-[#FAF9F6] border-[#E5E7EB] hover:border-[#3E6B52]/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-[#111827]">{member.name}</span>
                    {member.isBusy ? (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                        Busy
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white text-[#3E6B52] border border-[#E5E7EB]">
                        Free
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#3E6B52] font-medium mt-1">
                    {member.specialty}
                  </p>
                  <p className="text-[10px] font-mono text-[#6B7280] mt-1">
                    {member.shiftTiming}
                  </p>
                  <p className="text-[10px] font-mono text-[#6B7280] truncate mt-0.5">
                    {member.email}
                  </p>
                </button>
              );
            })}
          </div>

          {activeMember && (
            <div className="mt-5 pt-5 border-t border-[#E5E7EB] grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
              <div className="lg:col-span-2">
                <div className="flex items-center gap-2 mb-2.5">
                  <Clock className="w-4 h-4 text-[#3E6B52]" />
                  <h2 className="text-sm font-semibold">
                    {activeMember.name} — Weekly Timetable & Shift
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {activeMember.timetable.map((slot) => (
                    <div
                      key={slot.day}
                      className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E5E7EB] text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{slot.day}</span>
                        <span className="font-mono text-[10px] text-[#3E6B52]">
                          {slot.status}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-[#6B7280] mt-1">{slot.hours}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E7EB] space-y-2.5">
                <Label className="text-xs font-semibold">
                  Live Status for {activeMember.name}
                </Label>
                <p className="text-[11px] text-[#6B7280]">
                  {activeMember.isBusy
                    ? `Busy until ${activeMember.busyUntil || "later"} — customers see busy notice.`
                    : "Currently free for appointments."}
                </p>
                <Input
                  value={busyUntilInput}
                  onChange={(e) => setBusyUntilInput(e.target.value)}
                  placeholder="Free after e.g. 05:00 PM"
                  className="h-9 text-xs bg-white rounded-lg"
                />
                <Button
                  type="button"
                  onClick={() => {
                    toggleStaffBusyStatus?.(activeMember.id, !activeMember.isBusy, busyUntilInput);
                    toast.success("Updated specialist availability");
                  }}
                  className="w-full h-9 text-xs bg-[#111827] hover:bg-neutral-800 text-white rounded-lg"
                >
                  {activeMember.isBusy ? "Mark Free Now" : "Mark Busy (Set Free Time)"}
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* 2. Schedule & Status Updates */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold">Assigned Schedule</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Mark appointments as completed or no-show.
              </p>
            </div>
            <select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 text-xs rounded-xl border border-[#E5E7EB] bg-white"
            >
              <option value="all">All statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="no_show">No-show</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                  <th className="py-2.5 pr-4 font-medium">Customer</th>
                  <th className="py-2.5 pr-4 font-medium">Service</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {myBookings.map((b) => (
                  <tr key={b.id} className="border-b border-[#F3F4F6]">
                    <td className="py-3 pr-4 font-medium">{b.customerName || "Guest"}</td>
                    <td className="py-3 pr-4">{b.serviceName || b.service || "Appointment"}</td>
                    <td className="py-3 pr-4">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#EDF3EF] text-[#3E6B52]">
                        {b.status || "confirmed"}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        onClick={() => {
                          updateBookingStatus(b.id, "completed");
                          toast.success("Marked completed");
                        }}
                      >
                        <CheckCircle2 className="w-3 h-3 mr-1 text-[#3E6B52]" /> Completed
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        onClick={() => {
                          updateBookingStatus(b.id, "no_show");
                          toast.info("Marked no-show");
                        }}
                      >
                        <UserX className="w-3 h-3 mr-1 text-[#991B1B]" /> No-show
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. Connected Owner <-> Staff Messaging with 10m Reply Window */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#3E6B52]" />
              <div>
                <h2 className="text-base font-semibold">Owner ↔ Staff Live Thread</h2>
                <p className="text-xs text-[#6B7280]">
                  Connected with Owner Portal — staff replies arrive automatically within a 10m shift window.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-full bg-[#EDF3EF] text-[#3E6B52]">
              <Sparkles className="w-3 h-3" /> 10m Auto-Reply Enabled
            </span>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-2 pr-1 mb-4">
            {bizMessages.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E5E7EB] text-xs"
              >
                <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                  <span className="font-semibold text-[#111827]">{m.senderName}</span>
                  <span className="font-mono text-[10px] text-[#3E6B52]">
                    {m.replyEta || m.senderRole.toUpperCase()}
                  </span>
                </div>
                <p className="mt-1 text-[#111827]">{m.body}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!msgText.trim()) return;
              sendDirectMessage({
                senderRole: "staff",
                senderName: `${activeMember?.name || "Aura Staff"} (${activeMember?.specialty || "Specialist"})`,
                recipientEmail: undefined,
                body: msgText,
              });
              setMsgText("");
              toast.success("Message sent");
            }}
            className="flex gap-2"
          >
            <Input
              placeholder={`Message owner as ${activeMember?.name || "Staff"}...`}
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              className="h-10 text-xs rounded-xl"
            />
            <Button
              type="submit"
              className="h-10 px-4 text-xs bg-[#3E6B52] hover:bg-[#325843] text-white rounded-xl"
            >
              <Send className="w-3.5 h-3.5 mr-1" /> Send
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
}
