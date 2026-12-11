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

export default function AdminReviewsPanel({
  adminEmail,
}: {
  adminEmail: string;
}) {
  const [summary, setSummary] = useState({
    total: 0,
    overall: 0,
    books: 0,
    notes: 0,
    website: 0,
  });
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = async () => {
    try {
      const res = await fetch(
        `${API_BASE}/api/admin/reviews?admin_email=${encodeURIComponent(adminEmail)}`
      );
      const data = await res.json();
      if (data?.summary) setSummary(data.summary);
      if (Array.isArray(data?.reviews)) setReviews(data.reviews);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [adminEmail]);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this student review permanently?")) return;
    const res = await fetch(
      `${API_BASE}/api/admin/reviews/${id}?admin_email=${encodeURIComponent(adminEmail)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm font-bold text-slate-500">
        Loading student ratings &amp; feedback...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total Reviews", val: summary.total, suffix: "" },
          { label: "Overall Avg", val: summary.overall.toFixed(1), suffix: " ★" },
          { label: "📚 Books Avg", val: summary.books.toFixed(1), suffix: " ★" },
          { label: "📝 Notes Avg", val: summary.notes.toFixed(1), suffix: " ★" },
          { label: "⚡ Website Avg", val: summary.website.toFixed(1), suffix: " ★" },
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
                    onClick={() => handleDelete(r.id)}
                    className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white font-bold transition cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {reviews.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="p-8 text-center text-slate-400 font-bold"
                >
                  Abhi tak koi student review nahi aaya hai.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}