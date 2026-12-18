"use client";

import NightLightsBackground from "@/components/NightLightsBackground";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WelcomeHero } from "@/components/welcome-hero";
import { useBookwell } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Clock, Plus, Scissors, Trash2, Users } from "lucide-react";

const TIMEZONES = [
  "Asia/Kolkata",
  "America/New_York",
  "Europe/London",
  "Asia/Dubai",
  "Asia/Singapore",
];

interface DraftStaff {
  name: string;
  role: string;
}

interface DraftService {
  name: string;
  durationMin: string;
  priceRupees: string;
}

function slugifyBusinessName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "new-workspace"
  );
}



export default function SignupWorkspacePage() {
  const router = useRouter();
  const ctx = useBookwell() as unknown as {
    business: { name: string; slug?: string; timezone: string };
    createNewWorkspace?: (input: {
      name: string;
      slug: string;
      timezone: string;
      staffCount: number;
      staffMembers: Array<{ name: string; role: string; email?: string }>;
      services: Array<{ name: string; durationMin: number; bufferMin?: number; priceRupees: number }>;
      startTime: string;
      endTime: string;
    }) => void;
    loginAs?: (role: "owner" | "staff") => void;
  };

  const [businessName, setBusinessName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [timezone, setTimezone] = useState(ctx.business?.timezone || "Asia/Kolkata");

  // Timing
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("19:00");

  // Staff count & members
  const [staffCount, setStaffCount] = useState<number>(2);
  const [staffMembers, setStaffMembers] = useState<DraftStaff[]>([
    { name: "", role: "Lead Specialist" },
    { name: "", role: "Specialist" },
  ]);

  // Services
  const [services, setServices] = useState<DraftService[]>([
    { name: "", durationMin: "45", priceRupees: "999" },
  ]);

  const handleBusinessNameChange = (val: string) => {
    setBusinessName(val);
    if (!slugTouched) {
      setSlug(slugifyBusinessName(val));
    }
  };

  const handleStaffCountChange = (raw: string) => {
    const count = Math.max(0, Math.min(15, Number(raw) || 0));
    setStaffCount(count);
    setStaffMembers((prev) => {
      if (count <= prev.length) return prev.slice(0, count);
      const extra = Array.from({ length: count - prev.length }, (_, i) => ({
        name: "",
        role: prev.length + i === 0 ? "Lead Specialist" : "Specialist",
      }));
      return [...prev, ...extra];
    });
  };

  const updateStaffRow = (index: number, patch: Partial<DraftStaff>) => {
    setStaffMembers((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const addServiceRow = () => {
    setServices((prev) => [...prev, { name: "", durationMin: "45", priceRupees: "599" }]);
  };

  const removeServiceRow = (index: number) => {
    setServices((prev) => prev.filter((_, i) => i !== index));
  };

  const updateServiceRow = (index: number, patch: Partial<DraftService>) => {
    setServices((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = businessName.trim();
    if (!cleanName) {
      toast.error("Please enter a new workspace / business name.");
      return;
    }

    const cleanSlug =
      slugifyBusinessName(slug || cleanName) || `workspace-${Date.now().toString(36)}`;

    const cleanServices = services
      .map((s) => ({
        name: s.name.trim(),
        durationMin: Math.max(15, Number(s.durationMin) || 45),
        bufferMin: 10,
        priceRupees: Math.max(0, Number(s.priceRupees) || 0),
      }))
      .filter((s) => s.name.length > 0);

    ctx.createNewWorkspace?.({
      name: cleanName,
      slug: cleanSlug,
      timezone,
      staffCount,
      staffMembers,
      services: cleanServices,
      startTime,
      endTime,
    });

    ctx.loginAs?.("owner");
    toast.success(`New workspace "${cleanName}" created and logged in!`);
    router.push("/owner");
  };

  return (
    <div className="relative min-h-screen text-[#111827] overflow-x-hidden bg-[#020713] relative overflow-hidden">
      <NightLightsBackground /><div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(34,197,94,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,197,94,0.18) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
        <WelcomeHero subtitle="Create a brand-new isolated workspace with your own staff, services, and working hours." />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col justify-between px-4 sm:px-8 py-6 lg:pr-[570px]">
        <div className="flex items-center justify-between max-w-2xl w-full">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white text-[#111827] hover:bg-neutral-100 px-4 py-2 rounded-xl shadow-xs transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
          <Link href="/login" className="text-xs text-[#38BDF8] hover:underline font-semibold">
            Existing Workspace Sign in
          </Link>
        </div>

        <div className="my-auto py-4 max-w-2xl w-full">
          <div className="bg-white rounded-3xl p-7 sm:p-9 shadow-2xl border border-white/20">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] leading-tight">
              Create new workspace
            </h1>
            <p className="text-sm text-[#6B7280] mt-2">
              Starts completely fresh without previous workspace data. Add your staff, services, and timing.
            </p>

            <form onSubmit={handleCreate} className="mt-6 space-y-6">
              {/* Business Name & Slug */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wide text-[#111827]">
                    New Workspace / Business Name
                  </Label>
                  <Input
                    value={businessName}
                    onChange={(e) => handleBusinessNameChange(e.target.value)}
                    placeholder="e.g. Vedant Coaching or Studio X"
                    className="mt-1.5 h-11 rounded-2xl text-sm font-medium px-4"
                    required
                  />
                </div>

                <div>
                  <Label className="text-xs font-bold uppercase tracking-wide text-[#111827]">
                    Booking Slug
                  </Label>
                  <div className="mt-1.5 flex items-center rounded-2xl border border-[#D1D5DB] bg-white overflow-hidden">
                    <span className="px-3 text-xs font-mono text-[#6B7280] bg-[#FAF9F6] h-11 flex items-center border-r border-[#E5E7EB]">
                      /b/
                    </span>
                    <input
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value);
                      }}
                      placeholder="new-workspace"
                      className="w-full h-11 px-3 text-xs font-mono font-semibold text-[#111827] focus:outline-none"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Staff Count & Timing */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-4">
                <div>
                  <Label className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-[#111827]">
                    <Users className="w-3.5 h-3.5 text-[#38BDF8]" /> Staff Count
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    max={15}
                    value={staffCount}
                    onChange={(e) => handleStaffCountChange(e.target.value)}
                    className="mt-1.5 h-10 rounded-xl bg-white text-xs font-semibold"
                  />
                </div>

                <div>
                  <Label className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-[#111827]">
                    <Clock className="w-3.5 h-3.5 text-[#38BDF8]" /> Start Time
                  </Label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="mt-1.5 h-10 rounded-xl bg-white text-xs font-semibold"
                  />
                </div>

                <div>
                  <Label className="text-[11px] font-bold uppercase text-[#111827]">
                    End Time
                  </Label>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="mt-1.5 h-10 rounded-xl bg-white text-xs font-semibold"
                  />
                </div>

                <div>
                  <Label className="text-[11px] font-bold uppercase text-[#111827]">
                    Time Zone
                  </Label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="mt-1.5 w-full h-10 px-2.5 rounded-xl border border-[#D1D5DB] bg-white text-xs font-semibold text-[#111827]"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Staff Members */}
              {staffCount > 0 && (
                <div className="space-y-2.5 rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-[#111827]">
                      Staff Details ({staffCount})
                    </span>
                    <span className="text-[11px] text-[#6B7280]">
                      Timing: {startTime} – {endTime}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {staffMembers.map((member, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Input
                          value={member.name}
                          onChange={(e) => updateStaffRow(idx, { name: e.target.value })}
                          placeholder={`Staff #${idx + 1} Name`}
                          className="h-10 rounded-xl bg-white text-xs"
                        />
                        <Input
                          value={member.role}
                          onChange={(e) => updateStaffRow(idx, { role: e.target.value })}
                          placeholder="Role / Specialty"
                          className="h-10 rounded-xl bg-white text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Services */}
              <div className="space-y-2.5 rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#111827]">
                    <Scissors className="w-3.5 h-3.5 text-[#38BDF8]" /> Workspace Services
                  </span>
                  <button
                    type="button"
                    onClick={addServiceRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-neutral-800"
                  >
                    <Plus className="w-3 h-3" /> Add Service
                  </button>
                </div>

                <div className="space-y-2">
                  {services.map((srv, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <Input
                        value={srv.name}
                        onChange={(e) => updateServiceRow(idx, { name: e.target.value })}
                        placeholder="Service name (leave blank for none)"
                        className="sm:col-span-6 h-10 rounded-xl bg-white text-xs"
                      />
                      <Input
                        type="number"
                        min={15}
                        value={srv.durationMin}
                        onChange={(e) => updateServiceRow(idx, { durationMin: e.target.value })}
                        placeholder="Mins"
                        className="sm:col-span-2 h-10 rounded-xl bg-white text-xs"
                      />
                      <Input
                        type="number"
                        min={0}
                        value={srv.priceRupees}
                        onChange={(e) => updateServiceRow(idx, { priceRupees: e.target.value })}
                        placeholder="₹ Price"
                        className="sm:col-span-3 h-10 rounded-xl bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeServiceRow(idx)}
                        aria-label="Remove service"
                        className="sm:col-span-1 flex h-10 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 rounded-2xl bg-[#111827] hover:bg-neutral-800 text-white text-sm font-bold"
              >
                Create &amp; Login to New Workspace
              </Button>
            </form>
          </div>
        </div>

        <div className="text-[11px] text-[#38BDF8]/70 max-w-2xl">
          Existing workspace? Use <Link href="/login" className="underline">Sign in</Link> to log in directly with your workspace/business name.
        </div>
      </div>
    </div>
  );
}
