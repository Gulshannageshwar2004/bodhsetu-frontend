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

    function StarRow({
    label,
    icon,
    value,
    onChange,
    }: {
    label: string;
    icon: string;
    value: number;
    onChange: (val: number) => void;
}) {
    const [hover, setHover] = useState(0);
    return (
        <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
            <span className="text-base shrink-0">{icon}</span>
            <span className="text-xs font-extrabold text-gray-800 truncate">
            {label}
            </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
            {[1, 2, 3, 4, 5].map((star) => (
            <button
                key={star}
                type="button"
                onMouseEnter={() => setHover(star)}
                onMouseLeave={() => setHover(0)}
                onClick={() => onChange(star)}
                className={`text-xl leading-none transition-transform hover:scale-125 cursor-pointer ${
                star <= (hover || value) ? "text-amber-400" : "text-gray-200"
                }`}
            >
                ★
            </button>
            ))}
            <span className="text-[11px] font-extrabold text-indigo-700 w-7 text-right">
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
                    ? (
                        ratedValues.reduce((a, b) => a + b, 0) / ratedValues.length
                        ).toFixed(1)
                    : "0.0";

    useEffect(() => {
        if (!isOpen || !userEmail) return;
        setDoneMsg(null);
        fetch(`${API_BASE}/api/reviews/my-status?email=${encodeURIComponent(userEmail)}`)
        .then((res) => res.json())
        .then((data) => {
            if (data?.has_reviewed && data?.review) {
            setBooksRating(data.review.books_rating || data.review.rating || 5);
            setNotesRating(data.review.notes_rating || data.review.rating || 5);
            setWebsiteRating(data.review.website_rating || data.review.rating || 5);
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
        if (booksRating === 0 && notesRating === 0 && websiteRating === 0) {
            alert("⭐ Kripya kam se kam ek category ko star rating dein.");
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

    return (
        <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
        onClick={onClose}
        >
        <div
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-5 sm:p-6 relative max-h-[92vh] overflow-y-auto"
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
                    ⭐ MULTI-CATEGORY FEEDBACK • +20 POINTS
                </span>
                <h3 className="text-lg font-extrabold text-gray-900">
                    {mode === "logout"
                    ? "Jaane se pehle BodhSetu ko rate karein!"
                    : "BodhSetu kaisa laga?"}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                    Books, Notes aur Website teeno ko alag-alag rate karein
                </p>
                </div>

                {/* Category-wise 5-Star Ratings */}
                <div className="space-y-2 mb-3">
                <StarRow
                    icon="📚"
                    label="Books Experience"
                    value={booksRating}
                    onChange={setBooksRating}
                />
                <StarRow
                    icon="📝"
                    label="Handwritten Notes"
                    value={notesRating}
                    onChange={setNotesRating}
                />
                <StarRow
                    icon="⚡"
                    label="Website UI & Speed"
                    value={websiteRating}
                    onChange={setWebsiteRating}
                />
                </div>

                {/* Auto Overall Score Pill */}
                <div className="flex items-center justify-center gap-2 mb-3.5 text-xs font-extrabold text-indigo-700 bg-indigo-50 py-1.5 rounded-xl">
                <span>Overall Rating:</span>
                <span className="text-amber-500 text-sm">★ {exactAverage} / 5</span>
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
    const cat = data?.category_averages;

    return (
        <section className="w-full bg-white rounded-3xl border border-gray-100 shadow-sm p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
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
                Real verified ratings across Books, Notes &amp; Website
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

        {/* Category Breakdown Strip */}
        {total > 0 && cat && (
            <div className="grid grid-cols-3 gap-2.5 mb-5">
            <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3 text-center">
                <div className="text-[11px] font-bold text-indigo-700">📚 Books</div>
                <div className="text-lg font-black text-gray-900">
                {cat.books.toFixed(1)} <span className="text-amber-400">★</span>
                </div>
            </div>
            <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-3 text-center">
                <div className="text-[11px] font-bold text-purple-700">📝 Notes</div>
                <div className="text-lg font-black text-gray-900">
                {cat.notes.toFixed(1)} <span className="text-amber-400">★</span>
                </div>
            </div>
            <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-3 text-center">
                <div className="text-[11px] font-bold text-emerald-700">⚡ Website</div>
                <div className="text-lg font-black text-gray-900">
                {cat.website.toFixed(1)} <span className="text-amber-400">★</span>
                </div>
            </div>
            </div>
        )}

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

                {/* Per-category mini ratings */}
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-600">
                    <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                    📚 {rev.books_rating}★
                    </span>
                    <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                    📝 {rev.notes_rating}★
                    </span>
                    <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                    ⚡ {rev.website_rating}★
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