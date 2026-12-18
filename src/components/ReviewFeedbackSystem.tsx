"use client";

import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Books,
  ChatTeardropText,
  Check,
  CheckCircle,
  Crown,
  Desktop,
  FileText,
  Gift,
  PencilSimple,
  Plus,
  Star,
  X,
} from "@phosphor-icons/react";

const API_BASE = "https://api.bodhsetu.in";
const MAX_FEEDBACK_CHARS = 500;

const QUICK_TAGS = [
  "Best Handwritten Notes",
  "Clean Interface",
  "Fast PDF Downloads",
  "Helpful PYQ Papers",
  "Worth ₹499 Premium",
];

type IconComponent = typeof Books;

interface PublicReview {
  id: number;
  name: string;
  avatar?: string | null;
  rating: number;
  books_rating: number;
  notes_rating: number;
  website_rating: number;
  tags: string[];
  feedback: string;
  is_premium: boolean;
  date: string;
}

interface PublicReviewsResponse {
  average_rating: number;
  category_averages?: {
    books: number;
    notes: number;
    website: number;
  };
  total_reviews: number;
  distribution: Record<string, number>;
  reviews: PublicReview[];
}

function isSafeImageSrc(src?: string | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//")) ||
    trimmed.startsWith("data:image/")
  );
}

function StarRow({
  label,
  Icon,
  iconCls,
  value,
  onChange,
}: {
  label: string;
  Icon: IconComponent;
  iconCls: string;
  value: number;
  onChange: (val: number) => void;
}) {
  const [hover, setHover] = useState(0);
  const activeVal = hover || value;

  return (
    <div className="flex items-center justify-between gap-2 bg-slate-50/90 border border-slate-200/75 rounded-xl px-3 py-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${iconCls}`}
        >
          <Icon size={15} weight="duotone" />
        </span>
        <span className="text-xs font-semibold text-slate-800 truncate">
          {label}
        </span>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= activeVal;
          return (
            <button
              key={star}
              type="button"
              aria-label={`Rate ${label} ${star} out of 5`}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              onClick={() => onChange(star)}
              className="p-0.5 transition-transform hover:scale-115 cursor-pointer"
            >
              <Star
                size={18}
                weight={filled ? "fill" : "regular"}
                className={filled ? "text-amber-400" : "text-slate-300"}
              />
            </button>
          );
        })}
        <span className="text-[11px] font-bold text-slate-600 w-7 text-right tabular-nums">
          {value}/5
        </span>
      </div>
    </div>
  );
}

