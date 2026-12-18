"use client";

import ThemeToggle from "@/components/ThemeToggle";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import {
  ScrollReveal,
  ParallaxBackdrop,
  HorizontalFeatureShowcase,
} from "@/components/scroll-stage";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ArrowRight,
  Check,
  Clock,
  Shield,
  CreditCard,
  Users,
  Calendar,
} from "lucide-react";
import { useBookwell } from "@/lib/store";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "How does Bookwell prevent two customers from booking the same slot?",
    a: "When a customer selects a time slot, Bookwell places a 10-minute hold on that staff member's slot while Razorpay checkout completes, backed by database-level overlap exclusion constraints.",
  },
  {
    q: "Do my customers need to create an account before booking?",
    a: "No. Customers visit your public link (bookwell.app/b/your-slug), pick a service, specialist, and slot, enter their contact details, and pay online without creating a password.",
  },
  {
    q: "Can staff members view my revenue or other employees' schedules?",
    a: "Never. Staff members sign in to an isolated Staff Portal scoped strictly to their assigned appointments and personal time-off blocks.",
  },
  {
    q: "How are time zones and cancellation cutoffs handled?",
    a: "All bookings are stored in UTC and rendered in your business's IANA time zone (such as Asia/Kolkata). Customers receive a self-serve cancellation link valid up to your configured cutoff window.",
  },
];

const SHOWCASE_STEPS = [
  {
    tag: "STEP 01 • SLOTS",
    metric: "Buffer + Holiday Aware",
    title: "Compute conflict-free slots automatically",
    description:
      "Every service duration, turnaround buffer, studio holiday, and specialist leave block is evaluated before a slot appears on your public page.",
  },
  {
    tag: "STEP 02 • LOCK",
    metric: "10-Min Hold",
    title: "Hold the slot while Razorpay completes",
    description:
      "Once a customer picks a time and starts checkout, that slot is held for 10 minutes so two clients never collide at peak hours.",
  },
  {
    tag: "STEP 03 • ISOLATION",
    metric: "Owner / Staff / Guest",
    title: "Keep every role strictly scoped",
    description:
      "Owners oversee revenue, catalog, and team invites; staff see only their own assigned calendar; guests book smoothly with zero account friction.",
  },
  {
    tag: "STEP 04 • CUTOFF",
    metric: "Self-Serve Policy",
    title: "Enforce clean reschedules and cancellations",
    description:
      "Guests manage cancellations up to your configured cutoff window while real-time status updates stay synchronized across dashboards.",
  },
];

