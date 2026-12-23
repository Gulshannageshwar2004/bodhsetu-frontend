"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BodhSetuAIButton() {
  const pathname = usePathname();

  // /ai ya /admin page par ye button khud hide ho jayega
  if (pathname?.startsWith("/ai") || pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <Link
      href="/ai"
      aria-label="BodhSetu AI se poochhein"
      className="group fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-50 flex items-center gap-2.5"
    >
      {/* Desktop hover pill */}
      <span className="hidden sm:inline-block rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white shadow-md opacity-0 translate-x-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 pointer-events-none">
        BodhSetu AI se poochhein
      </span>

      {/* Crisp Circular Button */}
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#0f172a] text-white shadow-lg ring-2 ring-white/90 transition-transform duration-200 hover:scale-105 active:scale-95">
        {/* Online green dot */}
        <span className="absolute top-0.5 right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white" />

        {/* Clean Minimalist Geometric Bot SVG */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-7 w-7"
        >
          <path d="M12 4V2" />
          <circle cx="12" cy="2" r="0.8" fill="currentColor" />
          <rect x="4" y="6" width="16" height="12" rx="4" />
          <circle cx="9.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="14.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
          <path d="M9.5 15c1.5 1 3.5 1 5 0" />
          <path d="M2 11v2" />
          <path d="M22 11v2" />
        </svg>
      </span>
    </Link>
  );
}