export function ReviewModal({
  isOpen,
  userEmail,
  mode = "normal",
  onClose,
  onSubmitted,
  onSkipAndLogout,
}: {
  isOpen: boolean;
  userEmail: string | null;
  mode?: "normal" | "logout";
  onClose: () => void;
  onSubmitted?: () => void;
  onSkipAndLogout?: () => void;
}) {
  const [booksRating, setBooksRating] = useState(0);
  const [notesRating, setNotesRating] = useState(0);
  const [websiteRating, setWebsiteRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ratedValues = [booksRating, notesRating, websiteRating].filter(
    (v) => v > 0
  );
  const overallRating =
    ratedValues.length > 0
      ? Math.max(
          1,
          Math.min(
            5,
            Math.round(
              ratedValues.reduce((a, b) => a + b, 0) / ratedValues.length
            )
          )
        )
      : 0;
  const exactAverage =
    ratedValues.length > 0
      ? (ratedValues.reduce((a, b) => a + b, 0) / ratedValues.length).toFixed(1)
      : "0.0";

  // Clear pending timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Escape key closes modal safely
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  useEffect(() => {
    if (!isOpen || !userEmail) return;
    setDoneMsg(null);
    fetch(
      `${API_BASE}/api/reviews/my-status?email=${encodeURIComponent(userEmail)}`,
      { cache: "no-store" }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.has_reviewed && data?.review) {
          setBooksRating(
            Number(data.review.books_rating || data.review.rating || 5)
          );
          setNotesRating(
            Number(data.review.notes_rating || data.review.rating || 5)
          );
          setWebsiteRating(
            Number(data.review.website_rating || data.review.rating || 5)
          );
          setFeedback(String(data.review.feedback || ""));
          setSelectedTags(
            String(data.review.tags || "")
              .split(",")
              .map((t: string) => t.trim())
              .filter(Boolean)
          );
        } else {
          setBooksRating(0);
          setNotesRating(0);
          setWebsiteRating(0);
          setFeedback("");
          setSelectedTags([]);
        }
      })
      .catch(() => {});
  }, [isOpen, userEmail]);

  if (!isOpen) return null;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail) return;
    if (booksRating === 0 && notesRating === 0 && websiteRating === 0) {
      toast.warning("Kripya kam se kam ek category ko star rating dein.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/reviews/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          rating: overallRating,
          books_rating: booksRating || overallRating,
          notes_rating: notesRating || overallRating,
          website_rating: websiteRating || overallRating,
          tags: selectedTags.join(", "),
          feedback: feedback.trim().slice(0, MAX_FEEDBACK_CHARS),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        localStorage.setItem("bodhsetu_has_reviewed", "1");
        const msg =
          Number(data.reward_points) > 0
            ? `Thank you! +${data.reward_points} reward points added to your account.`
            : "Your rating and feedback have been updated.";
        setDoneMsg(msg);
        toast.success(msg);
        onSubmitted?.();
        closeTimerRef.current = setTimeout(() => {
          onClose();
          if (mode === "logout") onSkipAndLogout?.();
        }, 1200);
      } else {
        toast.error(data.detail || data.error || "Could not submit review.");
      }
    } catch {
      toast.error("Network error while saving review. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 sm:p-6 relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          disabled={isSubmitting}
          aria-label="Close review modal"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-900 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
        >
          <X size={16} weight="bold" />
        </button>

        {doneMsg ? (
          <div className="py-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200/70 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <CheckCircle size={26} weight="duotone" />
            </div>
            <h3 className="text-base font-bold text-slate-950 mb-1">
              Shukriya!
            </h3>
            <p className="text-xs font-semibold text-emerald-700 max-w-xs mx-auto leading-relaxed">
              {doneMsg}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="text-center mb-4">
              <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200/70 text-[11px] font-semibold px-2.5 py-0.5 rounded-md mb-2.5">
                <Gift size={13} weight="duotone" className="text-amber-600" />
                Student Feedback · +20 Points
              </span>
              <h3 className="text-base sm:text-lg font-bold text-slate-950">
                {mode === "logout"
                  ? "Jaane se pehle BodhSetu ko rate karein"
                  : "BodhSetu kaisa laga?"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Books, Notes aur Website teeno ko alag-alag rate karein
              </p>
            </div>

            {/* Category-wise 5-Star Ratings */}
            <div className="space-y-2 mb-3">
              <StarRow
                Icon={Books}
                iconCls="bg-blue-50 border-blue-100 text-blue-600"
                label="Books Experience"
                value={booksRating}
                onChange={setBooksRating}
              />
              <StarRow
                Icon={FileText}
                iconCls="bg-emerald-50 border-emerald-100 text-emerald-600"
                label="Handwritten Notes"
                value={notesRating}
                onChange={setNotesRating}
              />
              <StarRow
                Icon={Desktop}
                iconCls="bg-amber-50 border-amber-200/70 text-amber-600"
                label="Website UI & Speed"
                value={websiteRating}
                onChange={setWebsiteRating}
              />
            </div>

            {/* Auto Overall Score Strip */}
            <div className="flex items-center justify-center gap-2 mb-3.5 text-xs font-semibold text-slate-700 bg-slate-100/90 border border-slate-200/70 py-2 rounded-xl">
              <span>Overall Rating:</span>
              <span className="inline-flex items-center gap-1 font-bold text-slate-950 tabular-nums">
                <Star size={14} weight="fill" className="text-amber-400" />
                {exactAverage} / 5
              </span>
            </div>

            {/* Quick Tags */}
            <div className="flex flex-wrap gap-1.5 justify-center mb-3.5">
              {QUICK_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {active ? (
                      <Check size={11} weight="bold" className="text-blue-300" />
                    ) : (
                      <Plus size={11} weight="bold" className="text-slate-400" />
                    )}
                    {tag}
                  </button>
                );
              })}
            </div>

            {/* Written Feedback */}
            <div className="mb-4">
              <textarea
                rows={3}
                maxLength={MAX_FEEDBACK_CHARS}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Apna experience ya koi suggestion likhein (optional)..."
                className="w-full border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-600 resize-none transition"
              />
              <div className="flex justify-end mt-1">
                <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                  {feedback.length}/{MAX_FEEDBACK_CHARS}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {mode === "logout" ? (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    onClose();
                    onSkipAndLogout?.();
                  }}
                  className="py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200/80 transition cursor-pointer disabled:opacity-50"
                >
                  Skip &amp; Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200/80 transition cursor-pointer disabled:opacity-50"
                >
                  Maybe Later
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
              >
                {isSubmitting
                  ? "Saving..."
                  : mode === "logout"
                  ? "Submit & Sign Out"
                  : "Submit Review"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function PublicReviewsSection({
  isLoggedIn,
  refreshKey = 0,
  onOpenWriteReview,
  onRequireLogin,
}: {
  isLoggedIn: boolean;
  refreshKey?: number;
  onOpenWriteReview: () => void;
  onRequireLogin: () => void;
}) {
  const [data, setData] = useState<PublicReviewsResponse | null>(null);
  const [brokenAvatars, setBrokenAvatars] = useState<Record<number, boolean>>(
    {}
  );

  useEffect(() => {
    fetch(`${API_BASE}/api/reviews/public`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && Array.isArray(json.reviews)) setData(json);
      })
      .catch(() => {});
  }, [refreshKey]);

  const total = Number(data?.total_reviews) || 0;
  const avg = Number(data?.average_rating) || 0;
  const cat = data?.category_averages;

  return (
    <section className="w-full bg-white rounded-2xl md:rounded-3xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
            <Star size={19} weight="duotone" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-slate-950 leading-none">
                Student Ratings &amp; Feedback
              </h2>
              {total > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/70 px-2 py-0.5 rounded-md tabular-nums">
                  <Star size={11} weight="fill" className="text-amber-400" />
                  {avg.toFixed(1)} / 5 ({total})
                </span>
              )}
            </div>
            <p className="text-xs md:text-sm text-slate-500 font-medium mt-1">
              Verified student ratings across Books, Handwritten Notes, and Website experience
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (isLoggedIn ? onOpenWriteReview() : onRequireLogin())}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm transition cursor-pointer"
        >
          <PencilSimple size={14} weight="bold" />
          Write a Review
        </button>
      </div>

      {/* Category Breakdown Strip */}
      {total > 0 && cat && (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 mb-5">
          <div className="bg-slate-50/80 border border-slate-200/75 rounded-xl p-3 sm:p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <Books size={14} weight="duotone" className="text-blue-600 shrink-0" />
                <span className="truncate">Books</span>
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-950 mt-1 flex items-center gap-1 tabular-nums">
                <span>{Number(cat.books || 0).toFixed(1)}</span>
                <Star size={14} weight="fill" className="text-amber-400" />
              </div>
            </div>
          </div>

          <div className="bg-slate-50/80 border border-slate-200/75 rounded-xl p-3 sm:p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <FileText
                  size={14}
                  weight="duotone"
                  className="text-emerald-600 shrink-0"
                />
                <span className="truncate">Notes</span>
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-950 mt-1 flex items-center gap-1 tabular-nums">
                <span>{Number(cat.notes || 0).toFixed(1)}</span>
                <Star size={14} weight="fill" className="text-amber-400" />
              </div>
            </div>
          </div>

          <div className="bg-slate-50/80 border border-slate-200/75 rounded-xl p-3 sm:p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <Desktop
                  size={14}
                  weight="duotone"
                  className="text-amber-600 shrink-0"
                />
                <span className="truncate">Website</span>
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-950 mt-1 flex items-center gap-1 tabular-nums">
                <span>{Number(cat.website || 0).toFixed(1)}</span>
                <Star size={14} weight="fill" className="text-amber-400" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rating Summary + Star Distribution Bars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6 bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/75">
        <div className="flex flex-col items-center justify-center text-center md:border-r border-slate-200/80 md:pr-4">
          <div className="text-4xl font-extrabold text-slate-950 leading-none tabular-nums">
            {total > 0 ? avg.toFixed(1) : "0.0"}
          </div>
          <div className="flex items-center justify-center gap-0.5 my-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={16}
                weight={star <= Math.round(avg) ? "fill" : "regular"}
                className={
                  star <= Math.round(avg) ? "text-amber-400" : "text-slate-300"
                }
              />
            ))}
          </div>
          <p className="text-xs font-semibold text-slate-500">
            Based on {total} {total === 1 ? "review" : "reviews"}
          </p>
        </div>

        <div className="md:col-span-2 flex flex-col justify-center space-y-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = Number(data?.distribution?.[String(star)]) || 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-2.5 text-xs">
                <span className="w-10 font-semibold text-slate-700 inline-flex items-center gap-1 tabular-nums">
                  {star}
                  <Star size={11} weight="fill" className="text-amber-400" />
                </span>
                <div className="flex-1 h-2 bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right text-[11px] font-semibold text-slate-500 tabular-nums">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Public Feedback Cards */}
      {data && data.reviews.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.reviews.slice(0, 9).map((rev) => {
            const safeAvatar =
              isSafeImageSrc(rev.avatar) && !brokenAvatars[rev.id]
                ? (rev.avatar as string)
                : null;
            const safeTags = Array.isArray(rev.tags) ? rev.tags : [];

            return (
              <article
                key={rev.id}
                className="bg-slate-50/70 rounded-2xl p-4 border border-slate-200/75 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                      {safeAvatar ? (
                        <img
                          src={safeAvatar}
                          alt={rev.name}
                          onError={() =>
                            setBrokenAvatars((prev) => ({
                              ...prev,
                              [rev.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        (rev.name || "S").charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-bold text-slate-950 truncate">
                          {rev.name}
                        </h4>
                        {rev.is_premium && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 px-1.5 py-0.5 rounded-md shrink-0">
                            <Crown size={10} weight="fill" className="text-amber-500" />
                            PRO
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-medium tabular-nums">
                        {rev.date}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/70 px-2 py-0.5 rounded-lg shrink-0 tabular-nums">
                    {rev.rating}
                    <Star size={11} weight="fill" className="text-amber-400" />
                  </span>
                </div>

                {/* Per-category mini ratings */}
                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-600 tabular-nums">
                  <span className="inline-flex items-center gap-1 bg-white border border-slate-200/80 px-2 py-0.5 rounded-md">
                    <Books size={11} weight="duotone" className="text-blue-600" />
                    {rev.books_rating}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white border border-slate-200/80 px-2 py-0.5 rounded-md">
                    <FileText
                      size={11}
                      weight="duotone"
                      className="text-emerald-600"
                    />
                    {rev.notes_rating}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white border border-slate-200/80 px-2 py-0.5 rounded-md">
                    <Desktop size={11} weight="duotone" className="text-amber-600" />
                    {rev.website_rating}
                  </span>
                </div>

                {safeTags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {safeTags.map((t, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-semibold bg-blue-50/80 border border-blue-100 text-blue-700 px-2 py-0.5 rounded-md"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {rev.feedback && (
                  <p className="text-xs text-slate-700 leading-relaxed font-medium">
                    &ldquo;{rev.feedback}&rdquo;
                  </p>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-10 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
            <ChatTeardropText size={20} weight="duotone" />
          </div>
          <p className="text-xs font-semibold text-slate-500">
            Abhi tak koi review nahi hai — pehle student bano jo BodhSetu ko rate kare.
          </p>
        </div>
      )}
    </section>
  );
}
