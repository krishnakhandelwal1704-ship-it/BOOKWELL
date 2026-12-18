"use client";

interface WelcomeHeroProps {
  subtitle?: string;
}

export function WelcomeHero({
  subtitle = "Create your multi-tenant workspace, set your local time zone, and launch your public booking link in seconds.",
}: WelcomeHeroProps) {
  return (
    <div className="hidden lg:flex flex-col justify-center fixed right-12 top-0 bottom-0 w-[520px] text-right pointer-events-none select-none">
      <h2 className="bw-enter-welcome text-7xl xl:text-8xl font-extrabold tracking-tight text-white leading-[0.98]">
        Welcome to
      </h2>
      <h2 className="bw-enter-brand xl:text-8xl font-extrabold tracking-tight leading-[0.98] mt-2 text-[#38BDF8]" style={{ color: "#38BDF8" }}>
        Bookwell
      </h2>
      <p className="bw-enter-sub text-lg xl:text-xl text-neutral-200 mt-6 leading-relaxed font-medium">
        {subtitle}
      </p>
    </div>
  );
}
