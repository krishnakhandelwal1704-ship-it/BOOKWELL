"use client";

import React from "react";

interface WelcomeHeroProps {
  subtitle?: string;
}

export function WelcomeHero({ subtitle }: WelcomeHeroProps) {
  return (
    <div className="w-full h-full min-h-[520px] flex flex-col justify-center items-start lg:items-end text-left lg:text-right select-none py-6">
      <h2 className="text-6xl sm:text-8xl xl:text-[112px] font-black tracking-tight text-[#111827] leading-[0.95]">
        Welcome to
      </h2>
      <p className="mt-2 text-5xl sm:text-7xl xl:text-[96px] font-extrabold tracking-tight text-[#64748B] leading-[0.98]">
        Bookwell
      </p>
      {subtitle && (
        <p className="mt-4 max-w-md text-sm sm:text-base font-medium text-[#4B5563] leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default WelcomeHero;
