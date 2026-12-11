"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  executePdfAction,
  isStudentLoggedIn,
  logStudentActivity,
  savePendingAction,
} from "../utils/pendingAction";

const API_BASE = "https://bodhsetu-backend.onrender.com";

const BRANCH_ITEMS = [
  { slug: "cse", label: "Computer Science (CSE)", keywords: "cse computer science coding dsa dbms os" },
  { slug: "cse-aiml", label: "CSE - AI & ML", keywords: "aiml ai ml machine learning artificial intelligence" },
  { slug: "cse-ds", label: "CSE - Data Science", keywords: "ds data science python analytics" },
  { slug: "it", label: "Information Technology (IT)", keywords: "it information technology web" },
  { slug: "ece", label: "Electronics & Comm. (ECE)", keywords: "ece electronics communication vlsi" },
  { slug: "me", label: "Mechanical Engineering (ME)", keywords: "me mechanical thermodynamics" },
  { slug: "ce", label: "Civil Engineering (CE)", keywords: "ce civil structural survey" },
  { slug: "ee", label: "Electrical Engineering (EE)", keywords: "ee electrical power circuits" },
];

interface SearchBook {
  id: number;
  title: string;
  category?: string;
  thumbnail_path?: string;
}

interface SearchPyq {
  id: number;
  title: string;
  branch?: string;
  semester?: string;
  exam_year?: string;
  subject_code?: string;
}

