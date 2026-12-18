"use client";

import { useState } from "react";
import { useBookwell } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageSquare, X, Send, Sparkles } from "lucide-react";

interface Message {
  id: string;
  sender: "ai" | "user";
  text: string;
}

const SUGGESTED_QUESTIONS = [
  "What is Bookwell?",
  "How do slot holds & Razorpay work?",
  "How are Owner, Staff & Customer portals separated?",
  "What are the INR pricing plans?",
];

export function FloatingAiAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { services, bookings, business, registeredBusinesses } = useBookwell();

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "m1",
      sender: "ai",
      text: "Hi! I'm Bookwell AI. Ask me anything about the Bookwell multi-tenant SaaS platform—slot holds, buffer scheduling, Razorpay checkout, Owner/Staff/Customer portals, multi-tenant isolation, or INR pricing.",
    },
  ]);

  const generatePlatformReply = (query: string): string => {
    const q = query.toLowerCase();

    if (
      q.includes("what is bookwell") ||
      q.includes("about") ||
      q.includes("platform") ||
      q.includes("website") ||
      q.includes("saas") ||
      q.includes("tenant")
    ) {
      return `Bookwell is a multi-tenant appointment scheduling SaaS for service businesses (salons, wellness studios, clinics, and grooming lounges). Every business gets its own booking slug (such as /b/${business.slug}), isolated tenant data, buffer-aware slot calculation, 10-minute slot holds, and Razorpay payment checkout. Currently ${registeredBusinesses.length} sample workspaces, ${services.length} services, and ${bookings.length} bookings are loaded in this session.`;
    }

    if (
      q.includes("hold") ||
      q.includes("slot") ||
      q.includes("buffer") ||
      q.includes("double") ||
      q.includes("razorpay") ||
      q.includes("payment")
    ) {
      return `Bookwell computes available slots using service duration, turnaround buffer minutes, staff leave/time-off, and studio holidays. When a customer picks a slot, Bookwell places a 10-minute hold while Razorpay UPI/card checkout completes so two customers never double-book the same slot. Default timezone is ${business.timezone} with a ${Math.round(business.cancelCutoffMinutes / 60)}-hour self-serve cancellation cutoff.`;
    }

    if (
      q.includes("role") ||
      q.includes("portal") ||
      q.includes("owner") ||
      q.includes("staff") ||
      q.includes("customer") ||
      q.includes("login")
    ) {
      return `Bookwell separates access across three roles: (1) Owner Dashboard for managing services, working hours, time-off, staff invites (48h), and bookings; (2) Staff Portal scoped strictly to a specialist's own assigned schedule and session status updates; and (3) Public Customer Booking Page (/b/[slug]) where guests book without needing a password.`;
    }

    if (
      q.includes("price") ||
      q.includes("pricing") ||
      q.includes("plan") ||
      q.includes("inr") ||
      q.includes("cost") ||
      q.includes("free")
    ) {
      return "Bookwell offers transparent monthly INR pricing: Solo at ₹0/month (1 staff seat, unlimited bookings, public booking link), Studio at ₹1,499/month (up to 10 staff seats, Razorpay payment holds, custom buffers, reminders), and Multi-Branch at ₹4,999/month (unlimited staff, dedicated slug & branding, priority webhook SLA, GST reports).";
    }

    if (q.includes("cancel") || q.includes("timezone") || q.includes("kolkata")) {
      return `Bookings are handled with IANA timezone support (${business.timezone} by default) and a configurable cancellation cutoff (currently ${Math.round(business.cancelCutoffMinutes / 60)} hours prior), allowing customers to self-cancel within the allowed window.`;
    }

    return `Bookwell is a multi-tenant scheduling SaaS featuring per-tenant booking pages (/b/[slug]), buffer-aware slot generation, 10-minute slot holds with Razorpay checkout, role-isolated Owner & Staff portals, and INR plans (Solo ₹0, Studio ₹1,499, Multi-Branch ₹4,999). Ask about slot holds, roles/portals, pricing, or cancellation rules!`;
  };

  const handleSend = (textToSend?: string) => {
    const prompt = (textToSend ?? input).trim();
    if (!prompt) return;

    const stamp = Date.now().toString(36);
    const userMsg: Message = { id: `u_${stamp}_1`, sender: "user", text: prompt };
    const aiMsg: Message = {
      id: `a_${stamp}_2`,
      sender: "ai",
      text: generatePlatformReply(prompt),
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput("");
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-[340px] sm:w-[380px] bg-white border border-[#E5E7EB] rounded-2xl shadow-xl overflow-hidden flex flex-col">
          <div className="bg-[#111827] text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#3E6B52] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-semibold leading-none text-[#38BDF8]">Bookwell AI</div>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-neutral-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                  Online • Bookwell SaaS Guide
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-neutral-400 hover:text-white p-1 rounded-md"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 h-72 overflow-y-auto space-y-3 bg-[#F8F9FA]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[#111827] text-white rounded-br-sm"
                      : "bg-white border border-[#E5E7EB] text-[#111827] rounded-bl-sm"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div className="px-3 py-2 bg-white border-t border-[#E5E7EB] flex gap-1.5 overflow-x-auto">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                type="button"
                key={q}
                onClick={() => handleSend(q)}
                className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-[#EDF3EF] text-[#3E6B52] hover:bg-[#dce8e0] transition"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-[#E5E7EB] flex items-center gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Bookwell SaaS..."
              className="text-xs h-9"
            />
            <Button type="submit" size="icon" className="h-9 w-9 bg-[#3E6B52] hover:bg-[#2E523E]">
              <Send className="w-3.5 h-3.5 text-white" />
            </Button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="ml-auto w-13 h-13 rounded-full bg-[#111827] hover:bg-[#3E6B52] text-white shadow-lg flex items-center justify-center transition-all duration-200"
        aria-label="Toggle Bookwell AI"
      >
        {open ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </button>
    </div>
  );
}
