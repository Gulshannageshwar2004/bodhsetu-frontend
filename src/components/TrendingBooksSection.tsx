"use client";

import React from "react";
import {
    isStudentLoggedIn,
    savePendingAction,
    executePdfAction,
} from "../utils/pendingAction";
import SaveWishlistButtons from "../components/SaveWishlistButtons";
// (TrendingBooksSection.tsx mein same folder hai toh: "./SaveWishlistButtons")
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
    const trendingBooks = books.slice(0, 4);

    const handleBookAction = (book: BookItem, action: "open" | "download") => {
        if (!isStudentLoggedIn()) {
        savePendingAction({
            kind: "book",
            action,
            id: book.id,
            title: book.title,
            returnPath: window.location.pathname,
        });
        onRequireLogin?.();
        return;
        }
        executePdfAction({ kind: "book", id: book.id, title: book.title, action });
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
                Recommended digital books for study, learning &amp; personal growth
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
                onClick={() => handleBookAction(book, "open")}
                className="group relative flex flex-col bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all border border-gray-100 hover:border-purple-200 overflow-hidden cursor-pointer"
                >
                <div className="aspect-[2/3] w-full relative overflow-hidden bg-gray-100">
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

                    <span className="absolute top-3 right-3 bg-green-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow">
                    FREE
                    </span>
                    <SaveWishlistButtons
                        itemKind="book"
                        itemId={book.id}
                        title={book.title}
                        category={book.category}
                        thumbnailUrl={book.thumbnail_path || ""}
                        targetUrl={`https://bodhsetu-backend.onrender.com/api/books/file/${book.id}`}
                        onRequireLogin={onRequireLogin}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-3.5 md:p-4">
                    {book.category && (
                        <span className="bg-white/20 backdrop-blur-md text-white text-[9px] font-bold px-2 py-0.5 rounded-full w-max mb-1.5 border border-white/30">
                        {book.category}
                        </span>
                    )}
                    <h3 className="font-extrabold text-sm md:text-base leading-tight text-white drop-shadow-md line-clamp-2">
                        {book.title}
                    </h3>
                    </div>
                </div>

                <div className="p-2 sm:p-2.5 bg-white flex items-center gap-1.5 w-full">
                    <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        handleBookAction(book, "open");
                    }}
                    className="h-8 px-2 sm:px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap transition active:scale-95 cursor-pointer"
                    >
                    <svg
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-indigo-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.2}
                    >
                        <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                        />
                        <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                    </svg>
                    Open
                    </button>
                    <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        handleBookAction(book, "download");
                    }}
                    className="flex-1 h-8 px-2 sm:px-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shadow-sm transition active:scale-95 cursor-pointer"
                    >
                    <svg
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.3}
                    >
                        <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                        />
                    </svg>
                    Download
                    </button>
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