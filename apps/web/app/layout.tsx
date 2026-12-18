import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { Providers } from "@/components/providers";
import { RoleSwitcher } from "@/components/role-switcher";
import { FloatingAiAssistant } from "@/components/ai-assistant";
import { TopScrollProgress } from "@/components/scroll-stage";

export const metadata: Metadata = {
  title: "Bookwell — Multi-Tenant Appointment Booking SaaS",
  description:
    "Scheduling infrastructure for service businesses with buffer-aware slots, 10-minute holds, and Razorpay payments.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#111827] antialiased">
        <TopScrollProgress />
        <Providers>
          <Suspense fallback={null}>
            <RoleSwitcher />
          </Suspense>
          {children}
          <Suspense fallback={null}>
            <FloatingAiAssistant />
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
