"use client";

import React from "react";
import { useRouter } from "next/navigation";
import SaveWishlistButtons from "./SaveWishlistButtons";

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

    export default function TrendingBooksSection({
    books,
    onShowAllBooks,
    onRequireLogin,
    }: TrendingBooksSectionProps) {
    const router = useRouter();
    const trendingBooks = (books || []).slice(0, 4);

    const openBookDetail = (bookId: number) => {
        router.push(`/books/${bookId}`);
    };

    return (
        <section className="w-full">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-gray-900 flex items-center gap-2">
                <span>🔥 Top Trending Books</span>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-green-100 text-green-700">
                FREE
                </span>
            </h2>
            <p className="text-xs md:text-sm text-gray-500 font-medium mt-0.5">
                Tap any book for details, student reviews &amp; free PDF download
            </p>
            </div>

            <button
            type="button"
            onClick={onShowAllBooks}
            className="px-4 py-2 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-700 hover:text-white font-bold text-xs md:text-sm transition-all shadow-sm cursor-pointer"
            >
            Show All Books →
            </button>
        </div>

        {trendingBooks.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {trendingBooks.map((book) => (
                <div
                key={book.id}
                role="button"
                tabIndex={0}
                onClick={() => openBookDetail(book.id)}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openBookDetail(book.id);
                    }
                }}
                className="group relative aspect-[2/3] w-full rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-gray-100 hover:border-purple-200 overflow-hidden bg-gray-100 cursor-pointer"
                >
                {book.thumbnail_path ? (
                    <img
                    src={book.thumbnail_path}
                    alt={book.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-purple-50 text-5xl">
                    📚
                    </div>
                )}

                {/* FREE Badge */}
                <span className="absolute top-2.5 right-2.5 z-10 bg-green-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow">
                    FREE
                </span>

                {/* Wishlist & Save Floating Icons (stopPropagation built-in) */}
                <SaveWishlistButtons
                    itemKind="book"
                    itemId={book.id}
                    title={book.title}
                    category={book.category}
                    thumbnailUrl={book.thumbnail_path || ""}
                    targetUrl={`/books/${book.id}`}
                    onRequireLogin={() => onRequireLogin?.()}
                />

                {/* Bottom Title Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-end p-3 sm:p-3.5 md:p-4 pointer-events-none">
                    {book.category && (
                    <span className="bg-white/20 backdrop-blur-md text-white text-[9px] font-bold px-2 py-0.5 rounded-full w-max mb-1.5 border border-white/30">
                        {book.category}
                    </span>
                    )}
                    <h3 className="font-extrabold text-xs sm:text-sm md:text-base leading-tight text-white drop-shadow-md line-clamp-2">
                    {book.title}
                    </h3>
                    <span className="mt-1.5 text-[10px] font-bold text-purple-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    View Book &amp; Reviews →
                    </span>
                </div>
                </div>
            ))}
            </div>
        ) : (
            <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-8 md:p-10 text-center">
            <span className="text-4xl mb-2 block">📚</span>
            <h3 className="font-extrabold text-gray-900 mb-1">
                Trending Books Coming Soon
            </h3>
            <p className="text-xs md:text-sm text-gray-500 font-medium mb-4">
                Admin panel se book upload hote hi yahan automatic suggestions dikhne lagenge.
            </p>
            <button
                type="button"
                onClick={onShowAllBooks}
                className="px-5 py-2.5 bg-purple-700 text-white rounded-xl text-xs md:text-sm font-bold hover:bg-purple-800 transition shadow-sm cursor-pointer"
            >
                Open Books Library →
            </button>
            </div>
        )}
        </section>
    );
}