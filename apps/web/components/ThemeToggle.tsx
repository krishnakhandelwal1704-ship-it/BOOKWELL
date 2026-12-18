"use client";

import React, { useEffect, useState } from "react";

type ThemeMode = "light" | "dark";

function getSystemTheme(): ThemeMode {
  if (
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

function applyThemeMode(mode: ThemeMode) {
  const root = document.documentElement;
  root.setAttribute("data-theme", mode);
  if (mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }

  const styleId = "bw-landing-theme-override";
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }

  if (mode === "dark") {
    styleEl.textContent = `
      html[data-theme="dark"] body {
        background-color: #030A17 !important;
        color: #F8FAFC !important;
      }
      html[data-theme="dark"] .bg-white {
        background-color: #071124 !important;
        color: #F8FAFC !important;
      }
      html[data-theme="dark"] .bg-neutral-50,
      html[data-theme="dark"] .bg-slate-50,
      html[data-theme="dark"] .bg-gray-50 {
        background-color: #0B172E !important;
      }
      html[data-theme="dark"] .text-neutral-900,
      html[data-theme="dark"] .text-slate-900,
      html[data-theme="dark"] .text-gray-900,
      html[data-theme="dark"] .text-\\[\\#111827\\] {
        color: #F8FAFC !important;
      }
      html[data-theme="dark"] .text-neutral-600,
      html[data-theme="dark"] .text-neutral-500,
      html[data-theme="dark"] .text-slate-600,
      html[data-theme="dark"] .text-gray-600 {
        color: #94A3B8 !important;
      }
      html[data-theme="dark"] .border-neutral-200,
      html[data-theme="dark"] .border-slate-200,
      html[data-theme="dark"] .border-gray-200 {
        border-color: rgba(148, 163, 184, 0.2) !important;
      }
    `;
  } else {
    styleEl.textContent = "";
  }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode>("light");

  useEffect(() => {
    const saved =
      typeof window !== "undefined"
        ? (window.localStorage.getItem("bw_theme") as ThemeMode | null)
        : null;
    const initial: ThemeMode = saved === "dark" || saved === "light" ? saved : getSystemTheme();
    setTheme(initial);
    applyThemeMode(initial);

    if (saved) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const nextSys = getSystemTheme();
      setTheme(nextSys);
      applyThemeMode(nextSys);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const handleToggle = () => {
    const next: ThemeMode = theme === "light" ? "dark" : "light";
    setTheme(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("bw_theme", next);
    }
    applyThemeMode(next);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      title={theme === "light" ? "Dark mode" : "Light mode"}
      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 shadow-2xs transition hover:bg-neutral-100 cursor-pointer"
    >
      {theme === "light" ? (
        <>
          <svg
            className="h-3.5 w-3.5 text-neutral-700"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
          <span>Dark</span>
        </>
      ) : (
        <>
          <svg
            className="h-3.5 w-3.5 text-sky-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="5" />
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
          </svg>
          <span>Light</span>
        </>
      )}
    </button>
  );
}
