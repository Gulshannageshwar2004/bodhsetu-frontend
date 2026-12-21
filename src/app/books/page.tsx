"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowsClockwise,
  BookOpen,
  BookmarkSimple,
  Books,
  Check,
  ClipboardText,
  Copy,
  DownloadSimple,
  FileText,
  Heart,
  House,
  MagnifyingGlass,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { toggleSavedItem } from "../../utils/pendingAction";

const API_BASE = "https://api.bodhsetu.in";
const FETCH_TIMEOUT_MS = 14000;

type SortMode = "latest" | "az";

interface BookItem {
  id: number;
  title: string;
  category: string;
  author?: string;
  description?: string;
  thumbnail_path?: string | null;
  file_path?: string | null;
  file_size?: string | null;
  price?: number;
}

interface StoredSavedEntry {
  item_kind?: string;
  item_id?: number;
}

function isSafeHttpUrl(url?: string | null): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

function isSafeImageSrc(src?: string | null): src is string {
  if (typeof src !== "string") return false;
  const trimmed = src.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//")) ||
    trimmed.startsWith("data:image/")
  );
}

function buildDownloadUrl(book: BookItem): string | null {
  if (!isSafeHttpUrl(book.file_path)) return null;
  const clean = book.file_path.trim();
  const sep = clean.includes("?") ? "&" : "?";
  return `${clean}${sep}download=1`;
}

