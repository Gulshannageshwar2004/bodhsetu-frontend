"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowsClockwise,
  BookOpen,
  Books,
  ChatText,
  Crown,
  Desktop,
  FileText,
  Globe,
  MagnifyingGlass,
  Star,
  Trash,
  WarningCircle,
  X,
} from "@phosphor-icons/react";

const API_BASE = "https://api.bodhsetu.in";
const ADMIN_TOKEN_KEY = "bodhsetu_admin_token";

interface AdminReviewItem {
  id: number;
  user_email: string;
  user_name: string;
  rating: number;
  books_rating: number;
  notes_rating: number;
  website_rating: number;
  tags: string[];
  feedback: string;
  is_premium: boolean;
  date: string;
}

interface AdminBookReviewItem {
  id: number;
  book_id: number;
  book_title: string;
  user_email: string;
  user_name: string;
  rating: number;
  comment: string;
  is_premium: boolean;
  date: string;
}

type DeleteTarget =
  | { kind: "platform"; id: number; label: string }
  | { kind: "book"; id: number; label: string };

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function StarBadge({ value }: { value: number }) {
  const safeVal = Number.isFinite(Number(value)) ? Number(value) : 0;
  return (
    <span className="inline-flex items-center gap-1 font-bold text-amber-500 tabular-nums">
      <Star size={13} weight="fill" className="text-amber-400 shrink-0" />
      {safeVal.toFixed(1).replace(/\.0$/, "")}
    </span>
  );
}

