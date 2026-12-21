"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function TopProgressBar() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Start bar immediately whenever user clicks any internal navigation link
  useEffect(() => {
    const startBar = () => {
      if (hideRef.current) clearTimeout(hideRef.current);
      if (trickleRef.current) clearInterval(trickleRef.current);

      setVisible(true);
      setProgress(24);

      trickleRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 86) return prev;
          return prev + Math.max(2, Math.round((88 - prev) * 0.16));
        });
      }, 220);
    };

    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) {
          return;
        }
        startBar();
      } catch {
        // Ignore malformed URLs
      }
    };

    const onCustomStart = () => startBar();

    document.addEventListener("click", onDocumentClick, true);
    window.addEventListener("bodhsetu-nav-start", onCustomStart);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
      window.removeEventListener("bodhsetu-nav-start", onCustomStart);
      if (trickleRef.current) clearInterval(trickleRef.current);
      if (hideRef.current) clearTimeout(hideRef.current);
    };
  }, []);

  // Complete & fade out cleanly once route pathname finishes updating
  useEffect(() => {
    if (trickleRef.current) {
      clearInterval(trickleRef.current);
      trickleRef.current = null;
    }

    const raf = window.requestAnimationFrame(() => {
      setProgress((prev) => (prev > 0 ? 100 : 0));
    });

    hideRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 240);

    return () => {
      window.cancelAnimationFrame(raf);
      if (hideRef.current) clearTimeout(hideRef.current);
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 inset-x-0 z-[9999] h-[3px] bg-teal-600/15"
    >
      <div
        className="h-full bg-[#00796B] shadow-[0_0_8px_rgba(0,121,107,0.55)] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}