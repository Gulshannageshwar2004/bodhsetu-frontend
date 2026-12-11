"use client";

import React, { useEffect, useState } from "react";

const API_BASE = "https://bodhsetu-backend.onrender.com";

const QUICK_TAGS = [
    "Best Handwritten Notes",
    "Super Clean UI",
    "Fast PDF Downloads",
    "Helpful PYQ Papers",
    "Worth ₹499 Premium",
];

interface PublicReview {
    id: number;
    name: string;
    avatar?: string | null;
    rating: number;
    tags: string[];
    feedback: string;
    is_premium: boolean;
    date: string;
}

interface PublicReviewsResponse {
    average_rating: number;
    total_reviews: number;
    distribution: Record<string, number>;
    reviews: PublicReview[];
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
    const [rating, setRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [feedback, setFeedback] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [doneMsg, setDoneMsg] = useState<string | null>(null);

useEffect(() => {
        if (!isOpen || !userEmail) return;
        setDoneMsg(null);
        fetch(`${API_BASE}/api/reviews/my-status?email=${encodeURIComponent(userEmail)}`)
        .then((res) => res.json())
        .then((data) => {
            if (data?.has_reviewed && data?.review) {
            setRating(data.review.rating || 5);
            setFeedback(data.review.feedback || "");
            setSelectedTags(
                (data.review.tags || "")
                .split(",")
                .map((t: string) => t.trim())
                .filter(Boolean)
            );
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
    setIsSubmitting(true);
    try {
        const res = await fetch(`${API_BASE}/api/reviews/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
            email: userEmail,
            rating,
            tags: selectedTags.join(", "),
            feedback: feedback.trim(),
            }),
        });
        const data = await res.json();
        if (res.ok) {
            localStorage.setItem("bodhsetu_has_reviewed", "1");
            setDoneMsg(
            data.reward_points > 0
                ? `Thank you! +${data.reward_points} Reward Points added 🎉`
                : "Your review has been updated! 🎉"
            );
            onSubmitted?.();
            setTimeout(() => {
            onClose();
            if (mode === "logout") onSkipAndLogout?.();
            }, 1200);
        } else {
            alert(data.detail || "Could not submit review");
        }
        } catch {
        alert("Network error while saving review.");
        } finally {
        setIsSubmitting(false);
    }
};

const ratingLabel =
        ["", "Needs Improvement", "Fair", "Good", "Very Good", "Awesome! Love it"][
        hoverRating || rating
        ] || "";

    return (
        <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
        onClick={onClose}
        >
        <div
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 relative"
            onClick={(e) => e.stopPropagation()}
        >
            <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-800 font-bold text-lg cursor-pointer"
            >
            ✕
            </button>

            {doneMsg ? (
            <div className="py-8 text-center">
                <div className="text-5xl mb-3">🌟</div>
                <h3 className="text-lg font-extrabold text-gray-900 mb-1">
                Shukriya!
                </h3>
                <p className="text-xs font-bold text-emerald-600">{doneMsg}</p>
            </div>
            ) : (
            <form onSubmit={handleSubmit}>
                <div className="text-center mb-4">
                <span className="inline-block bg-amber-50 text-amber-700 text-[10px] font-extrabold px-3 py-1 rounded-full mb-2">
                    ⭐ STUDENT FEEDBACK • EARN +20 POINTS
                </span>
                <h3 className="text-lg font-extrabold text-gray-900">
                    {mode === "logout"
                    ? "Jaane se pehle BodhSetu ko rate karein!"
                    : "BodhSetu kaisa laga?"}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                    Aapka 10-second ka feedback baaki students ki help karega.
                </p>
                </div>

                {/* Interactive 5 Stars */}
                <div className="flex flex-col items-center mb-4">
                <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(star)}
                        className={`text-3xl transition-transform hover:scale-125 cursor-pointer ${
                        star <= (hoverRating || rating)
                            ? "text-amber-400"
                            : "text-gray-200"
                        }`}
                    >
                        ★
                    </button>
                    ))}
                </div>
                <span className="text-xs font-extrabold text-indigo-700 mt-1">
                    {ratingLabel} ({rating}/5)
                </span>
                </div>

                {/* Quick Tags */}
                <div className="flex flex-wrap gap-1.5 justify-center mb-4">
                {QUICK_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                    <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                        active
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50"
                        }`}
                    >
                        {active ? "✓ " : "+ "}
                        {tag}
                    </button>
                    );
                })}
                </div>

                {/* Written Feedback */}
                <textarea
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Apna experience ya koi suggestion likhein (optional)..."
                className="w-full border border-gray-200 rounded-2xl p-3 text-xs font-medium text-gray-800 outline-none focus:border-indigo-500 mb-4 resize-none"
                />

                <div className="flex gap-2">
                {mode === "logout" ? (
                    <button
                    type="button"
                    onClick={() => {
                        onClose();
                        onSkipAndLogout?.();
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-xs font-bold hover:bg-gray-200 transition cursor-pointer"
                    >
                    Skip &amp; Logout
                    </button>
                ) : (
                    <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-xs font-bold hover:bg-gray-200 transition cursor-pointer"
                    >
                    Later
                    </button>
                )}
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-extrabold hover:from-indigo-700 hover:to-purple-700 transition shadow-md cursor-pointer"
                >
                    {isSubmitting
                    ? "Saving..."
                    : mode === "logout"
                    ? "Submit & Logout"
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

useEffect(() => {
        fetch(`${API_BASE}/api/reviews/public`)
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
            if (json && Array.isArray(json.reviews)) setData(json);
        })
        .catch(() => {});
}, [refreshKey]);

const total = data?.total_reviews || 0;
const avg = data?.average_rating || 0;

return (
        <section className="w-full bg-white rounded-3xl border border-gray-100 shadow-sm p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-gray-900 flex items-center gap-2">
                <span>⭐ Student Ratings &amp; Feedback</span>
                {total > 0 && (
                <span className="text-xs font-extrabold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                    {avg} / 5 ({total})
                </span>
                )}
            </h2>
            <p className="text-xs md:text-sm text-gray-500 font-medium mt-0.5">
                Real verified reviews from BodhSetu students
            </p>
            </div>

            <button
            type="button"
            onClick={() => (isLoggedIn ? onOpenWriteReview() : onRequireLogin())}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold text-xs md:text-sm shadow-sm transition cursor-pointer"
            >
            ✍️ Write a Review
            </button>
        </div>

        {/* Rating Summary + Star Distribution Bars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6 bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <div className="flex flex-col items-center justify-center text-center md:border-r border-slate-200 md:pr-4">
            <div className="text-4xl font-black text-gray-900 leading-none">
                {total > 0 ? avg.toFixed(1) : "0.0"}
            </div>
            <div className="text-amber-400 text-lg tracking-wider my-1">
                {"★".repeat(Math.round(avg))}
                <span className="text-gray-300">
                {"★".repeat(5 - Math.round(avg))}
                </span>
            </div>
            <p className="text-xs font-bold text-gray-500">
                Based on {total} {total === 1 ? "review" : "reviews"}
            </p>
            </div>

            <div className="md:col-span-2 flex flex-col justify-center space-y-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
                const count = data?.distribution?.[String(star)] || 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                <div key={star} className="flex items-center gap-2.5 text-xs">
                    <span className="w-8 font-bold text-gray-700">{star} ★</span>
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-amber-400 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                    />
                    </div>
                    <span className="w-10 text-right text-[11px] font-bold text-gray-500">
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
            {data.reviews.slice(0, 9).map((rev) => (
                <div
                key={rev.id}
                className="bg-slate-50/70 rounded-2xl p-4 border border-gray-100 flex flex-col gap-2.5"
                >
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center overflow-hidden shrink-0">
                        {rev.avatar ? (
                        <img
                            src={rev.avatar}
                            alt={rev.name}
                            className="w-full h-full object-cover"
                        />
                        ) : (
                        rev.name.charAt(0).toUpperCase()
                        )}
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-extrabold text-gray-900 truncate">
                            {rev.name}
                        </h4>
                        {rev.is_premium && (
                            <span className="text-[9px] font-extrabold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full shrink-0">
                            👑 PRO
                            </span>
                        )}
                        </div>
                        <p className="text-[10px] text-gray-400 font-semibold">
                        {rev.date}
                        </p>
                    </div>
                    </div>

                    <span className="text-xs font-extrabold bg-amber-50 text-amber-600 px-2 py-0.5 rounded-lg shrink-0">
                    {rev.rating} ★
                    </span>
                </div>

                {rev.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                    {rev.tags.map((t, idx) => (
                        <span
                        key={idx}
                        className="text-[10px] font-bold bg-white border border-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full"
                        >
                        {t}
                        </span>
                    ))}
                    </div>
                )}

                {rev.feedback && (
                    <p className="text-xs text-gray-700 leading-relaxed font-medium">
                    &ldquo;{rev.feedback}&rdquo;
                    </p>
                )}
                </div>
            ))}
            </div>
        ) : (
            <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-gray-200">
            <p className="text-xs font-bold text-gray-500">
                Abhi tak koi review nahi hai — pehle student bano jo BodhSetu ko rate kare! ⭐
            </p>
            </div>
        )}
        </section>
    );
}