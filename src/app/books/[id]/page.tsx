"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BookmarkSimple,
  Books,
  ChatTeardropText,
  Check,
  CheckCircle,
  Crown,
  DownloadSimple,
  Eye,
  Fire,
  Heart,
  House,
  ShareNetwork,
  Star,
  X,
} from "@phosphor-icons/react";
import {
  executePdfAction,
  getStudentAuth,
  isStudentLoggedIn,
  logStudentActivity,
  popPendingAction,
  savePendingAction,
  toggleSavedItem,
} from "../../../utils/pendingAction";

const API_BASE = "https://api.bodhsetu.in";
const SYNC_EVENT_NAME = "bodhsetu:saved-sync";
const MAX_COMMENT_CHARS = 500;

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

function isSafeUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  );
}

function isSafeImageSrc(src?: string | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  return isSafeUrl(trimmed) || trimmed.startsWith("data:image/");
}

function readStoredFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeStoredFlag(key: string, value: boolean) {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // Ignore private-mode / quota errors
  }
}

export default function BookDetailPage() {
  const params = useParams();
  const router = useRouter();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const parsedId = Number(rawId);
  const bookId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : 0;

  const [data, setData] = useState<BookDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [authChecked, setAuthChecked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [resumeBanner, setResumeBanner] = useState<{
    title: string;
    url: string;
  } | null>(null);

  const [wishlisted, setWishlisted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [listBusy, setListBusy] = useState<"wishlist" | "saved" | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  // Broken image fallbacks
  const [coverBroken, setCoverBroken] = useState(false);
  const [brokenAvatars, setBrokenAvatars] = useState<Record<number, boolean>>({});
  const [brokenRelated, setBrokenRelated] = useState<Record<number, boolean>>({});

  // Start at 0 (empty stars) — student khud select karega
  const [myRating, setMyRating] = useState(0);
  const [hoverStar, setHoverStar] = useState(0);
  const [myComment, setMyComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const visitedBookRef = useRef<number | null>(null);

  const fetchDetail = useCallback(async () => {
    if (!bookId) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    // 1. Primary API (isolated try/catch so CORS/500 never blocks fallback)
    try {
      const res = await fetch(`${API_BASE}/api/books/${bookId}/detail`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json: BookDetailResponse = await res.json();
        if (json?.book) {
          setData(json);
          setNotFound(false);
          setCoverBroken(false);

          const { email } = getStudentAuth();
          if (email && Array.isArray(json.reviews)) {
            const mine = json.reviews.find(
              (r) => r.user_email.toLowerCase() === email.toLowerCase()
            );
            if (mine) {
              setMyRating(Number(mine.rating) || 0);
              setMyComment(mine.comment || "");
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
      const allRes = await fetch(`${API_BASE}/api/books/all`, {
        cache: "no-store",
      });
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
                author: found.author || "BodhSetu Library",
                language: found.language || "Hindi / English",
                description:
                  found.description ||
                  `${title} ek popular ${category} e-book hai jo BodhSetu Digital Library mein students ke liye free available hai. Aap ise direct online padh sakte hain ya offline reading ke liye PDF download kar sakte hain.`,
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
            setCoverBroken(false);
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
  }, [bookId]);

  useEffect(() => {
    const isAuth = isStudentLoggedIn();
    if (!isAuth) {
      if (bookId) {
        try {
          localStorage.setItem(
            "bodhsetu_redirect_after_login",
            `/books/${bookId}`
          );
        } catch {}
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
    setCoverBroken(false);
    setBrokenAvatars({});
    setBrokenRelated({});

    if (typeof window !== "undefined" && bookId) {
      setWishlisted(readStoredFlag(`bodhsetu_wishlist_book_${bookId}`));
      setSaved(readStoredFlag(`bodhsetu_saved_book_${bookId}`));
    }

    fetchDetail();
  }, [bookId, router, fetchDetail]);

  useEffect(() => {
    if (!authChecked || !data?.book) return;
    if (visitedBookRef.current === data.book.id) return;
    visitedBookRef.current = data.book.id;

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
        if (res.blocked && isSafeUrl(res.url)) {
          setResumeBanner({ title: data.book.title, url: res.url });
        }
      }
    }
  }, [authChecked, data?.book]);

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
    if (res.blocked && isSafeUrl(res.url)) {
      setResumeBanner({ title: data.book.title, url: res.url });
    } else if (action === "download") {
      toast.success("Download started.");
    }
  };

  const broadcastSavedSync = (
    listType: "wishlist" | "saved",
    itemId: number,
    value: boolean
  ) => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent(SYNC_EVENT_NAME, {
        detail: { listType, itemKind: "book", itemId, value },
      })
    );
  };

  const handleToggleList = async (listType: "wishlist" | "saved") => {
    if (!data?.book || listBusy) return;
    if (!isStudentLoggedIn()) {
      toast.info("Please sign in first to save books.");
      router.push("/?login=1");
      return;
    }

    const prevValue = listType === "wishlist" ? wishlisted : saved;
    const nextValue = !prevValue;
    const key = `bodhsetu_${listType}_book_${data.book.id}`;

    // 1. Instant Optimistic UI Update
    if (listType === "wishlist") setWishlisted(nextValue);
    else setSaved(nextValue);
    writeStoredFlag(key, nextValue);
    broadcastSavedSync(listType, data.book.id, nextValue);

    // 2. Sync with Backend + Automatic Rollback on Failure
    setListBusy(listType);
    try {
      const res = await toggleSavedItem({
        list_type: listType,
        item_kind: "book",
        item_id: data.book.id,
        title: data.book.title,
        category: data.book.category,
        thumbnail_url: data.book.thumbnail_path,
        target_url: `/books/${data.book.id}`,
      });

      if (res && typeof res.saved === "boolean") {
        const finalValue = res.saved;
        if (listType === "wishlist") {
          setWishlisted(finalValue);
          toast.success(
            finalValue ? "Added to Wishlist." : "Removed from Wishlist."
          );
        } else {
          setSaved(finalValue);
          toast.success(
            finalValue ? "Saved to your profile." : "Removed from Saved."
          );
        }
        writeStoredFlag(key, finalValue);
        broadcastSavedSync(listType, data.book.id, finalValue);
      } else {
        throw new Error("Sync failed");
      }
    } catch {
      if (listType === "wishlist") setWishlisted(prevValue);
      else setSaved(prevValue);
      writeStoredFlag(key, prevValue);
      broadcastSavedSync(listType, data.book.id, prevValue);
      toast.error("Could not update saved list. Please try again.");
    } finally {
      setListBusy(null);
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
      } catch {
        // User cancelled or Web Share unavailable — fall back to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      toast.success("Book link copied to clipboard.");
      setTimeout(() => setShareCopied(false), 2200);
    } catch {
      toast.info("Copy the URL from your browser address bar to share.");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.book) return;
    if (!isStudentLoggedIn() || !userEmail) {
      router.push("/?login=1");
      return;
    }
    if (myRating < 1) {
      toast.warning("Pehle 1 se 5 stars select karein.");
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
          comment: myComment.trim().slice(0, MAX_COMMENT_CHARS),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        const msg =
          Number(json.reward_points) > 0
            ? `Thank you! +${json.reward_points} reward points added.`
            : "Your book review has been updated.";
        setReviewMsg(msg);
        toast.success(msg);
        await fetchDetail();
      } else {
        toast.error(json.detail || json.error || "Review save nahi ho paya.");
      }
    } catch {
      toast.error("Network error while saving review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (!authChecked || loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 p-4">
        <div className="animate-spin rounded-full h-9 w-9 border-2 border-slate-200 border-t-blue-600" />
        <p className="text-xs font-semibold text-slate-500">
          Loading book details...
        </p>
      </div>
    );
  }

  if (notFound || !data?.book) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center text-slate-900">
        <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm max-w-md w-full">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto mb-3.5">
            <Books size={24} weight="duotone" />
          </div>
          <h1 className="text-lg font-bold text-slate-950">Book not found</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 mb-5 leading-relaxed">
            Ye book remove ho chuki hai ya link galat hai.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
          >
            <ArrowLeft size={14} weight="bold" />
            Back to BodhSetu
          </Link>
        </div>
      </div>
    );
  }

  const { book, ratings, reviews, related_books } = data;
  const safeCover =
    isSafeImageSrc(book.thumbnail_path) && !coverBroken
      ? book.thumbnail_path
      : null;
  const avgRating = Number(ratings?.average) || 0;
  const totalReviews = Number(ratings?.total) || 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-16">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 md:px-8 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Go back"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 hover:text-slate-950 flex items-center justify-center transition shrink-0 cursor-pointer"
            >
              <ArrowLeft size={17} weight="bold" />
            </button>

            <img
              src="/icon.png"
              alt="BodhSetu"
              className="w-8 h-8 rounded-lg object-cover shrink-0 hidden sm:block"
            />

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                BodhSetu Library
              </p>
              <h1 className="text-sm md:text-base font-bold text-slate-950 truncate">
                {book.title}
              </h1>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-950 text-xs font-semibold transition shrink-0"
          >
            <House size={15} weight="duotone" className="text-blue-600" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 md:px-8 pt-6 space-y-6">
        {/* Popup-Blocked Resume Banner */}
        {resumeBanner && (
          <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-md">
            <p className="inline-flex items-center gap-2 text-xs font-semibold min-w-0">
              <CheckCircle
                size={18}
                weight="duotone"
                className="text-emerald-400 shrink-0"
              />
              <span className="truncate">
                Ready to open:{" "}
                <span className="underline">{resumeBanner.title}</span>
              </span>
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={resumeBanner.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setResumeBanner(null)}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-white text-slate-950 text-xs font-bold hover:bg-slate-100 transition"
              >
                Open PDF
                <ArrowUpRight size={13} weight="bold" />
              </a>
              <button
                type="button"
                aria-label="Dismiss banner"
                onClick={() => setResumeBanner(null)}
                className="w-7 h-7 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X size={14} weight="bold" />
              </button>
            </div>
          </div>
        )}

        {/* HERO BOOK DETAIL CARD */}
        <section className="bg-white rounded-2xl md:rounded-3xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start">
            {/* Cover Image */}
            <div className="md:col-span-4 flex justify-center">
              <div className="relative w-52 sm:w-60 md:w-full max-w-[270px] aspect-[3/4] rounded-2xl overflow-hidden shadow-lg border border-slate-200/80 bg-slate-100">
                {safeCover ? (
                  <img
                    src={safeCover}
                    alt={book.title}
                    onError={() => setCoverBroken(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200/70 p-5 text-center text-slate-500">
                    <BookOpen size={44} weight="duotone" className="mb-2.5 text-blue-600" />
                    <span className="text-xs font-bold text-slate-800 line-clamp-3">
                      {book.title}
                    </span>
                  </div>
                )}
                <span className="absolute top-3 left-3 bg-emerald-600 text-white text-[10px] font-bold tracking-wide px-2.5 py-0.5 rounded-md shadow-sm">
                  FREE
                </span>
              </div>
            </div>

            {/* Book Details & Actions */}
            <div className="md:col-span-8 flex flex-col gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-100 text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                    <Books size={13} weight="duotone" />
                    {book.category || "E-Book"}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200/70 text-[11px] font-semibold px-2.5 py-0.5 rounded-md tabular-nums">
                    <Star size={12} weight="fill" className="text-amber-400" />
                    {totalReviews > 0
                      ? `${avgRating.toFixed(1)} / 5 (${totalReviews})`
                      : "No ratings yet"}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-950 leading-tight">
                  {book.title}
                </h2>
                <p className="text-xs font-medium text-slate-500 mt-1.5">
                  By{" "}
                  <span className="font-semibold text-slate-800">
                    {book.author || "BodhSetu Library"}
                  </span>
                  {book.language ? ` · ${book.language}` : ""}
                </p>
              </div>

              {/* Specs Bar */}
              <div className="grid grid-cols-3 gap-2.5 bg-slate-50/80 border border-slate-200/75 rounded-xl p-3 text-center">
                <div>
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Format
                  </div>
                  <div className="text-xs font-bold text-slate-800 mt-0.5">
                    PDF E-Book
                  </div>
                </div>
                <div className="border-x border-slate-200/80">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    File Size
                  </div>
                  <div className="text-xs font-bold text-slate-800 mt-0.5 tabular-nums">
                    {book.file_size || "PDF"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Access
                  </div>
                  <div className="text-xs font-bold text-emerald-600 mt-0.5">
                    Free Forever
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  About This Book
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium whitespace-pre-line">
                  {book.description}
                </p>
              </div>

              {/* Primary CTA Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleBookAction("open")}
                  className="w-full py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"
                >
                  <Eye size={17} weight="bold" className="text-blue-300" />
                  Open &amp; Read Online
                </button>
                <button
                  type="button"
                  onClick={() => handleBookAction("download")}
                  className="w-full py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"
                >
                  <DownloadSimple size={17} weight="bold" />
                  Download Free PDF
                </button>
              </div>

              {/* Secondary Utility Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={listBusy === "wishlist"}
                  aria-pressed={wishlisted}
                  onClick={() => handleToggleList("wishlist")}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-60 ${
                    wishlisted
                      ? "bg-rose-600 border-rose-600 text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                  }`}
                >
                  <Heart size={14} weight={wishlisted ? "fill" : "bold"} />
                  {wishlisted ? "Wishlisted" : "Wishlist"}
                </button>

                <button
                  type="button"
                  disabled={listBusy === "saved"}
                  aria-pressed={saved}
                  onClick={() => handleToggleList("saved")}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-60 ${
                    saved
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200"
                  }`}
                >
                  <BookmarkSimple size={14} weight={saved ? "fill" : "bold"} />
                  {saved ? "Saved" : "Save"}
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer"
                >
                  {shareCopied ? (
                    <>
                      <Check size={14} weight="bold" className="text-emerald-600" />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <ShareNetwork size={14} weight="bold" />
                      Share Book
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* BOOK-SPECIFIC RATINGS & REVIEWS SECTION */}
        <section className="bg-white rounded-2xl md:rounded-3xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                <Star size={18} weight="duotone" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-950">
                  Reader Ratings &amp; Reviews
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Share your honest review of this book (+10 reward points)
                </p>
              </div>
            </div>

            {totalReviews > 0 && (
              <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200/70 text-xs font-bold px-3 py-1 rounded-lg tabular-nums">
                {avgRating.toFixed(1)}
                <Star size={12} weight="fill" className="text-amber-400" />
                <span className="text-amber-700/80 font-semibold">
                  ({totalReviews} {totalReviews === 1 ? "review" : "reviews"})
                </span>
              </span>
            )}
          </div>

          {/* Rating Breakdown Strip (when ratings exist) */}
          {totalReviews > 0 && ratings?.distribution && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/80 rounded-2xl p-4 border border-slate-200/75">
              <div className="flex flex-col items-center justify-center text-center md:border-r border-slate-200/80 md:pr-4">
                <div className="text-3xl font-extrabold text-slate-950 leading-none tabular-nums">
                  {avgRating.toFixed(1)}
                </div>
                <div className="flex items-center gap-0.5 my-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={14}
                      weight={star <= Math.round(avgRating) ? "fill" : "regular"}
                      className={
                        star <= Math.round(avgRating)
                          ? "text-amber-400"
                          : "text-slate-300"
                      }
                    />
                  ))}
                </div>
                <p className="text-[11px] font-semibold text-slate-500">
                  {totalReviews} {totalReviews === 1 ? "rating" : "ratings"}
                </p>
              </div>

              <div className="md:col-span-2 flex flex-col justify-center space-y-1.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = Number(ratings.distribution[String(star)]) || 0;
                  const pct =
                    totalReviews > 0
                      ? Math.round((count / totalReviews) * 100)
                      : 0;
                  return (
                    <div key={star} className="flex items-center gap-2.5 text-xs">
                      <span className="w-9 font-semibold text-slate-600 inline-flex items-center gap-1 tabular-nums">
                        {star}
                        <Star size={11} weight="fill" className="text-amber-400" />
                      </span>
                      <div className="flex-1 h-2 bg-slate-200/80 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-7 text-right text-[11px] font-semibold text-slate-500 tabular-nums">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Write / Update Review Form */}
            <form
              onSubmit={handleSubmitReview}
              className="lg:col-span-5 bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/75 space-y-3.5 h-fit"
            >
              <h4 className="text-sm font-bold text-slate-950">Rate this book</h4>

              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (hoverStar || myRating);
                  return (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} out of 5`}
                      onMouseEnter={() => setHoverStar(star)}
                      onMouseLeave={() => setHoverStar(0)}
                      onClick={() => setMyRating(star)}
                      className="p-0.5 transition-transform hover:scale-115 cursor-pointer"
                    >
                      <Star
                        size={24}
                        weight={active ? "fill" : "regular"}
                        className={active ? "text-amber-400" : "text-slate-300"}
                      />
                    </button>
                  );
                })}
                <span className="text-xs font-semibold text-slate-600 ml-2 tabular-nums">
                  {myRating > 0 ? `${myRating} / 5` : "Tap to rate"}
                </span>
              </div>

              <div>
                <textarea
                  rows={3}
                  maxLength={MAX_COMMENT_CHARS}
                  value={myComment}
                  onChange={(e) => setMyComment(e.target.value)}
                  placeholder="Ye book aapko kaisi lagi? Apna short review likhein..."
                  className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-600 resize-none transition"
                />
                <div className="flex justify-end mt-1">
                  <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                    {myComment.length}/{MAX_COMMENT_CHARS}
                  </span>
                </div>
              </div>

              {reviewMsg && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle size={15} weight="duotone" />
                  {reviewMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingReview || (loggedIn && myRating < 1)}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
              >
                {!loggedIn
                  ? "Sign in to Submit Review"
                  : submittingReview
                  ? "Saving..."
                  : myRating < 1
                  ? "Select Stars to Submit"
                  : "Submit Book Review"}
              </button>
            </form>

            {/* Reviews List */}
            <div className="lg:col-span-7 space-y-3">
              {reviews.length > 0 ? (
                reviews.map((rev) => {
                  const safeAvatar =
                    isSafeImageSrc(rev.avatar) && !brokenAvatars[rev.id]
                      ? (rev.avatar as string)
                      : null;
                  return (
                    <article
                      key={rev.id}
                      className="bg-slate-50/75 rounded-2xl p-4 border border-slate-200/75 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center overflow-hidden shrink-0">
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
                              <span className="text-xs font-bold text-slate-950 truncate">
                                {rev.name}
                              </span>
                              {rev.is_premium && (
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 px-1.5 py-0.5 rounded-md">
                                  <Crown
                                    size={9}
                                    weight="fill"
                                    className="text-amber-500"
                                  />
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

                      {rev.comment && (
                        <p className="text-xs text-slate-700 leading-relaxed font-medium">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      )}
                    </article>
                  );
                })
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-10 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 px-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mb-2.5">
                    <ChatTeardropText size={20} weight="duotone" />
                  </div>
                  <p className="text-xs font-semibold text-slate-500 max-w-xs">
                    Is book par abhi tak koi review nahi hai — pehle reader bano jo
                    apna experience share kare.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* MORE BOOKS YOU MAY LIKE */}
        {related_books.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-950 flex items-center gap-2">
                <Fire size={19} weight="duotone" className="text-amber-500" />
                More Free Books You May Like
              </h3>
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 transition"
              >
                Explore all
                <ArrowRight size={13} weight="bold" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
              {related_books.map((rb) => {
                const safeRelThumb =
                  isSafeImageSrc(rb.thumbnail_path) && !brokenRelated[rb.id]
                    ? rb.thumbnail_path
                    : null;

                return (
                  <Link
                    key={rb.id}
                    href={`/books/${rb.id}`}
                    className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/85 hover:border-blue-300 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 block"
                  >
                    {safeRelThumb ? (
                      <img
                        src={safeRelThumb}
                        alt={rb.title}
                        loading="lazy"
                        onError={() =>
                          setBrokenRelated((prev) => ({
                            ...prev,
                            [rb.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                        <BookOpen size={28} weight="duotone" />
                      </div>
                    )}
                    <span className="absolute top-2 right-2 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md shadow-sm">
                      FREE
                    </span>
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent p-2.5 pt-8">
                      {rb.category && (
                        <span className="inline-block bg-white/20 backdrop-blur-sm text-white text-[8px] font-semibold px-1.5 py-0.5 rounded-md mb-1 border border-white/20">
                          {rb.category}
                        </span>
                      )}
                      <h4 className="text-xs font-bold text-white line-clamp-2 leading-tight">
                        {rb.title}
                      </h4>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
