import Link from "next/link";
import { CalendarCheck2 } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#F8F9FA] border-t border-[#E5E7EB] py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-md bg-[#111827] text-white flex items-center justify-center">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
            <span className="font-semibold text-base text-[#38BDF8]">Bookwell</span>
          </div>
          <p className="text-sm text-[#6B7280] leading-relaxed">
            Multi-tenant appointment scheduling, slot locking, and Razorpay checkout infrastructure for modern Indian service businesses.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-sm mb-3">Product</h4>
          <ul className="space-y-2 text-sm text-[#6B7280]">
            <li><a href="#features">Multi-Staff Calendars</a></li>
            <li><a href="#features">10-Min Slot Holds</a></li>
            <li><a href="#pricing">INR Pricing</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-sm mb-3">Workspaces</h4>
          <ul className="space-y-2 text-sm text-[#6B7280]">
            <li><Link href="/owner">Owner Dashboard</Link></li>
            <li><Link href="/staff">Staff Portal</Link></li>
            <li><Link href="/b/aura-wellness-studio">Public Booking Page</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-sm mb-3">Compliance & Timezone</h4>
          <p className="text-sm text-[#6B7280]">
            Default IANA Zone: <span className="font-mono text-[#111827]">Asia/Kolkata</span><br />
            Payments powered by Razorpay Test Mode.
          </p>
        </div>
      </div>
    </footer>
  );
}
