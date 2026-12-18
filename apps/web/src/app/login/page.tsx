"use client";

import NightLightsBackground from "@/components/NightLightsBackground";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBookwell } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";

interface StaffRecord {
  id: string;
  email?: string;
  name: string;
}

interface InviteRecord {
  id: string;
  email?: string;
  status?: string;
}

interface BokehNode {
  id: number;
  leftPercent: number;
  topPercent: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  driftX: number;
  driftY: number;
  color: string;
}

const BOKEH_NODES: BokehNode[] = Array.from({ length: 34 }, (_, idx) => {
  const palette = ["#E0F7FF", "#7DD3FC", "#38BDF8", "#6EE7B7", "#FFFFFF"];
  return {
    id: idx,
    leftPercent: ((idx * 29 + 11) % 96) + 2,
    topPercent: ((idx * 43 + 7) % 92) + 4,
    sizePx: 6 + (idx % 5) * 5,
    durationSec: 6 + (idx % 6) * 1.8,
    delaySec: -((idx * 0.9) % 7),
    opacity: 0.25 + (idx % 4) * 0.16,
    driftX: (idx % 2 === 0 ? 1 : -1) * (18 + (idx % 4) * 12),
    driftY: (idx % 3 === 0 ? -1 : 1) * (20 + (idx % 5) * 10),
    color: palette[idx % palette.length],
  };
});

