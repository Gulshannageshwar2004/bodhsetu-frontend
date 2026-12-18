"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Books,
  CalendarBlank,
  CaretDown,
  CaretUp,
  CheckCircle,
  Crown,
  FileText,
  Gift,
  LockOpen,
} from "@phosphor-icons/react";

const API_BASE = "https://api.bodhsetu.in";

interface UnlockedNoteItem {
  title: string;
  time: string;
  type: string;
}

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
  unlocked_notes: UnlockedNoteItem[];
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
    if (!userEmail) {
      setSummary(null);
      return;
    }

    const controller = new AbortController();

    fetch(
      `${API_BASE}/api/user/live-summary?email=${encodeURIComponent(userEmail)}`,
      { cache: "no-store", signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && !data.detail && !data.error) {
          setSummary(data);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [userEmail, refreshKey]);

  const isPremium =
    Boolean(summary?.is_premium) ||
    String(subscriptionPlan || "")
      .toLowerCase()
      .includes("premium");

  const unlockedNotes = Array.isArray(summary?.unlocked_notes)
    ? summary.unlocked_notes
    : [];

  // ================= PREMIUM ACTIVE MEMBER CARD =================
  if (isPremium) {
    const rawDays = Number(summary?.days_remaining);
    const daysLeft = Number.isFinite(rawDays) ? Math.max(0, rawDays) : 365;

    const rawPercent = Number(summary?.validity_percent);
    const percent = Number.isFinite(rawPercent)
      ? Math.min(100, Math.max(0, rawPercent))
      : 100;

    const stats = summary?.stats;
    const totalNotesUsed =
      (Number(stats?.free_notes_used) || 0) +
      (Number(stats?.premium_notes_used) || 0);

    const barColorClass =
      daysLeft <= 7
        ? "bg-rose-500"
        : daysLeft <= 30
        ? "bg-amber-400"
        : "bg-emerald-400";

    const daysTextClass =
      daysLeft <= 7
        ? "text-rose-300"
        : daysLeft <= 30
        ? "text-amber-300"
        : "text-emerald-300";

    return (
      <div className="bg-slate-900 rounded-2xl p-5 text-white border border-slate-800 shadow-sm flex flex-col justify-between gap-4 relative overflow-hidden">
        {/* Subtle top accent line */}
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-amber-400/80 via-blue-500/70 to-emerald-400/80" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center shrink-0">
              <Crown size={20} weight="duotone" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-white leading-tight truncate">
                Yearly All-Branch Pass
              </h3>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5 truncate">
                Unlimited HD notes across all streams
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold px-2.5 py-1 rounded-md shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Active
          </span>
        </div>

        {/* Plan Validity Countdown */}
        <div className="bg-slate-950/60 rounded-xl p-3.5 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-300 inline-flex items-center gap-1.5">
              <CalendarBlank size={14} weight="duotone" className="text-blue-400" />
              Plan Validity
            </span>
            <span className={`font-bold tabular-nums ${daysTextClass}`}>
              {daysLeft} {daysLeft === 1 ? "day" : "days"} left
            </span>
          </div>

          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
              style={{ width: `${Math.max(4, percent)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium tabular-nums">
            <span>Start: {summary?.started_at || "Active"}</span>
            <span>Valid till: {summary?.expires_at || "1 Year"}</span>
          </div>
        </div>

        {/* Live Usage Telemetry */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-slate-800/55 rounded-xl p-2.5 text-center border border-slate-800">
            <div className="text-sm font-bold text-white tabular-nums">
              {Number(stats?.books_used) || 0}
            </div>
            <div className="text-[10px] text-slate-400 font-medium mt-0.5">
              Books
            </div>
          </div>

          <div className="bg-slate-800/55 rounded-xl p-2.5 text-center border border-slate-800">
            <div className="text-sm font-bold text-white tabular-nums">
              {totalNotesUsed}
            </div>
            <div className="text-[10px] text-slate-400 font-medium mt-0.5">
              Notes
            </div>
          </div>

          <div className="bg-slate-800/55 rounded-xl p-2.5 text-center border border-slate-800">
            <div className="text-sm font-bold text-amber-400 tabular-nums inline-flex items-center justify-center gap-1">
              <Gift size={13} weight="duotone" />
              {Number(stats?.points) || 0}
            </div>
            <div className="text-[10px] text-slate-400 font-medium mt-0.5">
              Points
            </div>
          </div>
        </div>

        {/* Unlocked Notes Accordion */}
        {unlockedNotes.length > 0 && (
          <div>
            <button
              type="button"
              aria-expanded={showUnlockedList}
              onClick={() => setShowUnlockedList((v) => !v)}
              className="w-full text-[11px] font-semibold text-slate-300 hover:text-white flex items-center justify-between bg-slate-800/60 hover:bg-slate-800 border border-slate-700/70 px-3 py-2 rounded-xl transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <LockOpen size={13} weight="duotone" className="text-emerald-400" />
                Unlocked PDFs ({unlockedNotes.length})
              </span>
              {showUnlockedList ? (
                <CaretUp size={13} weight="bold" />
              ) : (
                <CaretDown size={13} weight="bold" />
              )}
            </button>

            {showUnlockedList && (
              <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto pr-0.5">
                {unlockedNotes.map((item, i) => (
                  <div
                    key={`${item.title}-${i}`}
                    className="text-[11px] bg-slate-950/60 border border-slate-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="truncate font-medium text-slate-200">
                      {item.title}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ================= FREE STUDENT CARD + UPGRADE CTA =================
  const booksUsed = Number(summary?.stats?.books_used) || 0;
  const freeNotesUsed = Number(summary?.stats?.free_notes_used) || 0;
  const unlockedCount = Number(summary?.stats?.unlocked_notes_count) || 0;

  return (
    <div className="bg-slate-900 rounded-2xl p-5 text-white border border-slate-800 shadow-sm flex flex-col justify-between gap-4 relative overflow-hidden">
      {/* Subtle top accent line */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-blue-500/80 via-amber-400/80 to-blue-500/40" />

      <div className="space-y-3.5">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center shrink-0">
              <Crown size={20} weight="duotone" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-white leading-tight">
                Yearly All-Branch Pass
              </h3>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                ₹499 / year · All streams included
              </p>
            </div>
          </div>
          <span className="text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-md shrink-0">
            Best Value
          </span>
        </div>

        {/* Live Usage Chips */}
        {summary && (
          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/70 text-slate-200 px-2.5 py-1 rounded-lg">
              <Books size={13} weight="duotone" className="text-blue-400" />
              {booksUsed} Books
            </span>
            <span className="inline-flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/70 text-slate-200 px-2.5 py-1 rounded-lg">
              <FileText size={13} weight="duotone" className="text-emerald-400" />
              {freeNotesUsed} Notes
            </span>
            {unlockedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 px-2.5 py-1 rounded-lg">
                <LockOpen size={13} weight="duotone" />
                {unlockedCount} Unlocked
              </span>
            )}
          </div>
        )}

        {/* Plan Perks */}
        <ul className="text-xs text-slate-300 space-y-2 font-medium">
          <li className="flex items-start gap-2">
            <CheckCircle
              size={15}
              weight="duotone"
              className="text-amber-400 shrink-0 mt-0.5"
            />
            <span>Full-length HD handwritten notes across all branches</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle
              size={15}
              weight="duotone"
              className="text-amber-400 shrink-0 mt-0.5"
            />
            <span>Unlimited instant downloads without per-PDF checkout</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle
              size={15}
              weight="duotone"
              className="text-amber-400 shrink-0 mt-0.5"
            />
            <span>12 months validity including all upcoming uploads</span>
          </li>
        </ul>

        {/* Individual Unlocked PDFs for Free Users (if any) */}
        {unlockedNotes.length > 0 && (
          <div>
            <button
              type="button"
              aria-expanded={showUnlockedList}
              onClick={() => setShowUnlockedList((v) => !v)}
              className="w-full text-[11px] font-semibold text-slate-300 hover:text-white flex items-center justify-between bg-slate-800/60 hover:bg-slate-800 border border-slate-700/70 px-3 py-1.5 rounded-xl transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <LockOpen size={13} weight="duotone" className="text-emerald-400" />
                Your Unlocked PDFs ({unlockedNotes.length})
              </span>
              {showUnlockedList ? (
                <CaretUp size={13} weight="bold" />
              ) : (
                <CaretDown size={13} weight="bold" />
              )}
            </button>
            {showUnlockedList && (
              <div className="mt-1.5 space-y-1 max-h-24 overflow-y-auto pr-0.5">
                {unlockedNotes.map((item, i) => (
                  <div
                    key={`${item.title}-${i}`}
                    className="text-[11px] bg-slate-950/60 border border-slate-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="truncate font-medium text-slate-200">
                      {item.title}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Primary Upgrade CTA */}
      <button
        type="button"
        onClick={onUpgradeClick}
        className="w-full bg-white hover:bg-slate-100 text-slate-950 font-bold py-2.5 px-4 rounded-xl transition text-xs sm:text-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
      >
        <span>Upgrade to Yearly Pass (₹499)</span>
        <ArrowRight size={14} weight="bold" />
      </button>
    </div>
  );
}
