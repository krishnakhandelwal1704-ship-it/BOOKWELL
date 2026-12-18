"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function TopScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        setProgress(0);
        return;
      }
      const next = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setProgress(next);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] z-50 pointer-events-none bg-transparent"
    >
      <div
        className="h-full bg-[#3E6B52] origin-left transition-transform duration-150 ease-out will-change-transform"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  direction?: "up" | "left" | "right" | "none";
}

export function ScrollReveal({
  children,
  className,
  delayMs = 0,
  direction = "up",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      setVisible(true);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform =
    direction === "left"
      ? "-translate-x-5 opacity-0"
      : direction === "right"
      ? "translate-x-5 opacity-0"
      : direction === "none"
      ? "opacity-0"
      : "translate-y-6 opacity-0";

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${delayMs}ms` : "0ms" }}
      className={cn(
        "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
        visible ? "opacity-100 translate-x-0 translate-y-0" : hiddenTransform,
        className
      )}
    >
      {children}
    </div>
  );
}

interface ParallaxBackdropProps {
  className?: string;
  speed?: number;
}

export function ParallaxBackdrop({ className, speed = 0.14 }: ParallaxBackdropProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let rafId = 0;
    const tick = () => {
      rafId = 0;
      const offset = Math.min(80, window.scrollY * speed);
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    tick();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none will-change-transform", className)}
    />
  );
}

interface HorizontalShowcaseItem {
  tag: string;
  title: string;
  description: string;
  metric: string;
}

export function HorizontalFeatureShowcase({
  items,
}: {
  items: HorizontalShowcaseItem[];
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let rafId = 0;
    let currentIdx = 0;

    const update = () => {
      rafId = 0;
      const container = containerRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!container || !viewport || !track) return;

      if (window.innerWidth < 768) {
        track.style.transform = "translate3d(0, 0, 0)";
        return;
      }

      const rect = container.getBoundingClientRect();
      const scrollable = container.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const rawProgress = -rect.top / scrollable;
      const clamped = Math.min(1, Math.max(0, rawProgress));
      const maxShift = Math.max(0, track.scrollWidth - viewport.clientWidth);

      track.style.transform = `translate3d(${(-clamped * maxShift).toFixed(1)}px, 0, 0)`;

      const nextIdx = Math.min(
        items.length - 1,
        Math.max(0, Math.round(clamped * (items.length - 1)))
      );
      if (nextIdx !== currentIdx) {
        currentIdx = nextIdx;
        setActiveIndex(nextIdx);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [items.length]);

  return (
    <section
      ref={containerRef}
      aria-label="Workflow Showcase"
      className="relative bg-[#111827] text-white md:h-[175vh]"
    >
      <div className="py-16 md:py-0 md:sticky md:top-16 md:h-[calc(100vh-4rem)] flex flex-col justify-center px-4 sm:px-6">
        <div className="max-w-6xl w-full mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#A7F3D0]">
                Interactive Walkthrough • Scroll Down
              </p>
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight mt-1.5">
                How every booking moves across Bookwell
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {items.map((item, i) => (
                <span
                  key={item.title}
                  className={cn(
                    "h-2 rounded-full transition-all duration-300",
                    activeIndex === i ? "w-7 bg-[#A7F3D0]" : "w-2 bg-white/25"
                  )}
                />
              ))}
            </div>
          </div>

          <div ref={viewportRef} className="w-full overflow-x-auto md:overflow-hidden pb-2 md:pb-0">
            <div
              ref={trackRef}
              className="flex flex-col md:flex-row gap-5 w-full md:w-max will-change-transform"
            >
              {items.map((item, idx) => (
                <article
                  key={item.title}
                  className="w-full md:w-[440px] shrink-0 rounded-2xl bg-white/[0.05] border border-white/10 p-6 sm:p-7 flex flex-col justify-between min-h-[250px] hover:border-[#A7F3D0]/40 hover:bg-white/[0.08] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#A7F3D0]">
                      <span>
                        0{idx + 1} / {item.tag}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white whitespace-nowrap">
                        {item.metric}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-white mt-5 tracking-tight leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-neutral-300 mt-2.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="pt-6 mt-6 border-t border-white/10 text-[11px] font-mono text-neutral-400">
                    Bookwell Studio Engine • Real-time sync
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
