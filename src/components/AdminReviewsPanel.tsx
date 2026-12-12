"use client";

import React, { useEffect, useState } from "react";

const API_BASE = "https://bodhsetu-backend.onrender.com";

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

export default function AdminReviewsPanel({
  adminEmail,
}: {
  adminEmail: string;
}) {
  const [subTab, setSubTab] = useState<"platform" | "books">("platform");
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

  const loadAllReviews = async () => {
    try {
      const [pRes, bRes] = await Promise.all([
        fetch(
          `${API_BASE}/api/admin/reviews?admin_email=${encodeURIComponent(adminEmail)}`
        ).catch(() => null),
        fetch(
          `${API_BASE}/api/admin/book-reviews?admin_email=${encodeURIComponent(adminEmail)}`
        ).catch(() => null),
      ]);
      const [pData, bData] = await Promise.all([
        pRes && pRes.ok ? pRes.json().catch(() => ({})) : Promise.resolve({}),
        bRes && bRes.ok ? bRes.json().catch(() => []) : Promise.resolve([]),
      ]);
      if (pData?.summary) setSummary(pData.summary);
      if (Array.isArray(pData?.reviews)) setReviews(pData.reviews);
      if (Array.isArray(bData)) setBookReviews(bData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllReviews();
  }, [adminEmail]);

  const handleDeletePlatform = async (id: number) => {
    if (!confirm("Delete this platform review permanently?")) return;
    const res = await fetch(
      `${API_BASE}/api/admin/reviews/${id}?admin_email=${encodeURIComponent(adminEmail)}`,
      { method: "DELETE" }
    );
    if (res.ok) setReviews((prev) => prev.filter((r) => r.id !== id));
  };

  const handleDeleteBookReview = async (id: number) => {
    if (!confirm("Delete this book review permanently?")) return;
    const res = await fetch(
      `${API_BASE}/api/admin/book-reviews/${id}?admin_email=${encodeURIComponent(adminEmail)}`,
      { method: "DELETE" }
    );
    if (res.ok) setBookReviews((prev) => prev.filter((r) => r.id !== id));
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm font-bold text-slate-500">
        Loading student ratings &amp; full review history...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Platform Reviews", val: summary.total, suffix: "" },
          { label: "Overall Avg", val: summary.overall.toFixed(1), suffix: " ★" },
          { label: "📚 Books Avg", val: summary.books.toFixed(1), suffix: " ★" },
          { label: "📝 Notes Avg", val: summary.notes.toFixed(1), suffix: " ★" },
          { label: "📖 Book Reviews", val: bookReviews.length, suffix: "" },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm text-center"
          >
            <div className="text-xl font-black text-slate-900">
              {card.val}
              <span className="text-amber-400">{card.suffix}</span>
            </div>
            <div className="text-[11px] font-bold text-slate-500 mt-0.5">
              {card.label}
            </div>
          </div>
        ))}
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSubTab("platform")}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            subTab === "platform"
              ? "bg-[#0A1944] text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          🌐 Platform Reviews ({reviews.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("books")}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            subTab === "books"
              ? "bg-[#0A1944] text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          📚 Book-Wise Reviews ({bookReviews.length})
        </button>
      </div>

      {subTab === "platform" ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Ratings (B / N / W)</th>
                <th className="p-3.5">Feedback &amp; Tags</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reviews.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5">
                    <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      {r.user_name}
                      {r.is_premium && (
                        <span className="text-[9px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full">
                          PRO
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">{r.user_email}</div>
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    <div className="font-extrabold text-amber-600">
                      Overall: {r.rating} ★
                    </div>
                    <div className="text-[10px] text-slate-500 font-bold">
                      📚 {r.books_rating}★ • 📝 {r.notes_rating}★ • ⚡ {r.website_rating}★
                    </div>
                  </td>
                  <td className="p-3.5 max-w-xs">
                    {r.feedback && (
                      <p className="text-slate-700 font-medium mb-1">{r.feedback}</p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      {r.tags.map((t, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3.5 text-[11px] text-slate-500 whitespace-nowrap">
                    {r.date}
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeletePlatform(r.id)}
                      className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white font-bold transition cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {reviews.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 font-bold">
                    Abhi tak koi platform review nahi aaya hai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold">
              <tr>
                <th className="p-3.5">Book</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Rating</th>
                <th className="p-3.5">Comment</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookReviews.map((br) => (
                <tr key={br.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-extrabold text-indigo-700">
                    {br.book_title}
                  </td>
                  <td className="p-3.5">
                    <div className="font-extrabold text-slate-900">{br.user_name}</div>
                    <div className="text-[11px] text-slate-500">{br.user_email}</div>
                  </td>
                  <td className="p-3.5 font-extrabold text-amber-600 whitespace-nowrap">
                    {br.rating} ★
                  </td>
                  <td className="p-3.5 max-w-xs text-slate-700 font-medium">
                    {br.comment || "-"}
                  </td>
                  <td className="p-3.5 text-[11px] text-slate-500 whitespace-nowrap">
                    {br.date}
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteBookReview(br.id)}
                      className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white font-bold transition cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {bookReviews.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                    Abhi tak kisi book par review nahi aaya hai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}