export default function FreeBooksLibraryPage() {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [books, setBooks] = useState<BookItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSlowLoad, setIsSlowLoad] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [justSynced, setJustSynced] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [sortMode, setSortMode] = useState<SortMode>("latest");

  const [brokenCovers, setBrokenCovers] = useState<Record<number, boolean>>({});
  const [previewBook, setPreviewBook] = useState<BookItem | null>(null);
  const [copiedBookId, setCopiedBookId] = useState<number | null>(null);
  const [wishlistedIds, setWishlistedIds] = useState<Record<number, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<number, boolean>>({});
  const [busySaveKey, setBusySaveKey] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Gentle slow-load cue if Render backend is waking up
  useEffect(() => {
    if (!isLoading) return;
    const t = setTimeout(() => setIsSlowLoad(true), 3500);
    return () => clearTimeout(t);
  }, [isLoading, retryTick]);

  // Fetch all free books safely with 14s AbortController timeout
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    async function fetchBooks() {
      try {
        const res = await fetch(`${API_BASE}/api/books/all`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          if (!cancelled) {
            setLoadError("Books library load nahi ho paayi. Dobara try karein.");
          }
          return;
        }
        const raw = await res.json().catch(() => []);
        if (cancelled) return;

        const cleanList: BookItem[] = Array.isArray(raw)
          ? raw
              .filter((b) => b && Number.isFinite(Number(b.id)) && b.title)
              .map((b) => ({
                id: Number(b.id),
                title: String(b.title).trim(),
                category: String(b.category || "General").trim(),
                author: b.author ? String(b.author).trim() : "",
                description: b.description ? String(b.description).trim() : "",
                thumbnail_path: b.thumbnail_path || null,
                file_path: b.file_path || null,
                file_size: b.file_size || "PDF",
                price: 0,
              }))
          : [];

        setBooks(cleanList);
        setLoadError(null);

        if (retryTick > 0) {
          setJustSynced(true);
          if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
          syncTimerRef.current = setTimeout(() => setJustSynced(false), 1600);
        }
      } catch (err) {
        if (cancelled) return;
        const isTimeout =
          err instanceof DOMException && err.name === "AbortError";
        setLoadError(
          isTimeout
            ? "Server respond karne mein time le raha hai. Ek baar Retry karein."
            : "Network error — books load nahi ho paayi."
        );
      } finally {
        clearTimeout(timer);
        if (!cancelled) {
          setIsLoading(false);
          setIsSlowLoad(false);
        }
      }
    }

    fetchBooks();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [retryTick]);

  // Silently hydrate logged-in user's existing Wishlist & Saved books (non-blocking)
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    async function hydrateSavedState() {
      let email: string | null = null;
      let token: string | null = null;
      try {
        email = localStorage.getItem("bodhsetu_user_email");
        token = localStorage.getItem("bodhsetu_auth_token");
      } catch {
        email = null;
        token = null;
      }
      if (!email) {
        clearTimeout(timer);
        return;
      }

      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch(
          `${API_BASE}/api/profile/full?email=${encodeURIComponent(email)}`,
          {
            headers,
            cache: "no-store",
            signal: controller.signal,
          }
        );
        if (!res.ok || cancelled) return;
        const json = await res.json().catch(() => null);
        if (cancelled || !json) return;

        const nextWish: Record<number, boolean> = {};
        const nextSaved: Record<number, boolean> = {};

        if (Array.isArray(json.wishlist)) {
          for (const item of json.wishlist as StoredSavedEntry[]) {
            if (item?.item_kind === "book" && Number.isFinite(Number(item.item_id))) {
              nextWish[Number(item.item_id)] = true;
            }
          }
        }
        if (Array.isArray(json.saved)) {
          for (const item of json.saved as StoredSavedEntry[]) {
            if (item?.item_kind === "book" && Number.isFinite(Number(item.item_id))) {
              nextSaved[Number(item.item_id)] = true;
            }
          }
        }

        setWishlistedIds(nextWish);
        setSavedIds(nextSaved);
      } catch {
        // Silent — public browsing never depends on saved-state fetch
      } finally {
        clearTimeout(timer);
      }
    }

    hydrateSavedState();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  // Keyboard shortcuts: "/" focuses search, "Escape" closes preview modal or clears search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "/" && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        if (previewBook) {
          setPreviewBook(null);
        } else if (document.activeElement === searchInputRef.current) {
          setSearchQuery("");
          searchInputRef.current?.blur();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewBook]);

  // Lock body scroll while preview modal is open
  useEffect(() => {
    if (!previewBook) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [previewBook]);

  const handleRefresh = () => {
    setLoadError(null);
    if (books.length === 0) setIsLoading(true);
    setRetryTick((t) => t + 1);
  };

  const handleCopyBookLink = async (bookId: number) => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/books/${bookId}`
        : `https://bodhsetu.in/books/${bookId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedBookId(bookId);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedBookId(null), 1600);
      toast.success("Book link copied.");
    } catch {
      toast.error("Link copy nahi ho paya.");
    }
  };

  const handleToggleList = async (
    e: React.MouseEvent,
    book: BookItem,
    listType: "wishlist" | "saved"
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const opKey = `${listType}-${book.id}`;
    if (busySaveKey === opKey) return;

    let userEmail: string | null = null;
    try {
      userEmail = localStorage.getItem("bodhsetu_user_email");
    } catch {
      userEmail = null;
    }

    if (!userEmail) {
      toast.info("Books save karne ke liye pehle Google se sign in karein.");
      router.push("/?login=1");
      return;
    }

    setBusySaveKey(opKey);
    const setter = listType === "wishlist" ? setWishlistedIds : setSavedIds;
    const prevVal =
      listType === "wishlist"
        ? Boolean(wishlistedIds[book.id])
        : Boolean(savedIds[book.id]);

    // Optimistic toggle
    setter((prev) => ({ ...prev, [book.id]: !prevVal }));

    try {
      await toggleSavedItem({
        list_type: listType,
        item_kind: "book",
        item_id: book.id,
        title: book.title,
        category: book.category,
        thumbnail_url: book.thumbnail_path || "",
        target_url: `/books/${book.id}`,
      });
      toast.success(
        !prevVal
          ? listType === "wishlist"
            ? "Added to Wishlist."
            : "Saved to your Library."
          : listType === "wishlist"
          ? "Removed from Wishlist."
          : "Removed from Saved."
      );
    } catch {
      setter((prev) => ({ ...prev, [book.id]: prevVal }));
      toast.error("Update nahi ho paya. Dobara try karein.");
    } finally {
      setBusySaveKey(null);
    }
  };

  // Dynamic category counts from live books
  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of books) {
      const cat = b.category || "General";
      map.set(cat, (map.get(cat) || 0) + 1);
    }
    const sorted = Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
    return [
      { name: "All", count: books.length },
      ...sorted.map(([name, count]) => ({ name, count })),
    ];
  }, [books]);

  const normalizedQuery = searchQuery.trim().slice(0, 80).toLowerCase();

  const filteredBooks = useMemo(() => {
    const list = books.filter((b) => {
      if (activeCategory !== "All" && b.category !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = `${b.title} ${b.author || ""} ${b.category} ${
        b.description || ""
      }`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });

    if (sortMode === "az") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...list].sort((a, b) => b.id - a.id);
  }, [books, activeCategory, normalizedQuery, sortMode]);

  const hasFilters = activeCategory !== "All" || Boolean(normalizedQuery);
  const previewCover =
    previewBook &&
    isSafeImageSrc(previewBook.thumbnail_path) &&
    !brokenCovers[previewBook.id]
      ? previewBook.thumbnail_path
      : null;
  const previewDownloadUrl = previewBook ? buildDownloadUrl(previewBook) : null;

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#141413] pb-24 md:pb-14">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2.5 px-3.5 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              aria-label="Back to Home"
              onClick={() => router.push("/")}
              className="group bs-press flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E4E4E0] bg-[#FAFAF8] text-[#141413] hover:bg-[#EFEFEC] cursor-pointer"
            >
              <ArrowLeft
                size={16}
                weight="bold"
                className="transition-transform group-hover:-translate-x-0.5"
              />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-extrabold tracking-tight text-[#141413] sm:text-lg">
                  Free Books
                </h1>
                {!isLoading && books.length > 0 && (
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 tabular-nums">
                    {books.length} Free
                  </span>
                )}
              </div>
              <p className="hidden text-[11px] text-[#6B6B66] sm:block">
                Read online or download PDFs — 100% free on BodhSetu
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              aria-label="Refresh books"
              title="Refresh books"
              onClick={handleRefresh}
              className={`bs-press flex h-9 w-9 items-center justify-center rounded-xl border cursor-pointer ${
                justSynced
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-[#E4E4E0] bg-[#FAFAF8] text-[#52524E] hover:bg-[#EFEFEC] hover:text-[#141413]"
              }`}
            >
              {justSynced ? (
                <Check size={15} weight="bold" className="bs-pop-tick" />
              ) : (
                <ArrowsClockwise
                  size={15}
                  weight="bold"
                  className={isLoading ? "animate-spin" : ""}
                />
              )}
            </button>

            <Link
              href="/notes"
              className="bs-press hidden items-center gap-1.5 rounded-xl border border-[#E4E4E0] bg-[#FAFAF8] px-3 py-2 text-xs font-semibold text-[#141413] hover:bg-[#EFEFEC] sm:inline-flex"
            >
              <FileText size={14} weight="duotone" className="text-[#52524E]" />
              <span>Notes</span>
            </Link>

            <Link
              href="/pyq"
              className="bs-press hidden items-center gap-1.5 rounded-xl border border-[#E4E4E0] bg-[#FAFAF8] px-3 py-2 text-xs font-semibold text-[#141413] hover:bg-[#EFEFEC] sm:inline-flex"
            >
              <ClipboardText
                size={14}
                weight="duotone"
                className="text-emerald-700"
              />
              <span>PYQ</span>
            </Link>

            <Link
              href="/"
              className="bs-press inline-flex items-center gap-1.5 rounded-xl bg-[#141413] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2A2A27]"
            >
              <House size={14} weight="duotone" />
              <span className="hidden sm:inline">Home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3.5 py-5 sm:px-6 sm:py-7 lg:px-8 space-y-5">
        {/* Search + Sort + Category Pills Bar */}
        <section className="rounded-2xl border border-[#E4E4E0] bg-white p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <MagnifyingGlass
                size={15}
                weight="bold"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C8C85]"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                maxLength={80}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books by title, author, or category..."
                className="w-full rounded-xl border border-[#E4E4E0] bg-[#FAFAF8] py-2.5 pl-10 pr-11 text-base sm:text-sm font-medium text-[#141413] placeholder:text-[#8C8C85] outline-none transition focus:border-[#00796B] focus:bg-white focus:ring-2 focus:ring-teal-600/10"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="bs-press absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#7A7A74] hover:bg-[#EFEFEC] hover:text-[#141413] cursor-pointer"
                >
                  <X size={14} weight="bold" />
                </button>
              ) : (
                <kbd className="pointer-events-none hidden sm:inline-flex items-center absolute right-3 top-1/2 -translate-y-1/2 rounded border border-[#E4E4E0] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#7A7A74]">
                  /
                </kbd>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end shrink-0">
              <span className="text-[11px] font-semibold text-[#6B6B66] tabular-nums">
                {filteredBooks.length}{" "}
                {filteredBooks.length === 1 ? "book" : "books"}
              </span>

              <div className="inline-flex rounded-xl border border-[#E4E4E0] bg-[#FAFAF8] p-1">
                {(
                  [
                    { id: "latest", label: "Latest" },
                    { id: "az", label: "A–Z" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortMode(opt.id)}
                    className={`bs-press rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                      sortMode === opt.id
                        ? "bg-[#141413] text-white"
                        : "text-[#6B6B66] hover:text-[#141413]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Horizontal Scrollable Category Pills */}
          {categories.length > 1 && (
            <div className="relative">
              <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 pr-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {categories.map((cat) => {
                  const active = activeCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setActiveCategory(cat.name)}
                      className={`bs-press inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        active
                          ? "border-[#00796B] bg-[#00796B] text-white"
                          : "border-[#E4E4E0] bg-[#FAFAF8] text-[#52524E] hover:border-[#BDBDB5] hover:bg-white hover:text-[#141413]"
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-white text-[#6B6B66]"
                        }`}
                      >
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none sm:hidden absolute right-0 top-0 bottom-0 w-7 bg-gradient-to-l from-white via-white/80 to-transparent"
              />
            </div>
          )}

          {/* Active Filter Context Row */}
          {hasFilters && (
            <div className="bs-fade-up flex flex-wrap items-center gap-2 pt-1 border-t border-[#EFEFEC]">
              <span className="text-[11px] font-semibold text-[#6B6B66]">
                Active:
              </span>
              {activeCategory !== "All" && (
                <button
                  type="button"
                  onClick={() => setActiveCategory("All")}
                  className="bs-press inline-flex items-center gap-1 rounded-lg bg-[#141413] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                >
                  <span>{activeCategory}</span>
                  <X size={11} weight="bold" />
                </button>
              )}
              {normalizedQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="bs-press inline-flex items-center gap-1 rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-semibold text-[#141413] cursor-pointer"
                >
                  <span>&ldquo;{searchQuery.trim()}&rdquo;</span>
                  <X size={11} weight="bold" className="text-[#6B6B66]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("All");
                  setSearchQuery("");
                }}
                className="text-[11px] font-semibold text-[#00796B] hover:underline cursor-pointer ml-auto"
              >
                Reset all
              </button>
            </div>
          )}
        </section>

        {/* Error Banner */}
        {loadError && (
          <div className="bs-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900">
            <span className="inline-flex items-center gap-2">
              <WarningCircle size={17} weight="duotone" className="shrink-0" />
              {loadError}
            </span>
            <button
              type="button"
              onClick={handleRefresh}
              className="bs-press inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-1.5 text-white hover:bg-red-800 cursor-pointer"
            >
              <ArrowsClockwise size={13} weight="bold" />
              Retry
            </button>
          </div>
        )}

        {/* Loading Shimmer Grid */}
        {isLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-[#E4E4E0] bg-white p-3 space-y-3"
                >
                  <div className="aspect-[3/4] w-full rounded-xl bs-shimmer-light" />
                  <div className="h-3 w-16 rounded bs-shimmer-light" />
                  <div className="h-4 w-4/5 rounded bs-shimmer-light" />
                  <div className="h-8 w-full rounded-xl bs-shimmer-light" />
                </div>
              ))}
            </div>
            {isSlowLoad && (
              <p className="bs-fade-up text-center text-xs font-medium text-[#6B6B66]">
                Waking up BodhSetu server — just a moment...
              </p>
            )}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="bs-fade-up rounded-2xl border border-dashed border-[#D6D6CF] bg-white px-5 py-14 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E4E4E0] bg-[#FAFAF8] text-[#7A7A74]">
              <Books size={22} weight="duotone" />
            </div>
            <h2 className="text-sm font-bold text-[#141413]">
              {hasFilters
                ? "No books matched your filter"
                : "Books library is updating"}
            </h2>
            <p className="mt-1 text-xs text-[#6B6B66]">
              {hasFilters
                ? "Try clearing the search or switching category."
                : "New free reference books and novels will appear here shortly."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("All");
                }}
                className="bs-press mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#141413] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2A27] cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          /* Books Grid */
          <section
            key={`books-${activeCategory}-${sortMode}-${normalizedQuery}`}
            className="bs-fade-up grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
          >
            {filteredBooks.map((book) => {
              const safeCover =
                isSafeImageSrc(book.thumbnail_path) && !brokenCovers[book.id]
                  ? book.thumbnail_path
                  : null;
              const isWishlisted = Boolean(wishlistedIds[book.id]);
              const isSaved = Boolean(savedIds[book.id]);

              return (
                <article
                  key={book.id}
                  className="group bs-card-interactive flex flex-col overflow-hidden rounded-2xl border border-[#E4E4E0] bg-white hover:border-[#00796B]/55 hover:shadow-md"
                >
                  {/* Cover Image + Floating Quick Save Buttons */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2F2EE]">
                    <Link
                      href={`/books/${book.id}`}
                      className="block h-full w-full"
                    >
                      {safeCover ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={safeCover}
                          alt={book.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenCovers((prev) => ({
                              ...prev,
                              [book.id]: true,
                            }))
                          }
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-[#8C8C85]">
                          <Books size={30} weight="duotone" />
                          <span className="line-clamp-2 text-[11px] font-semibold text-[#6B6B66]">
                            {book.title}
                          </span>
                        </div>
                      )}
                    </Link>

                    {/* Free Badge */}
                    <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-[#141413]/85 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                      FREE
                    </span>

                    {/* Quick Wishlist & Bookmark Actions */}
                    <div className="absolute right-2 top-2 flex flex-col gap-1.5">
                      <button
                        type="button"
                        aria-label={
                          isWishlisted
                            ? "Remove from Wishlist"
                            : "Add to Wishlist"
                        }
                        onClick={(e) => handleToggleList(e, book, "wishlist")}
                        className={`bs-press flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-sm cursor-pointer ${
                          isWishlisted
                            ? "border-rose-300 bg-rose-500 text-white"
                            : "border-white/60 bg-white/90 text-[#52524E] hover:text-rose-600"
                        }`}
                      >
                        <Heart
                          size={13}
                          weight={isWishlisted ? "fill" : "bold"}
                        />
                      </button>
                      <button
                        type="button"
                        aria-label={
                          isSaved ? "Remove from Saved" : "Save Book"
                        }
                        onClick={(e) => handleToggleList(e, book, "saved")}
                        className={`bs-press flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-sm cursor-pointer ${
                          isSaved
                            ? "border-teal-500 bg-[#00796B] text-white"
                            : "border-white/60 bg-white/90 text-[#52524E] hover:text-[#00796B]"
                        }`}
                      >
                        <BookmarkSimple
                          size={13}
                          weight={isSaved ? "fill" : "bold"}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Book Meta + Action Buttons */}
                  <div className="flex flex-1 flex-col justify-between p-3 sm:p-3.5">
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="max-w-[75%] truncate rounded-md border border-[#E4E4E0] bg-[#FAFAF8] px-1.5 py-0.5 text-[10px] font-semibold text-[#52524E]">
                          {book.category}
                        </span>
                        <span className="shrink-0 text-[10px] font-medium text-[#8C8C85] tabular-nums">
                          {book.file_size || "PDF"}
                        </span>
                      </div>

                      <Link href={`/books/${book.id}`} className="mt-2 block">
                        <h2 className="line-clamp-2 text-xs font-bold leading-snug text-[#141413] transition-colors group-hover:text-[#00796B] sm:text-sm">
                          {book.title}
                        </h2>
                      </Link>

                      {book.author && (
                        <p className="mt-1 truncate text-[11px] text-[#6B6B66]">
                          by {book.author}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-1.5 pt-2.5 border-t border-[#EFEFEC]">
                      <Link
                        href={`/books/${book.id}`}
                        className="bs-press flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#141413] py-2 text-[11px] font-semibold text-white hover:bg-[#00796B]"
                      >
                        <BookOpen size={13} weight="bold" />
                        <span>Read</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPreviewBook(book)}
                        className="bs-press rounded-xl border border-[#E4E4E0] bg-[#FAFAF8] px-2.5 py-2 text-[11px] font-semibold text-[#141413] hover:bg-[#EFEFEC] cursor-pointer"
                      >
                        Info
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Quick Book Preview Modal (Bottom Sheet on Phone, Modal on Desktop) */}
      {previewBook && (
        <div
          className="bs-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[1px] p-0 sm:items-center sm:p-5"
          onClick={() => setPreviewBook(null)}
        >
          <div
            className="bs-modal-pop w-full max-w-lg overflow-hidden rounded-t-2xl sm:rounded-2xl border border-[#E4E4E0] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#EFEFEC] px-5 py-3.5">
              <span className="rounded-md border border-[#E4E4E0] bg-[#FAFAF8] px-2 py-0.5 text-[11px] font-semibold text-[#52524E]">
                {previewBook.category}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Copy book link"
                  onClick={() => handleCopyBookLink(previewBook.id)}
                  className={`bs-press inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                    copiedBookId === previewBook.id
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : "border-[#E4E4E0] bg-[#FAFAF8] text-[#52524E] hover:text-[#141413]"
                  }`}
                >
                  {copiedBookId === previewBook.id ? (
                    <>
                      <Check size={13} weight="bold" className="bs-pop-tick" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} weight="bold" />
                      <span>Share</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setPreviewBook(null)}
                  className="bs-press flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] text-[#52524E] hover:text-[#141413] cursor-pointer"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-start gap-4">
                <div className="h-32 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E4E4E0] bg-[#F2F2EE] flex items-center justify-center">
                  {previewCover ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={previewCover}
                      alt={previewBook.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Books size={26} weight="duotone" className="text-[#8C8C85]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold leading-snug text-[#141413]">
                    {previewBook.title}
                  </h3>
                  {previewBook.author && (
                    <p className="mt-1 text-xs font-medium text-[#6B6B66]">
                      Author: {previewBook.author}
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-emerald-800">
                      100% Free PDF
                    </span>
                    <span className="rounded-md bg-[#FAFAF8] border border-[#E4E4E0] px-2 py-0.5 text-[#52524E]">
                      {previewBook.file_size || "PDF"}
                    </span>
                  </div>

                  {/* Quick Wishlist & Save Inside Modal */}
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) =>
                        handleToggleList(e, previewBook, "wishlist")
                      }
                      className={`bs-press inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        wishlistedIds[previewBook.id]
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : "border-[#E4E4E0] bg-white text-[#52524E] hover:text-rose-600"
                      }`}
                    >
                      <Heart
                        size={13}
                        weight={wishlistedIds[previewBook.id] ? "fill" : "bold"}
                      />
                      <span>
                        {wishlistedIds[previewBook.id]
                          ? "Wishlisted"
                          : "Wishlist"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleToggleList(e, previewBook, "saved")}
                      className={`bs-press inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        savedIds[previewBook.id]
                          ? "border-teal-200 bg-teal-50 text-[#00796B]"
                          : "border-[#E4E4E0] bg-white text-[#52524E] hover:text-[#00796B]"
                      }`}
                    >
                      <BookmarkSimple
                        size={13}
                        weight={savedIds[previewBook.id] ? "fill" : "bold"}
                      />
                      <span>{savedIds[previewBook.id] ? "Saved" : "Save"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {previewBook.description && (
                <p className="text-xs leading-relaxed text-[#52524E] bg-[#FAFAF8] rounded-xl border border-[#EFEFEC] p-3.5 max-h-36 overflow-y-auto">
                  {previewBook.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1 pb-[env(safe-area-inset-bottom)]">
                <Link
                  href={`/books/${previewBook.id}`}
                  className="bs-press flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00796B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#00695C]"
                >
                  <BookOpen size={15} weight="bold" />
                  <span>Open Full Book Page</span>
                  <ArrowRight size={13} weight="bold" />
                </Link>

                {previewDownloadUrl && (
                  <a
                    href={previewDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bs-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E4E4E0] bg-white px-4 py-2.5 text-xs font-semibold text-[#141413] hover:bg-[#F7F7F5]"
                  >
                    <DownloadSimple size={15} weight="bold" />
                    <span>Download</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Library Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E4E4E0] bg-white/95 backdrop-blur-md px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(20,20,19,0.04)]"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          <Link
            href="/"
            className="bs-press flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold text-[#6B6B66]"
          >
            <House size={18} weight="regular" />
            <span>Home</span>
          </Link>
          <Link
            href="/notes"
            className="bs-press flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold text-[#6B6B66]"
          >
            <FileText size={18} weight="regular" />
            <span>Notes</span>
          </Link>
          <Link
            href="/pyq"
            className="bs-press flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold text-[#6B6B66]"
          >
            <ClipboardText
              size={18}
              weight="regular"
              className="text-emerald-700"
            />
            <span>PYQ</span>
          </Link>
          <Link
            href="/books"
            aria-current="page"
            className="bs-press flex flex-col items-center justify-center gap-0.5 rounded-xl bg-[#F0F0EC] py-1.5 text-[10px] font-semibold text-[#141413]"
          >
            <Books size={18} weight="fill" className="text-[#00796B]" />
            <span>Books</span>
          </Link>
          <a
            href="/topics"
            className="bs-press flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold text-[#6B6B66]"
          >
            <ArrowUpRight size={18} weight="bold" />
            <span>Topics</span>
          </a>
        </div>
      </nav>
    </div>
  );
}