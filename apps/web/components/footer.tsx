import Link from "next/link";
import { CalendarCheck2 } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#0B0F17] border-t border-white/10 py-14 text-slate-200 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-md bg-white/10 text-white flex items-center justify-center">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
            <span className="font-semibold text-base text-[#38BDF8]">Bookwell</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Multi-tenant appointment scheduling, slot locking, and Razorpay checkout infrastructure for modern Indian service businesses.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-sm text-white mb-3">Product</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><a href="#features" className="hover:text-white transition">Multi-Staff Calendars</a></li>
            <li><a href="#features" className="hover:text-white transition">10-Min Slot Holds</a></li>
            <li><a href="#pricing" className="hover:text-white transition">INR Pricing</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-sm text-white mb-3">Workspaces</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link href="/owner" className="hover:text-white transition">Owner Dashboard</Link></li>
            <li><Link href="/staff" className="hover:text-white transition">Staff Portal</Link></li>
            <li><Link href="/b/aura-wellness-studio" className="hover:text-white transition">Public Booking Page</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-sm text-white mb-3">Compliance &amp; Timezone</h4>
          <p className="text-sm text-slate-400">
            Default IANA Zone: <span className="font-mono text-slate-200">Asia/Kolkata</span><br />
            Payments powered by Razorpay Test Mode.
          </p>
        </div>
      </div>
    </footer>
  );
}