export default function AdminReviewsPanel({
  adminEmail,
}: {
  adminEmail: string;
}) {
  const [subTab, setSubTab] = useState<"platform" | "books">("platform");
  const [searchQuery, setSearchQuery] = useState("");
  const [summary, setSummary] = useState({
    total: 0,
    overall: 0,
    books: 0,
    notes: 0,
    website: 0,
  });
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [bookReviews, setBookReviews] = useState<AdminBookReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAllReviews = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const headers = getAuthHeaders();
        const [pRes, bRes] = await Promise.all([
          fetch(
            `${API_BASE}/api/admin/reviews?admin_email=${encodeURIComponent(adminEmail)}`,
            { headers, cache: "no-store" }
          ).catch(() => null),
          fetch(
            `${API_BASE}/api/admin/book-reviews?admin_email=${encodeURIComponent(adminEmail)}`,
            { headers, cache: "no-store" }
          ).catch(() => null),
        ]);

        if (!pRes && !bRes) {
          setFetchError("Reviews load nahi ho paye. Network check karke retry karein.");
          return;
        }

        const [pData, bData] = await Promise.all([
          pRes && pRes.ok ? pRes.json().catch(() => ({})) : Promise.resolve({}),
          bRes && bRes.ok ? bRes.json().catch(() => []) : Promise.resolve([]),
        ]);

        if (pData?.summary) {
          setSummary({
            total: Number(pData.summary.total) || 0,
            overall: Number(pData.summary.overall) || 0,
            books: Number(pData.summary.books) || 0,
            notes: Number(pData.summary.notes) || 0,
            website: Number(pData.summary.website) || 0,
          });
        }
        if (Array.isArray(pData?.reviews)) setReviews(pData.reviews);
        if (Array.isArray(bData)) setBookReviews(bData);
        setFetchError(null);
      } catch {
        setFetchError("Server se reviews fetch karne mein error aaya.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [adminEmail]
  );

  useEffect(() => {
    loadAllReviews(false);
  }, [loadAllReviews]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) {
        setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDeleting]);

  const filteredPlatformReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter(
      (r) =>
        String(r.user_name || "").toLowerCase().includes(q) ||
        String(r.user_email || "").toLowerCase().includes(q) ||
        String(r.feedback || "").toLowerCase().includes(q) ||
        (Array.isArray(r.tags) &&
          r.tags.some((t) => String(t).toLowerCase().includes(q)))
    );
  }, [reviews, searchQuery]);

  const filteredBookReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return bookReviews;
    return bookReviews.filter(
      (br) =>
        String(br.book_title || "").toLowerCase().includes(q) ||
        String(br.user_name || "").toLowerCase().includes(q) ||
        String(br.user_email || "").toLowerCase().includes(q) ||
        String(br.comment || "").toLowerCase().includes(q)
    );
  }, [bookReviews, searchQuery]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);

    try {
      const endpoint =
        deleteTarget.kind === "platform"
          ? `${API_BASE}/api/admin/reviews/${deleteTarget.id}?admin_email=${encodeURIComponent(adminEmail)}`
          : `${API_BASE}/api/admin/book-reviews/${deleteTarget.id}?admin_email=${encodeURIComponent(adminEmail)}`;

      const res = await fetch(endpoint, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        if (deleteTarget.kind === "platform") {
          setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
        } else {
          setBookReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
        }
        setDeleteTarget(null);
        toast.success(
          deleteTarget.kind === "platform"
            ? "Platform review deleted."
            : "Book review deleted."
        );
        loadAllReviews(true);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data?.detail || data?.error || "Delete failed.");
      }
    } catch {
      toast.error("Server error while deleting review.");
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-10 flex flex-col items-center justify-center gap-2.5">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-slate-200 border-t-blue-600" />
        <p className="text-xs font-semibold text-slate-500">
          Loading student ratings &amp; review history...
        </p>
      </div>
    );
  }

  const statCards: {
    label: string;
    val: string | number;
    showStar?: boolean;
    Icon: typeof Star;
    iconCls: string;
  }[] = [
    {
      label: "Platform Reviews",
      val: summary.total,
      Icon: ChatText,
      iconCls: "bg-blue-500/15 text-blue-500 border-blue-500/25",
    },
    {
      label: "Overall Avg",
      val: Number(summary.overall || 0).toFixed(1),
      showStar: true,
      Icon: Star,
      iconCls: "bg-amber-500/15 text-amber-500 border-amber-500/25",
    },
    {
      label: "Books Avg",
      val: Number(summary.books || 0).toFixed(1),
      showStar: true,
      Icon: Books,
      iconCls: "bg-cyan-500/15 text-cyan-500 border-cyan-500/25",
    },
    {
      label: "Notes Avg",
      val: Number(summary.notes || 0).toFixed(1),
      showStar: true,
      Icon: FileText,
      iconCls: "bg-emerald-500/15 text-emerald-500 border-emerald-500/25",
    },
    {
      label: "Book Reviews",
      val: bookReviews.length,
      Icon: BookOpen,
      iconCls: "bg-slate-500/15 text-slate-500 border-slate-500/25",
    },
  ];

  return (
    <div className="space-y-4">
      {fetchError && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-500 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <WarningCircle size={16} weight="duotone" className="shrink-0" />
            {fetchError}
          </span>
          <button
            type="button"
            onClick={() => loadAllReviews(false)}
            className="bg-red-600 text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-red-700 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* 5 Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {statCards.map((card) => {
          const CardIcon = card.Icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-500 truncate">
                  {card.label}
                </p>
                <div className="text-xl font-bold text-[#0A1944] mt-1 tabular-nums flex items-center gap-1">
                  <span>{card.val}</span>
                  {card.showStar && (
                    <Star size={15} weight="fill" className="text-amber-400" />
                  )}
                </div>
              </div>
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${card.iconCls}`}
              >
                <CardIcon size={17} weight="duotone" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Sub-Tabs + Search + Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab("platform")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer inline-flex items-center gap-2 border ${
              subTab === "platform"
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-white text-slate-600 border-slate-200/80 hover:border-blue-500/40"
            }`}
          >
            <Globe size={15} weight="duotone" />
            Platform Reviews
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                subTab === "platform"
                  ? "bg-white/20 text-white"
                  : "bg-slate-500/15 text-slate-500"
              }`}
            >
              {reviews.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("books")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer inline-flex items-center gap-2 border ${
              subTab === "books"
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-white text-slate-600 border-slate-200/80 hover:border-blue-500/40"
            }`}
          >
            <Books size={15} weight="duotone" />
            Book-Wise Reviews
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                subTab === "books"
                  ? "bg-white/20 text-white"
                  : "bg-slate-500/15 text-slate-500"
              }`}
            >
              {bookReviews.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <MagnifyingGlass
              size={14}
              weight="bold"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                subTab === "platform"
                  ? "Search student, tag, feedback..."
                  : "Search book, student, comment..."
              }
              className="w-full bg-white border border-slate-200/80 rounded-xl pl-8 pr-3 py-2 text-xs font-medium outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="button"
            onClick={() => loadAllReviews(true)}
            disabled={refreshing}
            className="bg-white border border-slate-200/80 hover:border-blue-500/40 text-blue-500 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60 shrink-0"
          >
            <ArrowsClockwise
              size={14}
              weight="bold"
              className={refreshing ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Tables */}
      {subTab === "platform" ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-semibold">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Ratings (Books / Notes / Web)</th>
                <th className="p-3.5">Feedback &amp; Tags</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60">
              {filteredPlatformReviews.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5">
                    <div className="font-semibold text-[#0A1944] flex items-center gap-1.5">
                      <span>{r.user_name}</span>
                      {r.is_premium && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/25 px-1.5 py-0.5 rounded-md">
                          <Crown size={10} weight="fill" />
                          PRO
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {r.user_email}
                    </div>
                  </td>

                  <td className="p-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-medium text-slate-500">
                        Overall:
                      </span>
                      <StarBadge value={r.rating} />
                    </div>
                    <div className="flex items-center gap-2.5 text-[10px] text-slate-500 font-semibold mt-1 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Books size={12} weight="duotone" className="text-cyan-500" />
                        {r.books_rating}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FileText size={12} weight="duotone" className="text-emerald-500" />
                        {r.notes_rating}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Desktop size={12} weight="duotone" className="text-blue-500" />
                        {r.website_rating}
                      </span>
                    </div>
                  </td>

                  <td className="p-3.5 max-w-xs">
                    {r.feedback && (
                      <p className="text-slate-600 font-medium mb-1.5 leading-relaxed">
                        {r.feedback}
                      </p>
                    )}
                    {Array.isArray(r.tags) && r.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {r.tags.map((t, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-blue-500/15 text-blue-500 border border-blue-500/20 px-2 py-0.5 rounded-md font-semibold"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {!r.feedback && (!Array.isArray(r.tags) || r.tags.length === 0) && (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  <td className="p-3.5 text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                    {r.date}
                  </td>

                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: "platform",
                          id: r.id,
                          label: `${r.user_name}'s platform review`,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-500 hover:bg-red-600 hover:text-white font-semibold transition cursor-pointer inline-flex items-center gap-1"
                    >
                      <Trash size={13} weight="bold" />
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filteredPlatformReviews.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="p-10 text-center text-slate-400 font-medium"
                  >
                    {searchQuery.trim()
                      ? `No platform reviews matched "${searchQuery.trim()}".`
                      : "Abhi tak koi platform review nahi aaya hai."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-semibold">
              <tr>
                <th className="p-3.5">Book</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Rating</th>
                <th className="p-3.5">Comment</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60">
              {filteredBookReviews.map((br) => (
                <tr key={br.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-semibold text-blue-500 max-w-[200px]">
                    {br.book_title}
                  </td>

                  <td className="p-3.5">
                    <div className="font-semibold text-[#0A1944] flex items-center gap-1.5">
                      <span>{br.user_name}</span>
                      {br.is_premium && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/25 px-1.5 py-0.5 rounded-md">
                          <Crown size={10} weight="fill" />
                          PRO
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {br.user_email}
                    </div>
                  </td>

                  <td className="p-3.5 whitespace-nowrap">
                    <StarBadge value={br.rating} />
                  </td>

                  <td className="p-3.5 max-w-xs text-slate-600 font-medium leading-relaxed">
                    {br.comment || "—"}
                  </td>

                  <td className="p-3.5 text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                    {br.date}
                  </td>

                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: "book",
                          id: br.id,
                          label: `${br.user_name}'s review on "${br.book_title}"`,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-500 hover:bg-red-600 hover:text-white font-semibold transition cursor-pointer inline-flex items-center gap-1"
                    >
                      <Trash size={13} weight="bold" />
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filteredBookReviews.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="p-10 text-center text-slate-400 font-medium"
                  >
                    {searchQuery.trim()
                      ? `No book reviews matched "${searchQuery.trim()}".`
                      : "Abhi tak kisi book par review nahi aaya hai."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => !isDeleting && setDeleteTarget(null)}
        >
          <div
            className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xl max-w-sm w-full space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={isDeleting}
              aria-label="Close modal"
              onClick={() => setDeleteTarget(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-500/15 text-slate-400 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <X size={16} weight="bold" />
            </button>

            <div className="w-11 h-11 rounded-xl bg-red-500/15 border border-red-500/25 text-red-500 flex items-center justify-center">
              <Trash size={20} weight="duotone" />
            </div>

            <div>
              <h3 className="text-base font-bold text-[#0A1944]">
                Delete review permanently?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                <span className="font-semibold text-[#0A1944]">
                  {deleteTarget.label}
                </span>{" "}
                permanently remove ho jayega aur average ratings update ho jayengi.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="bg-slate-500/15 hover:bg-slate-500/25 text-slate-600 font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-60"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