function FiberWaveBackground() {
  const wavePaths = Array.from({ length: 24 }, (_, i) => {
    const offset = (i - 11.5) * 28;
    const waveAmp = 58 + (i % 5) * 16;
    const d = [
      `M -120 ${780 + offset * 0.85}`,
      `C 180 ${690 + offset - waveAmp * 0.4}, 420 ${540 + offset + waveAmp * 0.7}, 760 ${370 + offset - waveAmp * 0.5}`,
      `S 1260 ${110 + offset + waveAmp * 0.4}, 1580 ${-70 + offset * 0.9}`,
    ].join(" ");
    return {
      id: i,
      d,
      stroke:
        i % 4 === 0
          ? "#A5F3FC"
          : i % 3 === 0
            ? "#38BDF8"
            : i % 2 === 0
              ? "#0284C7"
              : "#22D3EE",
      strokeWidth: i % 5 === 0 ? 2.2 : 1.25,
      opacity: 0.28 + (i % 4) * 0.16,
      dashOffset: i * 38,
      durationSec: 5.5 + (i % 5) * 1.1,
    };
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#020713]"
    >
      <style jsx global>{`
        @keyframes bwWaveFlow {
          0% {
            stroke-dashoffset: 0;
          }
          100% {
            stroke-dashoffset: -480;
          }
        }
        @keyframes bwFieldRotate {
          0% {
            transform: translate3d(0, 0, 0) rotate(-2deg) scale(1.06);
          }
          50% {
            transform: translate3d(-14px, 10px, 0) rotate(2deg) scale(1.1);
          }
          100% {
            transform: translate3d(0, 0, 0) rotate(-2deg) scale(1.06);
          }
        }
        @keyframes bwBokehPulse {
          0%, 100% {
            transform: translate3d(0, 0, 0) rotate(0deg) scale(0.9);
          }
          50% {
            transform: translate3d(var(--bw-dx, 16px), var(--bw-dy, -18px), 0) rotate(180deg) scale(1.18);
          }
        }
      `}</style>

      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 72% 38%, rgba(56, 189, 248, 0.26), transparent 48%), radial-gradient(circle at 22% 78%, rgba(14, 165, 233, 0.20), transparent 52%)",
        }}
      />

      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        style={{
          animation: "bwFieldRotate 12s ease-in-out infinite",
        }}
      >
        <defs>
          <filter id="bwGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {wavePaths.map((w) => (
          <path
            key={w.id}
            d={w.d}
            fill="none"
            stroke={w.stroke}
            strokeWidth={w.strokeWidth}
            strokeOpacity={w.opacity}
            strokeDasharray="180 65 90 55"
            filter="url(#bwGlow)"
            style={{
              animation: `bwWaveFlow ${w.durationSec}s linear infinite`,
            }}
          />
        ))}
      </svg>

      {BOKEH_NODES.map((node) => (
        <span
          key={node.id}
          style={
            {
              left: `${node.leftPercent}%`,
              top: `${node.topPercent}%`,
              width: `${node.sizePx}px`,
              height: `${node.sizePx}px`,
              opacity: node.opacity,
              backgroundColor: node.color,
              boxShadow: `0 0 ${node.sizePx * 2.2}px ${node.color}`,
              "--bw-dx": `${node.driftX}px`,
              "--bw-dy": `${node.driftY}px`,
              animation: `bwBokehPulse ${node.durationSec}s ease-in-out ${node.delaySec}s infinite`,
            } as React.CSSProperties
          }
          className="absolute rounded-full"
        />
      ))}
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { loginAs, switchBusiness, registeredBusinesses, staff, staffInvites } = useBookwell();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const findMatchedBusiness = (normalizedEmail: string) => {
    return (registeredBusinesses || []).find((item) => {
      const b = item as unknown as {
        slug?: string;
        name?: string;
        ownerEmail?: string;
        email?: string;
        contactEmail?: string;
      };
      const emails = [b.ownerEmail, b.email, b.contactEmail]
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .map((v) => v.trim().toLowerCase());
      return emails.includes(normalizedEmail);
    });
  };

  const goToCustomerPortal = (rawEmail?: string) => {
    const normalized = (rawEmail || "").trim().toLowerCase();
    try {
      if (normalized) {
        window.localStorage.setItem("bw_active_customer_email", normalized);
      }
    } catch {}
    loginAs("customer");
    toast.success("Signed in to Customer Portal");
    window.location.assign("/customer");
  };

  const handleOAuthLogin = (provider: "Google" | "Microsoft") => {
    const normalized = email.trim().toLowerCase();
    if (normalized) {
      const ownerBusiness = findMatchedBusiness(normalized);
      if (ownerBusiness) {
        if (ownerBusiness.slug && typeof switchBusiness === "function") {
          switchBusiness(ownerBusiness.slug);
        }
        loginAs("owner");
        toast.success(`Signed in to ${ownerBusiness.name || ownerBusiness.slug} Owner Dashboard`);
        window.location.assign("/owner");
        return;
      }
    }
    toast.info(`Continuing with ${provider} to Customer Portal`);
    goToCustomerPortal(normalized || `${provider.toLowerCase()}-user@gmail.com`);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!normalized) return;

    const ownerBusiness = findMatchedBusiness(normalized);
    if (ownerBusiness) {
      if (ownerBusiness.slug && typeof switchBusiness === "function") {
        switchBusiness(ownerBusiness.slug);
      }
      loginAs("owner");
      toast.success(`Signed in to ${ownerBusiness.name || ownerBusiness.slug} Owner Dashboard`);
      window.location.assign("/owner");
      return;
    }

    const matchedStaff: StaffRecord | undefined = ((staff || []) as StaffRecord[]).find(
      (s: StaffRecord) => (s.email || "").trim().toLowerCase() === normalized
    );
    if (matchedStaff) {
      loginAs("staff", matchedStaff.id);
      toast.success(`Signed in to Staff Workspace (${matchedStaff.name || "Staff"})`);
      window.location.assign("/staff");
      return;
    }

    const matchedInvite: InviteRecord | undefined = ((staffInvites || []) as InviteRecord[]).find(
      (inv: InviteRecord) =>
        (inv.email || "").trim().toLowerCase() === normalized && inv.status !== "expired"
    );
    if (matchedInvite) {
      loginAs("staff", undefined);
      toast.success("Signed in to Staff Portal");
      window.location.assign("/staff");
      return;
    }

    goToCustomerPortal(normalized);
  };

  return (
    <div className="min-h-screen bg-[#020713] text-white relative overflow-hidden flex items-center">
      <NightLightsBackground />
      <FiberWaveBackground />
      <main className="relative z-10 w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 w-full max-w-xl mx-auto lg:mx-0">
          <div className="mb-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#BAE6FD] hover:text-white transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to home</span>
            </Link>
          </div>

          <div className="bg-white text-[#111827] rounded-2xl px-6 sm:px-8 py-9 sm:py-11 lg:py-12 lg:min-h-[580px] flex flex-col justify-between shadow-2xl w-full">
            <div className="mb-5">
              <h1 className="text-xl font-bold tracking-tight text-[#111827]">Sign in</h1>
              <p className="mt-1 text-xs text-[#6B7280]">
                Enter your credentials to access your studio
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
              <button
                type="button"
                onClick={() => handleOAuthLogin("Google")}
                className="h-10 px-3 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium flex items-center justify-center gap-2 transition"
              >
                <span className="font-bold text-[#60A5FA]">G</span>
                <span>Sign in with Google</span>
              </button>
              <button
                type="button"
                onClick={() => handleOAuthLogin("Microsoft")}
                className="h-10 px-3 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[#111827] text-xs font-medium flex items-center justify-center gap-2 transition"
              >
                <span className="grid grid-cols-2 gap-0.5 w-3 h-3">
                  <span className="bg-[#F25022]" />
                  <span className="bg-[#7FBA00]" />
                  <span className="bg-[#00A4EF]" />
                  <span className="bg-[#FFB900]" />
                </span>
                <span>Sign in with Microsoft</span>
              </button>
            </div>

            <div className="relative my-4 flex items-center justify-center">
              <div className="w-full border-t border-[#E5E7EB]" />
              <span className="px-3 text-[11px] text-[#9CA3AF] bg-white">or</span>
              <div className="w-full border-t border-[#E5E7EB]" />
            </div>

            <form onSubmit={handleLogin} className="space-y-5 my-auto">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-[#374151]">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs font-medium text-[#374151]">
                    Password
                  </Label>
                  <button
                    type="button"
                    onClick={() => toast.info("Contact your workspace admin to reset password.")}
                    className="text-[11px] text-[#6B7280] hover:text-[#111827]"
                  >
                    Forgot?
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-10 text-sm font-medium bg-[#111827] hover:bg-[#1F2937] text-white"
              >
                Continue
              </Button>
            </form>

            <div className="mt-6 text-center text-[11px] text-[#6B7280]">
              <Link href="/signup" className="hover:text-[#111827] font-medium">
                Create account
              </Link>
              <span className="mx-2">·</span>
              <button
                type="button"
                onClick={() =>
                  toast.info("SAML / OIDC SSO is available on Multi-Branch plans")
                }
                className="hover:text-[#111827]"
              >
                Sign in with SAML/OIDC
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col justify-center items-start lg:items-end text-left lg:text-right select-none">
          <h2 className="text-6xl sm:text-8xl xl:text-[112px] font-black tracking-tight text-white leading-[0.95] drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
            Welcome to
          </h2>
          <p className="mt-2 text-5xl sm:text-7xl xl:text-[96px] font-extrabold tracking-tight text-[#38BDF8] leading-[0.98] drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
            Bookwell
          </p>
        </div>
      </main>
    </div>
  );
}
