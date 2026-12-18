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
import { ArrowLeft } from "lucide-react";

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

interface BusinessRecord {
  id: string;
  name?: string;
  slug?: string;
  email?: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { loginAs, switchBusiness, registeredBusinesses, staff, staffInvites } = useBookwell();

  const [email, setEmail] = useState("");
  const [oauthProvider, setOauthProvider] = useState<"google" | "microsoft" | null>(null);
  const [oauthEmail, setOauthEmail] = useState("");

  const findMatchedBusiness = (normalizedEmail: string): BusinessRecord | undefined => {
    const businesses = (registeredBusinesses as BusinessRecord[] | undefined) || [];
    if (!businesses.length) return undefined;

    const exactEmailMatch = businesses.find(
      (b) => (b.email || "").trim().toLowerCase() === normalizedEmail
    );
    if (exactEmailMatch) return exactEmailMatch;

    const emailLocal = (normalizedEmail.split("@")[0] || "").trim();
    const emailTokens = emailLocal.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);

    return businesses.find((b) => {
      const hay = `${b.name || ""} ${b.slug || ""}`.toLowerCase();
      return emailTokens.some((tok) => hay.includes(tok));
    });
  };

  const completeEmailSignIn = (rawEmail: string, providerLabel?: "Google" | "Microsoft") => {
    const normalizedEmail = rawEmail.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }

    const matchedBiz = findMatchedBusiness(normalizedEmail);
    const matchedStaff = (staff as StaffRecord[] | undefined)?.find(
      (s) => (s.email || "").trim().toLowerCase() === normalizedEmail
    );
    const matchedInvite = (staffInvites as InviteRecord[] | undefined)?.find(
      (inv) =>
        (inv.email || "").trim().toLowerCase() === normalizedEmail &&
        (inv.status || "").toLowerCase() !== "accepted"
    );

    if (matchedBiz) {
      switchBusiness?.(matchedBiz.id);
    }

    const role =
      matchedStaff || matchedInvite
        ? "staff"
        : normalizedEmail.includes("admin") || normalizedEmail.includes("owner")
        ? "owner"
        : matchedBiz
        ? "owner"
        : "customer";

    try {
      window.sessionStorage.setItem("bookwell_user_email", normalizedEmail);
    } catch {
      // ignore storage error
    }

    loginAs?.(role as never, matchedStaff?.id);

    toast.info(
      providerLabel
        ? `Continuing in ${providerLabel} demo mode as ${normalizedEmail}`
        : `Continuing in demo mode as ${normalizedEmail}`
    );

    if (role === "staff") {
      router.push("/staff");
    } else if (role === "owner") {
      router.push("/owner");
    } else {
      router.push("/customer");
    }
  };

  const handleOauthButtonClick = (provider: "google" | "microsoft") => {
    setOauthEmail(email.trim());
    setOauthProvider(provider);
  };

  const handleOauthAccountConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oauthProvider) return;
    const label = oauthProvider === "google" ? "Google" : "Microsoft";
    const chosen = oauthEmail.trim();
    setOauthProvider(null);
    completeEmailSignIn(chosen, label);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#F8FAFC] text-[#0F172A]">
      <NightLightsBackground />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col justify-between px-4 py-6 sm:px-6 lg:px-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </Link>
        </div>

        <div className="my-auto grid grid-cols-1 items-center gap-8 py-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex min-h-[600px] w-full max-w-[540px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-7 shadow-md backdrop-blur sm:p-8">
              <div>
                <div className="space-y-1">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in</h1>
                  <p className="text-xs text-slate-500 sm:text-sm">
                    Demo access only. Passwords and third-party accounts are not verified.
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleOauthButtonClick("google")}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#14171A] px-3 text-xs font-semibold text-white transition hover:bg-[#23272D] sm:text-sm"
                  >
                    <span className="text-xs font-bold text-[#60A5FA]">G</span>
                    <span>Continue with Google demo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOauthButtonClick("microsoft")}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                  >
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#F25022" d="M1 1h10.5v10.5H1z" />
                      <path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
                      <path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
                      <path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
                    </svg>
                    <span>Continue with Microsoft demo</span>
                  </button>
                </div>

                <div className="my-5 text-center">
                  <span className="text-xs text-slate-400">or</span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    completeEmailSignIn(email);
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-medium text-slate-700">
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="h-10 rounded-lg border-slate-200 bg-white text-xs sm:text-sm"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="mt-3 h-10 w-full rounded-lg bg-[#14171A] text-xs font-semibold text-white hover:bg-[#23272D] sm:text-sm"
                  >
                    Continue to demo
                  </Button>
                </form>
              </div>

              <div className="mt-8 flex items-center justify-between pt-2 text-xs text-slate-400">
                <Link href="/signup" className="hover:text-slate-700">
                  Create account
                </Link>
                <span>Enterprise sign-in is not enabled in the demo</span>
              </div>
            </div>
          </div>

          <div className="flex min-h-[600px] flex-col items-end justify-center text-right lg:col-span-7 lg:-mr-6 xl:-mr-10">
            <div className="w-full">
              <h2 className="text-7xl font-extrabold leading-[0.95] tracking-tight text-slate-900 sm:text-8xl xl:text-[132px]">
                Welcome to
              </h2>
              <p className="mt-3 text-6xl font-extrabold leading-[0.98] tracking-tight text-[#475569] sm:text-8xl xl:text-[118px]">
                Bookwell
              </p>
            </div>
          </div>
        </div>

        <div className="h-2" />
      </div>

      {oauthProvider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {oauthProvider === "google"
                  ? "Continue with Google demo"
                  : "Continue with Microsoft demo"}
              </h3>
              <button
                type="button"
                onClick={() => setOauthProvider(null)}
                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Demo only: this does not authenticate with {oauthProvider === "google" ? "Google" : "Microsoft"}. Choose an email to continue.
            </p>

            <form onSubmit={handleOauthAccountConfirm} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="oauth-account-email" className="text-xs font-semibold text-slate-700">
                  Your {oauthProvider === "google" ? "Gmail / Google" : "Outlook / Microsoft"} email ID
                </Label>
                <Input
                  id="oauth-account-email"
                  type="email"
                  required
                  autoFocus
                  value={oauthEmail}
                  onChange={(e) => setOauthEmail(e.target.value)}
                  placeholder={
                    oauthProvider === "google"
                      ? "yourname@gmail.com"
                      : "yourname@outlook.com"
                  }
                  className="h-10 rounded-lg border-slate-200 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOauthProvider(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#14171A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#23272D]"
                >
                  Continue with this account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
