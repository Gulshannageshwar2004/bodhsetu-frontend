"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const API_BASE = "https://bodhsetu-backend.onrender.com";

export default function AnalyticsTracker() {
    const pathname = usePathname();
    const lastTrackedRef = useRef<{ path: string; ts: number }>({ path: "", ts: 0 });

    const getLoggedEmail = () => {
        try {
        return (
            localStorage.getItem("bodhsetu_user_email") ||
            localStorage.getItem("user_email") ||
            ""
        );
        } catch {
        return "";
        }
    };

    // 1. Track every public page visit (skips /admin)
    useEffect(() => {
        if (!pathname || pathname.startsWith("/admin")) return;

        const now = Date.now();
        if (lastTrackedRef.current.path === pathname && now - lastTrackedRef.current.ts < 2500) {
        return;
        }
        lastTrackedRef.current = { path: pathname, ts: now };

        fetch(`${API_BASE}/api/analytics/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
            event_type: "visit",
            page_path: pathname,
            user_email: getLoggedEmail(),
        }),
        }).catch(() => {});
    }, [pathname]);

    // 2. Lightweight click tracking on PDF / Book / Note / PYQ buttons & links
    useEffect(() => {
        if (!pathname || pathname.startsWith("/admin")) return;

        const onClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement | null;
        if (!target) return;
        const actionable = target.closest("a, button") as HTMLElement | null;
        if (!actionable) return;

        const text = (actionable.textContent || "").replace(/\s+/g, " ").trim();
        const href = actionable.getAttribute("href") || "";
        const lower = `${text} ${href}`.toLowerCase();

        const isRelevant =
            href.includes(".pdf") ||
            href.includes("/notes/") ||
            href.includes("/pyq") ||
            lower.includes("download") ||
            lower.includes("open") ||
            lower.includes("read") ||
            lower.includes("unlock") ||
            lower.includes("yearly plan");

        if (!isRelevant) return;

        const label = text.slice(0, 80) || href.slice(0, 80);
        fetch(`${API_BASE}/api/analytics/track`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            keepalive: true,
            body: JSON.stringify({
            event_type: "click",
            page_path: pathname,
            item_title: label,
            user_email: getLoggedEmail(),
            }),
        }).catch(() => {});
        };

        window.addEventListener("click", onClick, { passive: true });
        return () => window.removeEventListener("click", onClick);
    }, [pathname]);

    return null;
}