export default function HomePage() {
  const { business } = useBookwell();

  return (
    <>
      <Navbar />
      <main className="flex-1 bg-white">
        {/* Hero with subtle parallax backdrop */}
        <section className="relative overflow-hidden py-20 sm:py-28 px-4 sm:px-6 border-b border-[#E5E7EB] bg-[#FAF9F6]">
          <ParallaxBackdrop
            speed={0.14}
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[340px] rounded-full bg-[#EDF3EF]/90 blur-3xl"
          />
          <div className="relative z-10 max-w-4xl mx-auto text-center">
            <Badge className="bg-[#EDF3EF] text-[#3E6B52] hover:bg-[#EDF3EF] border border-[#3E6B52]/15 px-3.5 py-1 mb-6 font-medium">
              Built for Indian Salons, Clinics & Studios • {business.timezone}
            </Badge>
            <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.025em] text-[#111827] leading-[1.1]">
              Scheduling infrastructure for service businesses.
            </h1>
            <p className="mt-6 text-lg text-[#6B7280] max-w-2xl mx-auto leading-relaxed">
              Give every branch its own booking page, eliminate double bookings with 10-minute slot holds, and collect Razorpay payments automatically.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/signup"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-11 px-6 bg-[#111827] hover:bg-neutral-800 text-white rounded-xl text-sm font-medium inline-flex items-center transition hover:-translate-y-0.5"
                )}
              >
                Create your booking page <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
              <Link
                href={`/b/${business.slug}`}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-11 px-6 rounded-xl text-sm font-medium border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] inline-flex items-center transition hover:-translate-y-0.5"
                )}
              >
                Try live customer checkout
              </Link>
            </div>
          </div>
        </section>

        {/* Scroll-triggered staggered feature cards */}
        <section id="features" className="py-20 px-4 sm:px-6 bg-white border-b border-[#E5E7EB]">
          <div className="max-w-6xl mx-auto">
            <ScrollReveal>
              <div className="max-w-xl mb-12">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3E6B52]">
                  Platform
                </p>
                <h2 className="text-3xl font-semibold tracking-tight text-[#111827] mt-2">
                  Everything required to run multi-staff appointments.
                </h2>
              </div>
            </ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: Clock,
                  title: "Buffer-Aware Slot Engine",
                  desc: "Automatically adds turnaround buffer minutes after every service and respects staff leave and studio holidays.",
                },
                {
                  icon: CreditCard,
                  title: "10-Minute Hold & Razorpay",
                  desc: "Locks the chosen slot during UPI or card payment so two clients never collide at peak hours.",
                },
                {
                  icon: Users,
                  title: "Isolated Staff Workspaces",
                  desc: "Invite specialists by email. Each staff member sees only their own schedule and marks sessions completed or no-show.",
                },
                {
                  icon: Shield,
                  title: "Strict Multi-Tenant Scoping",
                  desc: "Every service, booking, and customer record is isolated to your business slug.",
                },
                {
                  icon: Calendar,
                  title: "Self-Serve Cancellation Cutoff",
                  desc: "Customers can cancel directly from their booking confirmation up to your configured cutoff (e.g., 4 hours prior).",
                },
                {
                  icon: Check,
                  title: "Zero-Friction Guest Booking",
                  desc: "No forced customer signups. Mobile-first 4-step booking flow designed for high conversion.",
                },
              ].map((feat, idx) => (
                <ScrollReveal
                  key={feat.title}
                  delayMs={(idx % 3) * 80}
                  direction={idx % 2 === 0 ? "up" : "right"}
                >
                  <div className="h-full bg-[#FAF9F6] hover:bg-white p-6 rounded-2xl border border-[#E5E7EB] hover:border-[#3E6B52]/40 hover:shadow-sm transition-all">
                    <div className="w-10 h-10 rounded-xl bg-[#EDF3EF] text-[#3E6B52] flex items-center justify-center mb-4">
                      <feat.icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-semibold text-base text-[#111827]">{feat.title}</h3>
                    <p className="text-sm text-[#6B7280] mt-2 leading-relaxed">{feat.desc}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Vertical-to-horizontal scroll showcase */}
        <HorizontalFeatureShowcase items={SHOWCASE_STEPS} />

        {/* Pricing */}
        <section id="pricing" className="py-20 px-4 sm:px-6 bg-[#FAF9F6] border-b border-[#E5E7EB]">
          <div className="max-w-5xl mx-auto">
            <ScrollReveal>
              <div className="text-center max-w-xl mx-auto mb-14">
                <h2 className="text-3xl font-semibold tracking-tight text-[#111827]">
                  Simple, transparent INR pricing
                </h2>
                <p className="text-sm text-[#6B7280] mt-2">
                  <ThemeToggle /> Start free for solo practitioners, upgrade as your team grows.
                </p>
              </div>
            </ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  tier: "Solo",
                  price: "₹0",
                  desc: "For independent consultants and stylists.",
                  features: ["1 staff seat", "Unlimited bookings", "Public booking link", "Email confirmations"],
                },
                {
                  tier: "Studio",
                  price: "₹1,499",
                  popular: true,
                  desc: "For growing salons, clinics, and wellness studios.",
                  features: ["Up to 10 staff seats", "Razorpay payment holds", "Custom buffer times", "Automated reminders"],
                },
                {
                  tier: "Multi-Branch",
                  price: "₹4,999",
                  desc: "For established chains needing granular controls.",
                  features: ["Unlimited staff", "Dedicated slug & branding", "Priority webhook SLA", "Exportable GST reports"],
                },
              ].map((plan, idx) => (
                <ScrollReveal key={plan.tier} delayMs={idx * 90}>
                  <div
                    className={cn(
                      "h-full rounded-2xl p-6 border flex flex-col justify-between transition-all hover:-translate-y-0.5",
                      plan.popular
                        ? "border-[#3E6B52] bg-white ring-1 ring-[#3E6B52] shadow-sm"
                        : "border-[#E5E7EB] bg-white"
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-base text-[#111827]">{plan.tier}</span>
                        {plan.popular && (
                          <Badge className="bg-[#3E6B52] text-white hover:bg-[#3E6B52]">
                            Most Popular
                          </Badge>
                        )}
                      </div>
                      <div className="mt-4 text-3xl font-semibold text-[#111827] tabular-nums">
                        {plan.price}
                        <span className="text-sm font-normal text-[#6B7280]"> / month</span>
                      </div>
                      <p className="text-xs text-[#6B7280] mt-2">{plan.desc}</p>
                      <ul className="mt-6 space-y-2.5 text-sm">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-center gap-2 text-[#111827]">
                            <Check className="w-4 h-4 text-[#3E6B52]" /> {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link
                      href="/signup"
                      className={cn(
                        buttonVariants({ variant: "default" }),
                        "mt-8 w-full justify-center rounded-xl text-white h-10 text-xs font-medium",
                        plan.popular
                          ? "bg-[#3E6B52] hover:bg-[#2E523E]"
                          : "bg-[#111827] hover:bg-neutral-800"
                      )}
                    >
                      Get started
                    </Link>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-20 px-4 sm:px-6 bg-white">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <ScrollReveal className="lg:col-span-5" direction="left">
              <Badge variant="outline" className="mb-3 text-xs border-[#E5E7EB] bg-[#FAF9F6]">
                FAQ
              </Badge>
              <h2 className="text-3xl font-semibold tracking-tight text-[#111827]">
                Frequently asked questions
              </h2>
              <p className="text-sm text-[#6B7280] mt-3 leading-relaxed">
                Everything you need to know about multi-tenant isolation, slot holds, and staff permissions.
              </p>
            </ScrollReveal>
            <ScrollReveal className="lg:col-span-7" direction="right">
              <Accordion className="space-y-3">
                {FAQS.map((item, idx) => (
                  <AccordionItem
                    key={idx}
                    value={`faq-${idx}`}
                    className="border border-[#E5E7EB] rounded-2xl px-5 bg-[#FAF9F6]"
                  >
                    <AccordionTrigger className="text-left text-sm font-medium text-[#111827] hover:no-underline py-4">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-[#6B7280] pb-4 leading-relaxed">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </ScrollReveal>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
