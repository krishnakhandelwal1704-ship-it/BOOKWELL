"use client";

import React, { useState } from "react";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";

export interface RazorpayModalPayload {
  orderId: string;
  amount: number;
  currency?: string;
  businessName: string;
  description: string;
  customerEmail: string;
}

interface RazorpayCheckoutModalProps {
  open: boolean;
  payload: RazorpayModalPayload | null;
  onClose: () => void;
  onSuccess: (response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    method: string;
  }) => void;
}

type PaymentTab = "upi" | "card" | "netbanking";

export function RazorpayCheckoutModal({
  open,
  payload,
  onClose,
  onSuccess,
}: RazorpayCheckoutModalProps) {
  const [tab, setTab] = useState<PaymentTab>("upi");
  const [upiId, setUpiId] = useState("customer@okicici");
  const [selectedBank, setSelectedBank] = useState("HDFC Bank");
  const [processing, setProcessing] = useState(false);

  if (!open || !payload) return null;

  const amountInRupees = Math.round(payload.amount / 100);

  const handleSimulatePay = () => {
    if (processing) return;
    setProcessing(true);

    window.setTimeout(() => {
      const suffix = Math.random().toString(36).slice(2, 10).toUpperCase();
      setProcessing(false);
      onSuccess({
        razorpay_order_id: payload.orderId,
        razorpay_payment_id: `pay_test_${suffix}`,
        razorpay_signature: `sig_test_${suffix}`,
        method: tab.toUpperCase(),
      });
    }, 850);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl">
        {/* Razorpay Brand Header */}
        <div className="flex items-center justify-between bg-[#0B1F44] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-sm font-extrabold text-sky-300 ring-1 ring-sky-400/30">
              R
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold">{payload.businessName}</span>
                <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                  Test Mode
                </span>
              </div>
              <p className="text-xs text-slate-300">{payload.description}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Amount & Order Bar */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#F8FAFC] px-5 py-3 text-xs">
          <div>
            <span className="text-[#6B7280]">Order ID: </span>
            <span className="font-mono font-medium text-[#111827]">{payload.orderId}</span>
          </div>
          <div className="text-base font-extrabold text-[#111827]">₹{amountInRupees}</div>
        </div>

        {/* Payment Method Tabs */}
        <div className="grid grid-cols-3 border-b border-[#E5E7EB] bg-white text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("upi")}
            className={`flex items-center justify-center gap-1.5 border-b-2 py-3 transition ${
              tab === "upi"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#6B7280] hover:text-[#111827]"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>UPI / QR</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("card")}
            className={`flex items-center justify-center gap-1.5 border-b-2 py-3 transition ${
              tab === "card"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#6B7280] hover:text-[#111827]"
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Card</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("netbanking")}
            className={`flex items-center justify-center gap-1.5 border-b-2 py-3 transition ${
              tab === "netbanking"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#6B7280] hover:text-[#111827]"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Netbanking</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="space-y-4 p-5">
          {tab === "upi" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white">
                    <QrCode className="h-7 w-7 text-[#111827]" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#111827]">Instant UPI QR</p>
                    <p className="text-[11px] text-[#6B7280]">GPay, PhonePe, Paytm, BHIM</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  Zero Fee
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827]">
                  Or enter UPI ID
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okicici"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-xs text-[#111827] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>
          )}

          {tab === "card" && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#111827]">Test Visa Card</span>
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                    Auto-Filled
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-sm font-bold tracking-wider text-[#111827]">
                  4111 •••• •••• 1111
                </p>
                <div className="mt-2 flex gap-4 text-[11px] text-[#6B7280]">
                  <span>Expiry: 12/29</span>
                  <span>CVV: •••</span>
                </div>
              </div>
            </div>
          )}

          {tab === "netbanking" && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {["HDFC Bank", "ICICI Bank", "SBI", "Axis Bank"].map((bank) => (
                <button
                  key={bank}
                  type="button"
                  onClick={() => setSelectedBank(bank)}
                  className={`rounded-xl border px-3 py-2.5 text-left font-medium transition ${
                    selectedBank === bank
                      ? "border-[#2563EB] bg-blue-50 text-[#2563EB]"
                      : "border-[#E5E7EB] bg-[#FAF9F6] text-[#111827] hover:bg-white"
                  }`}
                >
                  {bank}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3.5 py-2 text-[11px] text-[#6B7280]">
            <span>Payer: {payload.customerEmail}</span>
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              256-bit SSL
            </span>
          </div>

          <button
            type="button"
            disabled={processing}
            onClick={handleSimulatePay}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-3 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {processing ? "Authorizing Payment..." : `Pay ₹${amountInRupees} Now`}
            </span>
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#6B7280]">
            <Lock className="h-3 w-3" />
            <span>Secured by Razorpay Checkout</span>
          </div>
        </div>
      </div>
    </div>
  );
}
