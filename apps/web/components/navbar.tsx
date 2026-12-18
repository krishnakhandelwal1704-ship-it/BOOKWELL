"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, CalendarCheck2 } from "lucide-react";
import { useBookwell } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { business } = useBookwell();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-300 border-b",
        scrolled
          ? "bg-white/95 backdrop-blur-md border-[#E5E7EB] shadow-[0_6px_24px_-12px_rgba(17,24,39,0.12)]"
          : "bg-[#FAF9F6]/90 backdrop-blur-sm border-[#E5E7EB]/70"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-[#111827] text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
            <CalendarCheck2 className="w-4 h-4" />
          </div>
          <span className="font-semibold text-lg tracking-tight text-[#111827] text-[#111827]">Bookwell</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#6B7280]">
          <a href="#features" className="hover:text-[#111827] transition-colors">
            Features
          </a>
          <a href="#pricing" className="hover:text-[#111827] transition-colors">
            Pricing
          </a>
          <a href="#faq" className="hover:text-[#111827] transition-colors">
            FAQ
          </a>
          <Link href={`/b/${business.slug}`} className="text-[#3E6B52] hover:underline">
            Live Booking Demo
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "ghost" }), "text-sm font-medium")}
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className={cn(
              buttonVariants({ variant: "default" }),
              "bg-[#111827] hover:bg-neutral-800 text-white rounded-lg text-sm transition-transform active:scale-[0.99]"
            )}
          >
            Start free
          </Link>
        </div>

        <Sheet>
          <SheetTrigger
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "md:hidden"
            )}
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" />
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <div className="flex flex-col gap-4 mt-8">
              <a href="#features" className="text-sm font-medium">Features</a>
              <a href="#pricing" className="text-sm font-medium">Pricing</a>
              <a href="#faq" className="text-sm font-medium">FAQ</a>
              <Link href={`/b/${business.slug}`} className="text-sm font-medium text-[#3E6B52]">
                Live Booking Demo
              </Link>
              <hr />
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: "outline" }), "w-full justify-center")}
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "w-full justify-center bg-[#111827] text-white"
                )}
              >
                Start free
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
