"use client";

import NightLightsBackground from "@/components/NightLightsBackground";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  LogOut,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import {
  RazorpayCheckoutModal,
  type RazorpayModalPayload,
} from "@/components/razorpay-checkout-modal";
import { useBookwell } from "@/lib/store";

interface CustomerBooking {
  id: string;
  serviceName: string;
  staffName?: string;
  date: string;
  time: string;
  status: string;
  amount?: number;
  customerEmail: string;
  businessSlug?: string;
  businessName?: string;
  paymentId?: string;
}

interface BusinessOption {
  slug: string;
  name: string;
  category?: string;
  city?: string;
}

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
}

interface RazorpayConstructor {
  new (options: {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    prefill: { email: string };
    theme: { color: string };
    handler: (response: RazorpaySuccessResponse) => void;
    modal: { ondismiss: () => void };
  }): RazorpayInstance;
}

const CHECKOUT_SERVICES = [
  { id: "srv-1", name: "Haircut & Styling", duration: "45 mins", price: 799 },
  { id: "srv-2", name: "Skin Consultation & Facial", duration: "60 mins", price: 1499 },
  { id: "srv-3", name: "Express Wellness Session", duration: "30 mins", price: 599 },
];

const CHECKOUT_SLOTS = ["10:30 AM", "12:30 PM", "03:00 PM", "05:30 PM"];

function getStorageKeys(email: string) {
  const normalized = email.trim().toLowerCase();
  const safe = encodeURIComponent(normalized);
  return {
    bookingsKey: `bw_customer_${safe}_bookings_v1`,
    searchesKey: `bw_customer_${safe}_searches_v1`,
  };
}

function getDefaultDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function slugifyCompanyInput(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CustomerPortalPage() {
  const router = useRouter();
  const { registeredBusinesses, switchBusiness, logout } = useBookwell() as unknown as {
    registeredBusinesses?: Array<{
      slug?: string;
      name?: string;
      category?: string;
      city?: string;
    }>;
    switchBusiness?: (slug: string) => void;
    logout?: () => void;
  };

  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [companySearch, setCompanySearch] = useState<string>("");
  const [selectedCompanySlug, setSelectedCompanySlug] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [personalBookings, setPersonalBookings] = useState<CustomerBooking[]>([]);
  const [ready, setReady] = useState<boolean>(false);

  const [selectedServiceId, setSelectedServiceId] = useState<string>(CHECKOUT_SERVICES[0].id);
  const [selectedSlot, setSelectedSlot] = useState<string>(CHECKOUT_SLOTS[0]);
  const [bookingDate, setBookingDate] = useState<string>("");
  const [checkoutMessage, setCheckoutMessage] = useState<string>("");
  const [isPaying, setIsPaying] = useState<boolean>(false);

  const [sandboxModalOpen, setSandboxModalOpen] = useState<boolean>(false);
  const [sandboxPayload, setSandboxPayload] = useState<RazorpayModalPayload | null>(null);

  const companyList = useMemo<BusinessOption[]>(() => {
    const raw = Array.isArray(registeredBusinesses) ? registeredBusinesses : [];
    const seen = new Set<string>();
    const options: BusinessOption[] = [];
    for (const item of raw) {
      const slug = (item.slug || "").trim().toLowerCase();
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      options.push({
        slug,
        name: item.name || slug,
        category: item.category,
        city: item.city,
      });
    }
    return options;
  }, [registeredBusinesses]);

  const matchingCompanies = useMemo(() => {
    const q = companySearch.trim().toLowerCase();
    if (!q) return companyList;
    return companyList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.category || "").toLowerCase().includes(q) ||
        (c.city || "").toLowerCase().includes(q)
    );
  }, [companyList, companySearch]);

  const activeCompany = useMemo(() => {
    if (selectedCompanySlug) {
      const found = companyList.find((c) => c.slug === selectedCompanySlug);
      if (found) return found;
      return { slug: selectedCompanySlug, name: selectedCompanySlug };
    }
    return null;
  }, [companyList, selectedCompanySlug]);

  const persistBookings = (email: string, list: CustomerBooking[]) => {
    setPersonalBookings(list);
    try {
      const { bookingsKey } = getStorageKeys(email);
      window.localStorage.setItem(bookingsKey, JSON.stringify(list));
    } catch {}
  };

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      try {
        const activeEmail = (window.localStorage.getItem("bw_active_customer_email") || "")
          .trim()
          .toLowerCase();

        if (!activeEmail) {
          router.replace("/login?role=customer&redirect=/customer");
          return;
        }

        const { bookingsKey, searchesKey } = getStorageKeys(activeEmail);
        const savedSearches = JSON.parse(window.localStorage.getItem(searchesKey) || "[]");
        const savedPersonal = JSON.parse(window.localStorage.getItem(bookingsKey) || "[]");
        const fallbackDate = getDefaultDateString();

        // Strictly isolate records belonging only to this customer email
        const strictList: CustomerBooking[] = (Array.isArray(savedPersonal) ? savedPersonal : [])
          .filter(
            (item: CustomerBooking) =>
              (item.customerEmail || "").trim().toLowerCase() === activeEmail
          )
          .map((item: CustomerBooking) => ({
            ...item,
            customerEmail: activeEmail,
          }));

        if (!active) return;
        setCustomerEmail(activeEmail);
        setRecentSearches(Array.isArray(savedSearches) ? savedSearches : []);
        setPersonalBookings(strictList);
        setBookingDate((prev) => prev || fallbackDate);
        setReady(true);
      } catch {
        router.replace("/login?role=customer&redirect=/customer");
      }
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [router]);

  const activeService = useMemo(
    () => CHECKOUT_SERVICES.find((s) => s.id === selectedServiceId) || CHECKOUT_SERVICES[0],
    [selectedServiceId]
  );

  const handleOpenCompanyBooking = (slug: string, name?: string) => {
    const cleanSlug = slugifyCompanyInput(slug);
    if (!cleanSlug) return;
    setSelectedCompanySlug(cleanSlug);
    if (typeof switchBusiness === "function") {
      switchBusiness(cleanSlug);
    }
    if (customerEmail) {
      const label = name || cleanSlug;
      const next = [
        label,
        ...recentSearches.filter((s) => s.toLowerCase() !== label.toLowerCase()),
      ].slice(0, 8);
      setRecentSearches(next);
      try {
        const { searchesKey } = getStorageKeys(customerEmail);
        window.localStorage.setItem(searchesKey, JSON.stringify(next));
      } catch {}
    }
    router.push(`/b/${cleanSlug}`);
  };

  const handleCompanySearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = companySearch.trim();
    if (!cleaned) return;
    if (matchingCompanies.length > 0) {
      setSelectedCompanySlug(matchingCompanies[0].slug);
      return;
    }
    const slug = slugifyCompanyInput(cleaned);
    if (slug) {
      setSelectedCompanySlug(slug);
    }
  };

  const finalizeBookingRecord = (statusLabel: string, paymentId?: string) => {
    const chosenDate = bookingDate || getDefaultDateString();
    const newBooking: CustomerBooking = {
      id: `bk_${Date.now()}`,
      serviceName: activeService.name,
      staffName: "Dedicated Specialist",
      date: chosenDate,
      time: selectedSlot,
      status: statusLabel,
      amount: activeService.price,
      customerEmail,
      businessSlug: activeCompany?.slug,
      businessName: activeCompany?.name,
      paymentId,
    };

    const updated = [newBooking, ...personalBookings];
    persistBookings(customerEmail, updated);
    setCheckoutMessage(
      `Booked "${activeService.name}"${activeCompany ? ` at ${activeCompany.name}` : ""} on ${chosenDate} at ${selectedSlot} (${statusLabel}) under ${customerEmail}.`
    );
  };

  const handleLiveCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerEmail || isPaying) return;
    setIsPaying(true);
    setCheckoutMessage("");

    try {
      const orderRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: activeService.price,
          customerEmail,
          serviceName: activeService.name,
          businessSlug: activeCompany?.slug,
        }),
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok) {
        setCheckoutMessage(orderData.error || "Unable to start Razorpay checkout.");
        setIsPaying(false);
        return;
      }

      if (orderData.sandboxFallback || !orderData.keyId) {
        setSandboxPayload({
          orderId: orderData.orderId,
          amount: orderData.amount || activeService.price * 100,
          currency: orderData.currency || "INR",
          businessName: activeCompany?.name || "Bookwell",
          description: `${activeService.name} · ${selectedSlot}`,
          customerEmail,
        });
        setSandboxModalOpen(true);
        setIsPaying(false);
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      const RazorpayCtor = (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;

      if (!loaded || !RazorpayCtor) {
        setCheckoutMessage("Razorpay checkout script failed to load.");
        setIsPaying(false);
        return;
      }

      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: activeCompany?.name || "Bookwell",
        description: `${activeService.name} (${selectedSlot})`,
        order_id: orderData.orderId,
        prefill: { email: customerEmail },
        theme: { color: "#111827" },
        handler: async (paymentResp) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(paymentResp),
          });
          const verifyData = await verifyRes.json();
          if (verifyRes.ok && verifyData.verified) {
            finalizeBookingRecord("PAID · RAZORPAY VERIFIED", verifyData.paymentId);
          } else {
            setCheckoutMessage("Payment verification failed. Please contact support.");
          }
          setIsPaying(false);
        },
        modal: {
          ondismiss: () => {
            setCheckoutMessage("Razorpay payment window closed. 10-minute hold not finalized.");
            setIsPaying(false);
          },
        },
      });

      rzp.open();
    } catch {
      setCheckoutMessage("Checkout error occurred. Please try again.");
      setIsPaying(false);
    }
  };

  const handleSandboxSuccess = async (paymentResp: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    method: string;
  }) => {
    setSandboxModalOpen(false);
    const verifyRes = await fetch("/api/razorpay/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...paymentResp,
        sandboxFallback: true,
      }),
    });
    const verifyData = await verifyRes.json();
    finalizeBookingRecord(
      `PAID · ${paymentResp.method} VERIFIED`,
      verifyData.paymentId || paymentResp.razorpay_payment_id
    );
  };

  const handleAddSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchQuery.trim();
    if (!cleaned || !customerEmail) return;
    const next = [
      cleaned,
      ...recentSearches.filter((s) => s.toLowerCase() !== cleaned.toLowerCase()),
    ].slice(0, 8);
    setRecentSearches(next);
    setSearchQuery("");
    try {
      const { searchesKey } = getStorageKeys(customerEmail);
      window.localStorage.setItem(searchesKey, JSON.stringify(next));
    } catch {}
  };

  const handleRemoveSearch = (item: string) => {
    if (!customerEmail) return;
    const next = recentSearches.filter((s) => s !== item);
    setRecentSearches(next);
    try {
      const { searchesKey } = getStorageKeys(customerEmail);
      window.localStorage.setItem(searchesKey, JSON.stringify(next));
    } catch {}
  };

  const handleSignOut = () => {
    try {
      window.localStorage.removeItem("bw_active_customer_email");
    } catch {}
    logout?.();
    router.push("/login?role=customer&redirect=/customer");
  };

  const filteredBookings = useMemo(() => {
    const mine = personalBookings.filter(
      (b) => (b.customerEmail || "").trim().toLowerCase() === customerEmail
    );
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mine;
    return mine.filter(
      (b) =>
        b.serviceName.toLowerCase().includes(q) ||
        (b.staffName || "").toLowerCase().includes(q) ||
        (b.businessName || "").toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q) ||
        b.time.toLowerCase().includes(q)
    );
  }, [personalBookings, searchQuery, customerEmail]);

  if (!ready) {
    return (
      <div className="min-h-screen p-8 text-xs text-[#6B7280] bg-[#020713] relative overflow-hidden">
        <NightLightsBackground />
        Verifying your private customer session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111827]">
      <RazorpayCheckoutModal
        open={sandboxModalOpen}
        payload={sandboxPayload}
        onClose={() => {
          setSandboxModalOpen(false);
          setCheckoutMessage("Payment popup closed. Slot hold was not completed.");
        }}
        onSuccess={handleSandboxSuccess}
      />

      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Private Customer Account · Strictly Isolated</span>
            </div>
            <h1 className="text-lg font-bold text-[#111827]">{customerEmail}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="#company-search"
              className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
            >
              Find Company
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] transition hover:bg-[#F8F9FA]"
            >
              <span>Back to home</span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] transition hover:bg-[#F8F9FA]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section
            id="company-search"
            className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs"
          >
            <div className="flex items-center justify-between border-b border-[#F3F4F6] pb-3.5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Step 1 · Choose Your Company</span>
                </div>
                <h2 className="mt-0.5 text-sm font-bold text-[#111827]">
                  Search &amp; Open Company Booking Page
                </h2>
              </div>
              {activeCompany && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                  Selected: {activeCompany.name}
                </span>
              )}
            </div>

            <form onSubmit={handleCompanySearchSubmit} className="mt-3.5 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  placeholder="Search company name, city, service category, or slug..."
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] py-2 pl-9 pr-3 text-xs text-[#111827] outline-none focus:border-[#111827] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
              >
                Search
              </button>
            </form>

            {matchingCompanies.length > 0 ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {matchingCompanies.map((comp) => {
                  const isSelected = activeCompany?.slug === comp.slug;
                  return (
                    <div
                      key={comp.slug}
                      className={`flex items-center justify-between rounded-xl border p-3 transition ${
                        isSelected
                          ? "border-[#111827] bg-stone-50"
                          : "border-[#E5E7EB] bg-white hover:bg-[#FAF9F6]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedCompanySlug(comp.slug)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-xs font-bold text-[#111827]">
                          {comp.name}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#6B7280]">
                          {[comp.category, comp.city, `/b/${comp.slug}`].filter(Boolean).join(" · ")}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenCompanyBooking(comp.slug, comp.name)}
                        className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-neutral-800"
                      >
                        <span>Book</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-[#E5E7EB] bg-[#FAF9F6] p-3 text-xs text-[#6B7280]">
                {companySearch.trim() ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      No listed match for &ldquo;{companySearch.trim()}&rdquo;. Open slug directly:
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenCompanyBooking(slugifyCompanyInput(companySearch), companySearch.trim())
                      }
                      className="rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
                    >
                      Open /b/{slugifyCompanyInput(companySearch)}
                    </button>
                  </div>
                ) : (
                  <span>Type a company name above to search and book with your chosen business.</span>
                )}
              </div>
            )}
          </section>

                    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827]">My Bookings</h2>
              <span className="text-xs text-[#6B7280]">{filteredBookings.length} records</span>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#E5E7EB] bg-[#FAF9F6] p-6 text-center">
                <p className="text-xs font-medium text-[#374151]">
                  No bookings found for {customerEmail} yet.
                </p>
                <p className="mt-1 text-[11px] text-[#6B7280]">
                  Search your company above and open its booking page to book a slot.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {filteredBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-3.5"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#111827]">
                        {booking.serviceName}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[#6B7280]">
                        {booking.businessName && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#111827]">
                            <Building2 className="h-3 w-3" />
                            {booking.businessName}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {booking.date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {booking.time}
                        </span>
                        {booking.staffName && (
                          <span className="inline-flex items-center gap-1">
                            <UserCheck className="h-3 w-3" />
                            {booking.staffName}
                          </span>
                        )}
                      </div>
                      {booking.paymentId && (
                        <div className="mt-1 text-[10px] font-medium text-emerald-800">
                          Payment ID: {booking.paymentId}
                        </div>
                      )}
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        {booking.status}
                      </span>
                      {typeof booking.amount === "number" && (
                        <div className="mt-1 text-xs font-bold text-[#111827]">
                          ₹{booking.amount}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-[#111827]">My Recent Searches</h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Saved only for {customerEmail} in your private browser scope.
            </p>

            <form onSubmit={handleAddSearch} className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search service or filter my bookings..."
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] py-2 pl-9 pr-3 text-xs text-[#111827] outline-none focus:border-[#111827] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
              >
                Save
              </button>
            </form>

            {recentSearches.length === 0 ? (
              <p className="mt-3 text-xs text-[#6B7280]">
                No recent searches for this account yet.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {recentSearches.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#111827]"
                  >
                    <button
                      type="button"
                      onClick={() => setSearchQuery(item)}
                      className="hover:underline"
                    >
                      {item}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSearch(item)}
                      aria-label={`Remove ${item}`}
                      className="text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#111827]" />
              <h2 className="text-sm font-bold text-[#111827]">Account &amp; Privacy Info</h2>
            </div>
            <p className="mt-1 text-xs text-[#6B7280]">
              How your customer session and data isolation work on this device.
            </p>

            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-[#F3F4F6] pb-2">
                <dt className="text-[#6B7280]">Signed-in Customer</dt>
                <dd className="font-semibold text-[#111827]">{customerEmail}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#F3F4F6] pb-2">
                <dt className="text-[#6B7280]">Personal Bookings</dt>
                <dd className="font-semibold text-[#111827]">{filteredBookings.length}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#F3F4F6] pb-2">
                <dt className="text-[#6B7280]">Saved Search Terms</dt>
                <dd className="font-semibold text-[#111827]">{recentSearches.length}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#6B7280]">Cross-User Data Access</dt>
                <dd className="font-semibold text-emerald-700">Blocked (Per-Email Scope)</dd>
              </div>
            </dl>
          </section>
        </aside>
      </main>
    </div>
  );
}
