"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { isStudentLoggedIn, toggleSavedItem } from "../utils/pendingAction";

interface Props {
  itemKind: "book" | "note" | "pyq";
  itemId: number;
  title: string;
  category?: string;
  thumbnailUrl?: string;
  targetUrl?: string;
  onRequireLogin?: () => void;
}

function storageKey(listType: "wishlist" | "saved", kind: string, id: number) {
  return `bodhsetu_${listType}_${kind}_${id}`;
}

export default function SaveWishlistButtons({
  itemKind,
  itemId,
  title,
  category = "",
  thumbnailUrl = "",
  targetUrl = "",
  onRequireLogin,
}: Props) {
  const [wishlisted, setWishlisted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState<"wishlist" | "saved" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === "undefined") return;
    setWishlisted(
      localStorage.getItem(storageKey("wishlist", itemKind, itemId)) === "1"
    );
    setSaved(
      localStorage.getItem(storageKey("saved", itemKind, itemId)) === "1"
    );
  }, [itemKind, itemId]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleToggle = async (
    e: React.MouseEvent,
    listType: "wishlist" | "saved"
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isStudentLoggedIn()) {
      showToast("🔐 Please login first to save books");
      onRequireLogin?.();
      return;
    }
    if (busy) return;

    // 1. Instant Optimistic UI Color Change + Toast
    const nextValue = listType === "wishlist" ? !wishlisted : !saved;
    if (listType === "wishlist") {
      setWishlisted(nextValue);
      localStorage.setItem(
        storageKey("wishlist", itemKind, itemId),
        nextValue ? "1" : "0"
      );
      showToast(nextValue ? "❤️ Added to Wishlist!" : "🤍 Removed from Wishlist");
    } else {
      setSaved(nextValue);
      localStorage.setItem(
        storageKey("saved", itemKind, itemId),
        nextValue ? "1" : "0"
      );
      showToast(nextValue ? "🔖 Saved to your Profile!" : "Removed from Saved");
    }

    // 2. Sync with PostgreSQL Backend
    setBusy(listType);
    const res = await toggleSavedItem({
      list_type: listType,
      item_kind: itemKind,
      item_id: itemId,
      title,
      category,
      thumbnail_url: thumbnailUrl,
      target_url: targetUrl,
    });
    setBusy(null);

    if (res) {
      if (listType === "wishlist") {
        setWishlisted(res.saved);
        localStorage.setItem(
          storageKey("wishlist", itemKind, itemId),
          res.saved ? "1" : "0"
        );
      } else {
        setSaved(res.saved);
        localStorage.setItem(
          storageKey("saved", itemKind, itemId),
          res.saved ? "1" : "0"
        );
      }
    }
  };

  return (
    <>
      <div
        className="absolute top-9 right-2.5 z-20 flex flex-col gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          title={wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
          onClick={(e) => handleToggle(e, "wishlist")}
          className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center text-xs shadow-md transition-all duration-200 active:scale-90 cursor-pointer ${
            wishlisted
              ? "bg-rose-500 text-white ring-2 ring-white/80 scale-105"
              : "bg-white/95 text-gray-700 hover:bg-rose-50 hover:text-rose-600"
          }`}
        >
          {wishlisted ? "❤️" : "🤍"}
        </button>

        <button
          type="button"
          title={saved ? "Remove from Saved" : "Save for Later"}
          onClick={(e) => handleToggle(e, "saved")}
          className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center text-xs shadow-md transition-all duration-200 active:scale-90 cursor-pointer ${
            saved
              ? "bg-indigo-600 text-white ring-2 ring-white/80 scale-105"
              : "bg-white/95 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600"
          }`}
        >
          {saved ? "✓" : "🔖"}
        </button>
      </div>

      {mounted &&
        toast &&
        createPortal(
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[9999] bg-slate-900 text-white text-xs font-extrabold px-4 py-2.5 rounded-full shadow-2xl border border-white/15 whitespace-nowrap">
            {toast}
          </div>,
          document.body
        )}
    </>
  );
}