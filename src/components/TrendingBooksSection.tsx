"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Books,
  Fire,
  Shuffle,
} from "@phosphor-icons/react";
import SaveWishlistButtons from "./SaveWishlistButtons";
import { isStudentLoggedIn } from "../utils/pendingAction";

export interface BookItem {
  id: number;
  title: string;
  category?: string;
  thumbnail_path?: string;
  file_path?: string;
  file_size?: string;
  price?: number;
}

interface TrendingBooksSectionProps {
  books: BookItem[];
  onShowAllBooks: () => void;
  onSelectBook?: (book: BookItem) => void;
  onRequireLogin?: () => void;
}

const VISIT_SEED_KEY = "bodhsetu_trending_book_visit";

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

// Deterministic seeded shuffle + category-diverse top 4 selection
function pickRotatingTrendingBooks(
  books: BookItem[],
  seed: number | null,
  limit = 4
): BookItem[] {
  if (!Array.isArray(books) || books.length === 0) return [];
  if (seed === null) return books.slice(0, limit);

  if (books.length <= limit) {
    const copy = [...books];
    const shift = ((seed % copy.length) + copy.length) % copy.length;
    return [...copy.slice(shift), ...copy.slice(0, shift)];
  }

  // Mulberry32 seeded PRNG for clean Fisher-Yates shuffle
  const pool = [...books];
  let state = (seed ^ 0x9e3779b9) >>> 0;
  const nextRand = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Prefer distinct categories in the top slots when available
  const selected: BookItem[] = [];
  const usedIds = new Set<number>();
  const usedCategories = new Set<string>();

  for (const book of pool) {
    if (selected.length >= limit) break;
    const cat = (book.category || "").trim().toLowerCase();
    if (cat && !usedCategories.has(cat)) {
      selected.push(book);
      usedIds.add(book.id);
      usedCategories.add(cat);
    }
  }

  for (const book of pool) {
    if (selected.length >= limit) break;
    if (!usedIds.has(book.id)) {
      selected.push(book);
      usedIds.add(book.id);
    }
  }

  return selected;
}

export default function TrendingBooksSection({
  books,
  onShowAllBooks,
  onSelectBook,
  onRequireLogin,
}: TrendingBooksSectionProps) {
  const router = useRouter();
  const [rotationSeed, setRotationSeed] = useState<number | null>(null);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<number, boolean>>({});

  // Rotate trending priority cleanly on each client visit + 15-min window
  useEffect(() => {
    try {
      const prev = Number(localStorage.getItem(VISIT_SEED_KEY) || "0");
      const nextVisit = (Number.isFinite(prev) ? prev : 0) + 1;
      localStorage.setItem(VISIT_SEED_KEY, String(nextVisit));
      const timeSlot = Math.floor(Date.now() / (1000 * 60 * 15));
      setRotationSeed(nextVisit * 131 + timeSlot);
    } catch {
      setRotationSeed(Math.floor(Math.random() * 100000) + 1);
    }
  }, []);

  const trendingBooks = useMemo(
    () => pickRotatingTrendingBooks(books || [], rotationSeed, 4),
    [books, rotationSeed]
  );

  const handleShuffle = () => {
    setRotationSeed((prev) => (prev ?? 1) + 7919);
  };

  const openBookDetail = (book: BookItem) => {
    const safeId = Number(book.id);
    if (!Number.isInteger(safeId) || safeId <= 0) return;

    if (onSelectBook) {
      onSelectBook(book);
      return;
    }

    if (!isStudentLoggedIn()) {
      localStorage.setItem(
        "bodhsetu_redirect_after_login",
        `/books/${safeId}`
      );
      onRequireLogin?.();
      return;
    }
    router.push(`/books/${safeId}`);
  };

  return (
    <section className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
            <Fire size={20} weight="duotone" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-slate-950 leading-none">
                Top Trending Books
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                Free
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-500 font-medium mt-1">
              Fresh picks on every visit — tap any book for reviews and free PDF download
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {(books || []).length > 1 && (
            <button
              type="button"
              onClick={handleShuffle}
              title="Shuffle trending picks"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-950 hover:border-slate-300 hover:bg-slate-50 font-semibold text-xs transition cursor-pointer"
            >
              <Shuffle size={14} weight="bold" />
              <span className="hidden sm:inline">Shuffle</span>
            </button>
          )}

          <button
            type="button"
            onClick={onShowAllBooks}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50/40 font-semibold text-xs sm:text-sm transition cursor-pointer"
          >
            <span>Show All Books</span>
            <ArrowRight size={14} weight="bold" />
          </button>
        </div>
      </div>

      {trendingBooks.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5">
          {trendingBooks.map((book) => {
            const safeThumb =
              isSafeImageSrc(book.thumbnail_path) && !brokenThumbs[book.id]
                ? (book.thumbnail_path as string)
                : null;

            return (
              <div
                key={book.id}
                role="button"
                tabIndex={0}
                onClick={() => openBookDetail(book)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openBookDetail(book);
                  }
                }}
                className="group relative aspect-[2/3] w-full rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-slate-200/85 hover:border-blue-300 overflow-hidden bg-slate-100 cursor-pointer"
              >
                {safeThumb ? (
                  <img
                    src={safeThumb}
                    alt={book.title}
                    loading="lazy"
                    onError={() =>
                      setBrokenThumbs((prev) => ({ ...prev, [book.id]: true }))
                    }
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200/70 text-slate-400 p-4 text-center">
                    <BookOpen size={40} weight="duotone" />
                  </div>
                )}

                <span className="absolute top-2.5 right-2.5 z-10 bg-emerald-600 text-white text-[10px] font-bold tracking-wide px-2 py-0.5 rounded-md shadow-sm">
                  FREE
                </span>

                <SaveWishlistButtons
                  itemKind="book"
                  itemId={book.id}
                  title={book.title}
                  category={book.category}
                  thumbnailUrl={safeThumb || ""}
                  targetUrl={`/books/${book.id}`}
                  onRequireLogin={() => onRequireLogin?.()}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent flex flex-col justify-end p-3 sm:p-3.5 md:p-4 pointer-events-none">
                  {book.category && (
                    <span className="bg-white/20 backdrop-blur-md text-white text-[9px] font-semibold px-2 py-0.5 rounded-md w-max mb-1.5 border border-white/25">
                      {book.category}
                    </span>
                  )}
                  <h3 className="font-bold text-xs sm:text-sm md:text-base leading-tight text-white drop-shadow-sm line-clamp-2">
                    {book.title}
                  </h3>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    View book &amp; reviews
                    <ArrowRight size={11} weight="bold" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 md:p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Books size={24} weight="duotone" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">
            Trending books coming soon
          </h3>
          <p className="text-xs md:text-sm text-slate-500 font-medium mb-4 max-w-md mx-auto">
            New books uploaded to the library will appear here automatically.
          </p>
          <button
            type="button"
            onClick={onShowAllBooks}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs md:text-sm font-semibold transition cursor-pointer"
          >
            <span>Open Books Library</span>
            <ArrowRight size={14} weight="bold" />
          </button>
        </div>
      )}
    </section>
  );
}
