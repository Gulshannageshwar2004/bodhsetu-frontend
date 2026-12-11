"use client";

import React, { useEffect, useState } from "react";

const API_BASE = "https://bodhsetu-backend.onrender.com";

interface LiveSummary {
    is_premium: boolean;
    plan_name: string;
    amount_paid: number;
    started_at: string;
    expires_at: string;
    days_remaining: number;
    total_days: number;
    validity_percent: number;
    stats: {
    total_downloads: number;
    books_used: number;
    free_notes_used: number;
    premium_notes_used: number;
    unlocked_notes_count: number;
    reviews_count: number;
    points: number;
};
    unlocked_notes: { title: string; time: string; type: string }[];
}

interface Props {
    userEmail: string | null;
    subscriptionPlan: string;
    refreshKey?: number;
    onUpgradeClick: () => void;
}

export default function PremiumMembershipCard({
    userEmail,
    subscriptionPlan,
    refreshKey = 0,
    onUpgradeClick,
    }: Props) {
    const [summary, setSummary] = useState<LiveSummary | null>(null);
    const [showUnlockedList, setShowUnlockedList] = useState(false);

useEffect(() => {
        if (!userEmail) return;
        fetch(`${API_BASE}/api/user/live-summary?email=${encodeURIComponent(userEmail)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
            if (data && !data.detail) setSummary(data);
        })
        .catch(() => {});
}, [userEmail, refreshKey]);

const isPremium =
    Boolean(summary?.is_premium) ||
    subscriptionPlan.toLowerCase().includes("premium");

if (isPremium) {
    const daysLeft = summary?.days_remaining ?? 365;
    const percent = summary?.validity_percent ?? 100;
    const stats = summary?.stats;

return (
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-900 rounded-3xl p-5 text-white shadow-lg relative overflow-hidden border border-indigo-500/30">
            <div className="flex items-center justify-between mb-3 relative z-10">
            <div className="flex items-center gap-2">
                <span className="text-lg">👑</span>
                <div>
                <h3 className="font-extrabold text-sm leading-tight">
                    Yearly Premium VIP
                </h3>
                <p className="text-[10px] text-indigo-200 font-medium">
                    All Branches Unlimited Access
                </p>
                </div>
            </div>
            <span className="inline-flex items-center gap-1 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ACTIVE
            </span>
            </div>

            {/* Validity Countdown Bar */}
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 mb-3 relative z-10 border border-white/10">
            <div className="flex justify-between items-center text-[11px] font-bold mb-1.5">
                <span className="text-indigo-100">Plan Validity</span>
                <span className="text-amber-300 font-extrabold">
                {daysLeft} Days Left
                </span>
            </div>
            <div className="w-full h-2 bg-white/15 rounded-full overflow-hidden mb-2">
                <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(4, percent)}%` }}
                />
            </div>
            <div className="flex justify-between text-[10px] text-indigo-200 font-medium">
                <span>Start: {summary?.started_at || "Active"}</span>
                <span>Valid Till: {summary?.expires_at || "1 Year"}</span>
            </div>
            </div>

            {/* Live Usage Telemetry */}
            <div className="grid grid-cols-3 gap-2 relative z-10">
            <div className="bg-white/10 rounded-xl p-2 text-center border border-white/10">
                <div className="text-sm font-extrabold text-white">
                {stats?.books_used ?? 0}
                </div>
                <div className="text-[9px] text-indigo-200 font-bold">
                Books Used
                </div>
            </div>
            <div className="bg-white/10 rounded-xl p-2 text-center border border-white/10">
                <div className="text-sm font-extrabold text-white">
                {(stats?.free_notes_used ?? 0) + (stats?.premium_notes_used ?? 0)}
                </div>
                <div className="text-[9px] text-indigo-200 font-bold">
                Notes Used
                </div>
            </div>
            <div className="bg-white/10 rounded-xl p-2 text-center border border-white/10">
                <div className="text-sm font-extrabold text-amber-300">
                {stats?.points ?? 0}
                </div>
                <div className="text-[9px] text-indigo-200 font-bold">
                VIP Points
                </div>
            </div>
            </div>

            {summary && summary.unlocked_notes.length > 0 && (
            <div className="mt-3 relative z-10">
                <button
                type="button"
                onClick={() => setShowUnlockedList((v) => !v)}
                className="w-full text-[10px] font-bold text-indigo-200 hover:text-white flex items-center justify-between bg-white/5 px-3 py-1.5 rounded-xl cursor-pointer"
                >
                <span>
                    🔓 Unlocked Premium Items ({summary.unlocked_notes.length})
                </span>
                <span>{showUnlockedList ? "▲" : "▼"}</span>
                </button>
                {showUnlockedList && (
                <div className="mt-1.5 space-y-1 max-h-28 overflow-y-auto pr-1">
                    {summary.unlocked_notes.map((item, i) => (
                    <div
                        key={i}
                        className="text-[10px] bg-white/10 rounded-lg px-2.5 py-1.5 flex justify-between gap-2"
                    >
                        <span className="truncate font-semibold">{item.title}</span>
                        <span className="text-indigo-200 shrink-0">{item.time}</span>
                    </div>
                    ))}
                </div>
                )}
            </div>
            )}

            <div className="absolute -right-4 -bottom-4 text-7xl opacity-10 pointer-events-none select-none">
            👑
            </div>
        </div>
    );
}

  // Free User View + Live Usage Mini Bar + Upgrade CTA
return (
        <div className="bg-gradient-to-br from-purple-600 to-indigo-800 rounded-3xl p-5 text-white shadow-md relative overflow-hidden flex flex-col justify-center">
        <h3 className="font-extrabold text-base flex items-center gap-2 mb-2 z-10 relative">
            👑 Yearly Premium Plan
        </h3>
        {summary && (
            <div className="flex gap-2 mb-3 z-10 relative text-[10px] font-bold">
            <span className="bg-white/15 px-2.5 py-1 rounded-lg">
                📚 {summary.stats.books_used} Books
            </span>
            <span className="bg-white/15 px-2.5 py-1 rounded-lg">
                📄 {summary.stats.free_notes_used} Notes
            </span>
            {summary.stats.unlocked_notes_count > 0 && (
                <span className="bg-emerald-400/25 px-2.5 py-1 rounded-lg">
                🔓 {summary.stats.unlocked_notes_count} Unlocked
                </span>
            )}
            </div>
        )}
        <ul className="text-[11px] space-y-1.5 mb-4 font-medium opacity-90 z-10 relative">
            <li className="flex items-center gap-2">✓ Full HD Detailed Notes</li>
            <li className="flex items-center gap-2">
            ✓ Download Unlimited Detailed PDFs
            </li>
            <li className="flex items-center gap-2">
            ✓ Valid for 1 Full Year (All Branches)
            </li>
        </ul>
        <button
            type="button"
            onClick={onUpgradeClick}
            className="w-full bg-white text-purple-700 font-bold py-2.5 rounded-xl shadow-sm hover:bg-gray-50 transition-colors text-sm z-10 relative cursor-pointer"
        >
            Get Yearly Plan (₹499/yr) →
        </button>
        <div className="absolute right-[-10px] top-[30%] text-[80px] opacity-20 rotate-12 pointer-events-none">
            👑
        </div>
        </div>
    );
}