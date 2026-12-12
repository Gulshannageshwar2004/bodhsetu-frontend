"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  executePdfAction,
  getStudentAuth,
  isStudentLoggedIn,
  logStudentActivity,
  popPendingAction,
  savePendingAction,
  toggleSavedItem,
} from "../../../utils/pendingAction";

const API_BASE = "https://bodhsetu-backend.onrender.com";

interface BookDetail {
  id: number;
  title: string;
  category: string;
  thumbnail_path: string;
  file_size: string;
  author: string;
  language: string;
  description: string;
  price: number;
}

interface BookReviewItem {
  id: number;
  user_email: string;
  name: string;
  avatar?: string | null;
  rating: number;
  comment: string;
  is_premium: boolean;
  date: string;
}

interface RelatedBook {
  id: number;
  title: string;
  category: string;
  thumbnail_path: string;
  file_size: string;
}

interface BookDetailResponse {
  book: BookDetail;
  ratings: {
    average: number;
    total: number;
    distribution: Record<string, number>;
  };
  reviews: BookReviewItem[];
  related_books: RelatedBook[];
}

export default function BookDetailPage() {
  const params = useParams();
  const router = useRouter();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const bookId = Number(rawId);

  const [data, setData] = useState<BookDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [authChecked, setAuthChecked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [resumeBanner, setResumeBanner] = useState<{ title: string; url: string } | null>(null);

  const [wishlisted, setWishlisted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Start at 0 (empty grey stars) — user khud select karega
  const [myRating, setMyRating] = useState(0);
  const [hoverStar, setHoverStar] = useState(0);
  const [myComment, setMyComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const fetchDetail = async () => {
    if (!bookId || Number.isNaN(bookId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    // 1. Primary API (isolated try/catch so CORS/500 never blocks fallback)
    try {
      const res = await fetch(`${API_BASE}/api/books/${bookId}/detail`);
      if (res.ok) {
        const json: BookDetailResponse = await res.json();
        if (json?.book) {
          setData(json);
          setNotFound(false);

          const { email } = getStudentAuth();
          if (email && Array.isArray(json.reviews)) {
            const mine = json.reviews.find(
              (r) => r.user_email.toLowerCase() === email.toLowerCase()
            );
            if (mine) {
              setMyRating(mine.rating);
              setMyComment(mine.comment);
            } else {
              setMyRating(0);
              setMyComment("");
            }
          }
          setLoading(false);
          return;
        }
      }
    } catch {
      // Fall through to /api/books/all
    }

    // 2. Guaranteed Fallback via /api/books/all
    try {
      const allRes = await fetch(`${API_BASE}/api/books/all`);
      if (allRes.ok) {
        const allBooks = await allRes.json();
        if (Array.isArray(allBooks)) {
          const found = allBooks.find((b: any) => Number(b.id) === bookId);
          if (found) {
            const title = found.title || "Untitled Book";
            const category = found.category || "E-Book";
            const related = allBooks
              .filter((b: any) => Number(b.id) !== bookId)
              .slice(0, 6)
              .map((b: any) => ({
                id: Number(b.id),
                title: b.title || "Book",
                category: b.category || "",
                thumbnail_path: b.thumbnail_path || "",
                file_size: b.file_size || "PDF",
              }));

            setData({
              book: {
                id: Number(found.id),
                title,
                category,
                thumbnail_path: found.thumbnail_path || "",
                file_size: found.file_size || "PDF",
                author: "BodhSetu Library",
                language: "Hindi / English",
                description: `${title} ek popular ${category} e-book hai jo BodhSetu Digital Library mein students ke liye 100% FREE available hai. Aap ise direct online padh sakte hain ya offline reading ke liye PDF download kar sakte hain.`,
                price: 0,
              },
              ratings: {
                average: 0,
                total: 0,
                distribution: { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 },
              },
              reviews: [],
              related_books: related,
            });
            setNotFound(false);
            setLoading(false);
            return;
          }
        }
      }
      setNotFound(true);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const isAuth = isStudentLoggedIn();
    if (!isAuth) {
      if (bookId && !Number.isNaN(bookId)) {
        localStorage.setItem("bodhsetu_redirect_after_login", `/books/${bookId}`);
      }
      router.replace("/?login=1");
      return;
    }

    const auth = getStudentAuth();
    setAuthChecked(true);
    setLoggedIn(true);
    setUserEmail(auth.email);
    setLoading(true);
    setNotFound(false);
    setReviewMsg(null);
    setMyRating(0);
    setMyComment("");

    if (typeof window !== "undefined" && bookId) {
      setWishlisted(localStorage.getItem(`bodhsetu_wishlist_book_${bookId}`) === "1");
      setSaved(localStorage.getItem(`bodhsetu_saved_book_${bookId}`) === "1");
    }

    fetchDetail();
  }, [bookId]);

  useEffect(() => {
    if (!authChecked || !data?.book) return;
    if (isStudentLoggedIn()) {
      logStudentActivity(
        "visit",
        "book",
        data.book.id,
        data.book.title,
        `/books/${data.book.id}`
      );
      const pending = popPendingAction();
      if (pending && pending.kind === "book" && pending.id === data.book.id) {
        const res = executePdfAction(pending);
        if (res.blocked) {
          setResumeBanner({ title: data.book.title, url: res.url });
        }
      }
    }
  }, [authChecked, data?.book?.id]);

  const handleBookAction = (action: "open" | "download") => {
    if (!data?.book) return;
    if (!isStudentLoggedIn()) {
      savePendingAction({
        kind: "book",
        action,
        id: data.book.id,
        title: data.book.title,
        returnPath: `/books/${data.book.id}`,
      });
      router.push("/?login=1");
      return;
    }

    const res = executePdfAction({
      kind: "book",
      id: data.book.id,
      title: data.book.title,
      action,
    });
    if (res.blocked) {
      setResumeBanner({ title: data.book.title, url: res.url });
    }
  };

  const handleToggleList = async (listType: "wishlist" | "saved") => {
    if (!data?.book) return;
    if (!isStudentLoggedIn()) {
      showToast("🔐 Please login first");
      router.push("/?login=1");
      return;
    }

    const nextValue = listType === "wishlist" ? !wishlisted : !saved;
    if (listType === "wishlist") {
      setWishlisted(nextValue);
      localStorage.setItem(`bodhsetu_wishlist_book_${data.book.id}`, nextValue ? "1" : "0");
      showToast(nextValue ? "❤️ Added to Wishlist!" : "🤍 Removed from Wishlist");
    } else {
      setSaved(nextValue);
      localStorage.setItem(`bodhsetu_saved_book_${data.book.id}`, nextValue ? "1" : "0");
      showToast(nextValue ? "🔖 Saved to your Profile!" : "Removed from Saved");
    }

    const res = await toggleSavedItem({
      list_type: listType,
      item_kind: "book",
      item_id: data.book.id,
      title: data.book.title,
      category: data.book.category,
      thumbnail_url: data.book.thumbnail_path,
      target_url: `/books/${data.book.id}`,
    });

    if (res) {
      if (listType === "wishlist") {
        setWishlisted(res.saved);
        localStorage.setItem(`bodhsetu_wishlist_book_${data.book.id}`, res.saved ? "1" : "0");
      } else {
        setSaved(res.saved);
        localStorage.setItem(`bodhsetu_saved_book_${data.book.id}`, res.saved ? "1" : "0");
      }
    }
  };

  const handleShare = async () => {
    if (!data?.book || typeof window === "undefined") return;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${data.book.title} — BodhSetu Free E-Book`,
          text: `Read & Download "${data.book.title}" for free on BodhSetu:`,
          url: shareUrl,
        });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      showToast("🔗 Book link copied!");
      setTimeout(() => setShareCopied(false), 2000);
    } catch {}
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.book) return;
    if (!isStudentLoggedIn() || !userEmail) {
      router.push("/?login=1");
      return;
    }
    if (myRating < 1) {
      showToast("⭐ Pehle 1 se 5 stars select karein");
      return;
    }
    setSubmittingReview(true);
    setReviewMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/books/${data.book.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          rating: myRating,
          comment: myComment.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setReviewMsg(
          json.reward_points > 0
            ? `Thank you! +${json.reward_points} Points added ⭐`
            : "Your book review has been updated! ✅"
        );
        showToast("⭐ Book review saved!");
        await fetchDetail();
      } else {
        alert(json.detail || "Review save nahi hua. Backend deploy check karein.");
      }
    } catch {
      alert("Network error while saving review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (!authChecked || loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (notFound || !data?.book) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex flex-col items-center justify-center p-6 text-center">
        <div className="text-5xl mb-3">📚</div>
        <h1 className="text-xl font-extrabold text-gray-900">Book Not Found</h1>
        <p className="text-xs text-gray-500 mt-1 mb-5">
          Ye book remove ho chuki hai ya link galat hai.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold hover:bg-indigo-700 transition"
        >
          ← Back to BodhSetu
        </Link>
      </div>
    );
  }

  const { book, ratings, reviews, related_books } = data;

  return (
    <div className="min-h-screen bg-[#F4F7FE] text-gray-900 font-sans pb-12">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100 px-4 md:px-8 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-indigo-100 hover:text-indigo-700 flex items-center justify-center font-bold text-gray-700 transition shrink-0 cursor-pointer"
            >
              ←
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                BodhSetu Digital Library
              </p>
              <h1 className="text-sm md:text-base font-extrabold text-gray-900 truncate">
                {book.title}
              </h1>
            </div>
          </div>

          <Link
            href="/"
            className="px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white text-xs font-extrabold transition shrink-0"
          >
            🏠 Home
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 md:px-8 pt-6 space-y-6">
        {resumeBanner && (
          <div className="bg-indigo-600 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
            <p className="text-xs font-bold">
              📄 Ready to open: <span className="underline">{resumeBanner.title}</span>
            </p>
            <a
              href={resumeBanner.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setResumeBanner(null)}
              className="px-4 py-1.5 rounded-xl bg-white text-indigo-700 text-xs font-extrabold"
            >
              Open PDF Now ↗
            </a>
          </div>
        )}

        {/* HERO BOOK DETAIL CARD */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start">
            <div className="md:col-span-4 flex justify-center">
              <div className="relative w-52 sm:w-60 md:w-full max-w-[270px] aspect-[3/4] rounded-2xl overflow-hidden shadow-xl border border-gray-100 bg-slate-100">
                {book.thumbnail_path ? (
                  <img
                    src={book.thumbnail_path}
                    alt={book.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100 p-4 text-center">
                    <span className="text-5xl mb-2">📖</span>
                    <span className="text-xs font-extrabold text-indigo-900">
                      {book.title}
                    </span>
                  </div>
                )}
                <span className="absolute top-3 left-3 bg-emerald-500 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow">
                  100% FREE
                </span>
              </div>
            </div>

            <div className="md:col-span-8 flex flex-col gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="bg-indigo-50 text-indigo-700 text-[11px] font-extrabold px-3 py-1 rounded-full">
                    📚 {book.category || "E-Book"}
                  </span>
                  <span className="bg-amber-50 text-amber-700 text-[11px] font-extrabold px-3 py-1 rounded-full">
                    ⭐{" "}
                    {ratings.total > 0
                      ? `${ratings.average} / 5 (${ratings.total})`
                      : "No ratings yet"}
                  </span>
                </div>

                <h2 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight">
                  {book.title}
                </h2>
                <p className="text-xs font-bold text-gray-500 mt-1">
                  By <span className="text-gray-800">{book.author}</span>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 bg-slate-50 border border-slate-100 rounded-2xl p-3 text-center">
                <div>
                  <div className="text-[10px] font-bold text-gray-400 uppercase">Format</div>
                  <div className="text-xs font-extrabold text-gray-800 mt-0.5">PDF E-Book</div>
                </div>
                <div className="border-x border-slate-200">
                  <div className="text-[10px] font-bold text-gray-400 uppercase">File Size</div>
                  <div className="text-xs font-extrabold text-gray-800 mt-0.5">
                    {book.file_size || "PDF"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-gray-400 uppercase">Access</div>
                  <div className="text-xs font-extrabold text-emerald-600 mt-0.5">
                    Free Forever
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 mb-1.5">
                  Description
                </h3>
                <p className="text-sm text-gray-700 leading-relaxed font-medium whitespace-pre-line">
                  {book.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleBookAction("open")}
                  className="w-full py-3.5 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99] cursor-pointer"
                >
                  <span>👁️</span> Open &amp; Read Online
                </button>
                <button
                  type="button"
                  onClick={() => handleBookAction("download")}
                  className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99] cursor-pointer"
                >
                  <span>⬇️</span> Download Free PDF
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleToggleList("wishlist")}
                  className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                    wishlisted
                      ? "bg-rose-500 border-rose-500 text-white shadow-sm"
                      : "bg-white border-gray-200 text-gray-700 hover:bg-rose-50 hover:text-rose-600"
                  }`}
                >
                  {wishlisted ? "❤️ Wishlisted" : "🤍 Wishlist"}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleList("saved")}
                  className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                    saved
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                      : "bg-white border-gray-200 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700"
                  }`}
                >
                  {saved ? "✓ Saved" : "🔖 Save"}
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold border border-gray-200 bg-white text-gray-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  {shareCopied ? "✅ Link Copied!" : "🔗 Share Book"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* BOOK-SPECIFIC REVIEWS & RATING SECTION */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg md:text-xl font-extrabold text-gray-900">
                ⭐ Reader Ratings &amp; Reviews
              </h3>
              <p className="text-xs text-gray-500 font-medium">
                Is book ko padhne wale students ka real feedback (+10 Reward Points)
              </p>
            </div>
            {ratings.total > 0 && (
              <span className="bg-amber-100 text-amber-800 text-xs font-extrabold px-3 py-1 rounded-full">
                {ratings.average.toFixed(1)} ★ ({ratings.total}{" "}
                {ratings.total === 1 ? "review" : "reviews"})
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSubmitReview}
              className="lg:col-span-5 bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-100 space-y-3"
            >
              <h4 className="text-sm font-extrabold text-gray-900">Rate This Book</h4>

              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverStar(star)}
                    onMouseLeave={() => setHoverStar(0)}
                    onClick={() => setMyRating(star)}
                    className={`text-2xl transition-transform hover:scale-125 cursor-pointer ${
                      star <= (hoverStar || myRating) ? "text-amber-400" : "text-gray-300"
                    }`}
                  >
                    ★
                  </button>
                ))}
                <span className="text-xs font-extrabold text-indigo-700 ml-1">
                  {myRating > 0 ? `${myRating} / 5` : "Tap to rate"}
                </span>
              </div>

              <textarea
                rows={3}
                value={myComment}
                onChange={(e) => setMyComment(e.target.value)}
                placeholder="Ye book aapko kaisi lagi? Apna short review likhein..."
                className="w-full bg-white border border-gray-200 rounded-xl p-3 text-xs font-medium text-gray-800 outline-none focus:border-indigo-500 resize-none"
              />

              {reviewMsg && (
                <p className="text-xs font-extrabold text-emerald-600">{reviewMsg}</p>
              )}

              <button
                type="submit"
                disabled={submittingReview || (loggedIn && myRating < 1)}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition cursor-pointer"
              >
                {!loggedIn
                  ? "Login to Submit Review"
                  : submittingReview
                  ? "Saving..."
                  : myRating < 1
                  ? "Select Stars to Submit ⭐"
                  : "Submit Book Review ⭐"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {reviews.length > 0 ? (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center overflow-hidden shrink-0">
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
                            <span className="text-xs font-extrabold text-gray-900 truncate">
                              {rev.name}
                            </span>
                            {rev.is_premium && (
                              <span className="text-[9px] font-extrabold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full">
                                PRO
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-gray-400 font-semibold">{rev.date}</p>
                        </div>
                      </div>

                      <span className="text-xs font-extrabold bg-amber-50 text-amber-600 px-2 py-0.5 rounded-lg shrink-0">
                        {rev.rating} ★
                      </span>
                    </div>

                    {rev.comment && (
                      <p className="text-xs text-gray-700 leading-relaxed font-medium">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-gray-200 px-4">
                  <p className="text-xs font-bold text-gray-500">
                    Is book par abhi tak koi review nahi hai — pehle reader bano jo apna experience
                    share kare! ⭐
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* MORE BOOKS YOU MAY LIKE */}
        {related_books.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-gray-900">
                🔥 More Free Books You May Like
              </h3>
              <Link
                href="/"
                className="text-xs font-extrabold text-indigo-600 hover:underline"
              >
                Explore All →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
              {related_books.map((rb) => (
                <Link
                  key={rb.id}
                  href={`/books/${rb.id}`}
                  className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 block"
                >
                  {rb.thumbnail_path ? (
                    <img
                      src={rb.thumbnail_path}
                      alt={rb.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-indigo-100 text-3xl">
                      📖
                    </div>
                  )}
                  <span className="absolute top-2 right-2 bg-emerald-500 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full shadow">
                    FREE
                  </span>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-2.5 pt-8">
                    {rb.category && (
                      <span className="inline-block bg-white/20 backdrop-blur-sm text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full mb-1">
                        {rb.category}
                      </span>
                    )}
                    <h4 className="text-xs font-extrabold text-white line-clamp-2 leading-tight">
                      {rb.title}
                    </h4>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[9999] bg-slate-900 text-white text-xs font-extrabold px-4 py-2.5 rounded-full shadow-2xl border border-white/15 whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}