export default function GlobalSearchBar({
    onRequireLogin,
}: {
    onRequireLogin: () => void;
}) {
    const router = useRouter();
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const [query, setQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [books, setBooks] = useState<SearchBook[]>([]);
    const [pyqs, setPyqs] = useState<SearchPyq[]>([]);
    const [loaded, setLoaded] = useState(false);

  // Lazy-fetch once when user focuses search bar (keeps initial page load super fast)
const ensureDataLoaded = async () => {
        if (loaded) return;
        setLoaded(true);
        try {
        const [bRes, pRes] = await Promise.all([
            fetch(`${API_BASE}/api/books/all`).catch(() => null),
            fetch(`${API_BASE}/api/pyqs/`).catch(() => null),
        ]);
        const [bData, pData] = await Promise.all([
            bRes && bRes.ok ? bRes.json().catch(() => []) : Promise.resolve([]),
            pRes && pRes.ok ? pRes.json().catch(() => []) : Promise.resolve([]),
        ]);
            if (Array.isArray(bData)) setBooks(bData);
            if (Array.isArray(pData)) setPyqs(pData);
    } catch {
      // ignore network glitches
    }
};

    // Close dropdown on outside click or Escape, focus on Ctrl+K
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
            setIsOpen(false);
        }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            inputRef.current?.focus();
            setIsOpen(true);
            ensureDataLoaded();
        } else if (e.key === "Escape") {
            setIsOpen(false);
        }
        };
        document.addEventListener("mousedown", handleClickOutside);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
        document.removeEventListener("mousedown", handleClickOutside);
        window.removeEventListener("keydown", handleKeyDown);
        };
    }, [loaded]);

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return null;

        const matchedBooks = books
        .filter(
            (b) =>
            String(b.title || "").toLowerCase().includes(q) ||
            String(b.category || "").toLowerCase().includes(q)
        )
        .slice(0, 5);

        const matchedBranches = BRANCH_ITEMS.filter(
        (br) =>
            br.label.toLowerCase().includes(q) ||
            br.slug.toLowerCase().includes(q) ||
            br.keywords.includes(q)
        ).slice(0, 4);

        const matchedPyqs = pyqs
        .filter(
            (p) =>
            String(p.title || "").toLowerCase().includes(q) ||
            String(p.branch || "").toLowerCase().includes(q) ||
            String(p.subject_code || "").toLowerCase().includes(q) ||
            String(p.exam_year || "").toLowerCase().includes(q) ||
            String(p.semester || "").toLowerCase().includes(q)
        )
        .slice(0, 5);

        return {
        books: matchedBooks,
        branches: matchedBranches,
        pyqs: matchedPyqs,
        total: matchedBooks.length + matchedBranches.length + matchedPyqs.length,
        };
    }, [query, books, pyqs]);

    const handleBookClick = (book: SearchBook, action: "open" | "download") => {
        setIsOpen(false);
        if (!isStudentLoggedIn()) {
        savePendingAction({
            kind: "book",
            action,
            id: book.id,
            title: book.title,
            returnPath: "/",
        });
        onRequireLogin();
        return;
        }
        executePdfAction({
        kind: "book",
        id: book.id,
        title: book.title,
        action,
        });
    };

    const handleBranchNavigate = (slug: string, label: string, noteType: "free" | "premium") => {
        setIsOpen(false);
        setQuery("");
        const target = `/notes/${slug}/${noteType}`;
        logStudentActivity("visit", "note", 0, `${label} (${noteType.toUpperCase()} Notes)`, target);
        router.push(target);
    };

    const handlePyqNavigate = (pyq: SearchPyq) => {
        setIsOpen(false);
        setQuery("");
        logStudentActivity("visit", "pyq", pyq.id, pyq.title, "/pyq");
        router.push("/pyq");
    };

    return (
        <div ref={containerRef} className="relative w-full max-w-md">
        <div className="relative flex items-center">
            <span className="absolute left-3.5 text-gray-400 text-sm pointer-events-none">
            🔍
            </span>
            <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => {
                setIsOpen(true);
                ensureDataLoaded();
            }}
            onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
            }}
            placeholder="Search notes, books, PYQs..."
            className="w-full bg-slate-100/90 hover:bg-slate-100 focus:bg-white border border-transparent focus:border-purple-400 rounded-full pl-9 pr-9 py-2 text-xs sm:text-sm font-medium text-gray-800 outline-none transition shadow-sm"
            />
            {query && (
            <button
                type="button"
                onClick={() => {
                setQuery("");
                inputRef.current?.focus();
                }}
                className="absolute right-3 text-gray-400 hover:text-gray-700 text-xs font-bold cursor-pointer"
            >
                ✕
            </button>
            )}
        </div>

        {/* Live Dropdown Results */}
        {isOpen && query.trim().length > 0 && (
            <div className="absolute top-12 left-0 right-0 bg-white rounded-2xl shadow-2xl border border-gray-100 p-3 z-50 max-h-[70vh] overflow-y-auto space-y-3">
            {results && results.total === 0 ? (
                <div className="py-6 text-center">
                <p className="text-xs font-bold text-gray-500">
                    &ldquo;{query}&rdquo; se koi Book, Branch ya PYQ nahi mila.
                </p>
                <p className="text-[11px] text-gray-400 mt-1">
                    Try: CSE, AIML, Musafir, RGPV, ya subject code
                </p>
                </div>
            ) : (
                <>
                {/* 1. Matched Free Books */}
                {results && results.books.length > 0 && (
                    <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 px-2 mb-1.5">
                        📚 Free Books ({results.books.length})
                    </div>
                    <div className="space-y-1">
                        {results.books.map((book) => (
                        <div
                            key={`sb-${book.id}`}
                            className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-indigo-50/70 transition"
                        >
                            <div
                            onClick={() => handleBookClick(book, "open")}
                            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
                            >
                            <div className="w-8 h-10 rounded-md bg-indigo-100 overflow-hidden shrink-0">
                                {book.thumbnail_path ? (
                                <img
                                    src={book.thumbnail_path}
                                    alt={book.title}
                                    className="w-full h-full object-cover"
                                />
                                ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs">
                                    📖
                                </div>
                                )}
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-extrabold text-gray-900 truncate">
                                {book.title}
                                </p>
                                <p className="text-[10px] font-semibold text-gray-500">
                                {book.category || "Free E-Book"}
                                </p>
                            </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                            <button
                                type="button"
                                onClick={() => handleBookClick(book, "open")}
                                className="px-2 py-1 rounded-lg bg-white border border-gray-200 hover:bg-gray-100 text-[10px] font-bold text-gray-700 cursor-pointer"
                            >
                                Open
                            </button>
                            <button
                                type="button"
                                onClick={() => handleBookClick(book, "download")}
                                className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-[10px] font-bold text-white cursor-pointer"
                            >
                                ⬇️
                            </button>
                            </div>
                        </div>
                        ))}
                    </div>
                    </div>
                )}

                {/* 2. Matched Engineering Branches (Handwritten Notes) */}
                {results && results.branches.length > 0 && (
                    <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 px-2 mb-1.5">
                        📝 B.Tech Handwritten Notes
                    </div>
                    <div className="space-y-1">
                        {results.branches.map((br) => (
                        <div
                            key={br.slug}
                            className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-purple-50/70 transition"
                        >
                            <span className="text-xs font-extrabold text-gray-800 truncate">
                            🎓 {br.label}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => handleBranchNavigate(br.slug, br.label, "free")}
                                className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white text-[10px] font-extrabold transition cursor-pointer"
                            >
                                Free Notes
                            </button>
                            <button
                                type="button"
                                onClick={() => handleBranchNavigate(br.slug, br.label, "premium")}
                                className="px-2 py-1 rounded-lg bg-purple-600 text-white hover:bg-purple-700 text-[10px] font-extrabold transition cursor-pointer"
                            >
                                HD Notes
                            </button>
                            </div>
                        </div>
                        ))}
                    </div>
                    </div>
                )}

                {/* 3. Matched PYQ Papers */}
                {results && results.pyqs.length > 0 && (
                    <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 px-2 mb-1.5">
                        📄 PYQ Papers ({results.pyqs.length})
                    </div>
                    <div className="space-y-1">
                        {results.pyqs.map((pyq) => (
                        <button
                            key={`sp-${pyq.id}`}
                            type="button"
                            onClick={() => handlePyqNavigate(pyq)}
                            className="w-full text-left flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-emerald-50/70 transition cursor-pointer"
                        >
                            <div className="min-w-0">
                            <p className="text-xs font-extrabold text-gray-900 truncate">
                                {pyq.title}
                            </p>
                            <p className="text-[10px] font-semibold text-gray-500">
                                {[pyq.branch, pyq.semester, pyq.subject_code, pyq.exam_year]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                            </div>
                            <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md shrink-0">
                            View →
                            </span>
                        </button>
                        ))}
                    </div>
                    </div>
                )}
                </>
            )}
            </div>
        )}
        </div>
    );
}