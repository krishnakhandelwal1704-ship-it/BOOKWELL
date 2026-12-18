"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface BookPageRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  chapterLabel?: string;
}

export function BookPageReveal({
  children,
  className,
  delayMs = 0,
  chapterLabel,
}: BookPageRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delayMs}ms`,
        perspective: "1400px",
      }}
      className={cn(
        "relative transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] transform-gpu",
        revealed
          ? "opacity-100 translate-y-0 [transform:rotateX(0deg)]"
          : "opacity-0 translate-y-6 [transform:rotateX(7deg)]",
        className
      )}
    >
      {chapterLabel && (
        <div
          aria-hidden="true"
          className={cn(
            "mb-3 flex items-center gap-2 transition-opacity duration-500",
            revealed ? "opacity-100" : "opacity-0"
          )}
        >
          <span className="h-4 w-[3px] rounded-full bg-[#3E6B52]" />
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#6B7280]">
            {chapterLabel}
          </span>
          <span className="h-px flex-1 bg-[#E5E7EB]" />
        </div>
      )}
      {children}
    </div>
  );
}
