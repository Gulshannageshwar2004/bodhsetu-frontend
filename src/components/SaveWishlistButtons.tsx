"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { BookmarkSimple, Heart } from "@phosphor-icons/react";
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

const SYNC_EVENT_NAME = "bodhsetu:saved-sync";

function storageKey(listType: "wishlist" | "saved", kind: string, id: number) {
  return `bodhsetu_${listType}_${kind}_${id}`;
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
    // Ignore storage quota or private-mode restrictions
  }
}

function getKindLabel(kind: Props["itemKind"]): string {
  if (kind === "note") return "notes";
  if (kind === "pyq") return "PYQs";
  return "books";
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

  useEffect(() => {
    if (typeof window === "undefined") return;

    const wishlistKey = storageKey("wishlist", itemKind, itemId);
    const savedKey = storageKey("saved", itemKind, itemId);

    const syncFromStorage = () => {
      setWishlisted(readStoredFlag(wishlistKey));
      setSaved(readStoredFlag(savedKey));
    };

    syncFromStorage();

    const handleLocalSync = (evt: Event) => {
      const detail = (
        evt as CustomEvent<{
          listType: "wishlist" | "saved";
          itemKind: string;
          itemId: number;
          value: boolean;
        }>
      ).detail;

      if (!detail || detail.itemKind !== itemKind || detail.itemId !== itemId) {
        return;
      }
      if (detail.listType === "wishlist") {
        setWishlisted(detail.value);
      } else {
        setSaved(detail.value);
      }
    };

    const handleStorageEvent = (evt: StorageEvent) => {
      if (evt.key === wishlistKey || evt.key === savedKey) {
        syncFromStorage();
      }
    };

    window.addEventListener(SYNC_EVENT_NAME, handleLocalSync);
    window.addEventListener("storage", handleStorageEvent);

    return () => {
      window.removeEventListener(SYNC_EVENT_NAME, handleLocalSync);
      window.removeEventListener("storage", handleStorageEvent);
    };
  }, [itemKind, itemId]);

  const broadcastSync = (listType: "wishlist" | "saved", value: boolean) => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent(SYNC_EVENT_NAME, {
        detail: { listType, itemKind, itemId, value },
      })
    );
  };

  const handleToggle = async (
    e: React.MouseEvent,
    listType: "wishlist" | "saved"
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isStudentLoggedIn()) {
      toast.info(`Please sign in first to save ${getKindLabel(itemKind)}.`);
      onRequireLogin?.();
      return;
    }

    if (busy || !Number.isFinite(Number(itemId))) return;

    const prevValue = listType === "wishlist" ? wishlisted : saved;
    const nextValue = !prevValue;
    const key = storageKey(listType, itemKind, itemId);

    // 1. Instant Optimistic UI Update
    if (listType === "wishlist") {
      setWishlisted(nextValue);
    } else {
      setSaved(nextValue);
    }
    writeStoredFlag(key, nextValue);
    broadcastSync(listType, nextValue);

    // 2. Sync with Backend + Automatic Rollback on Failure
    setBusy(listType);
    try {
      const res = await toggleSavedItem({
        list_type: listType,
        item_kind: itemKind,
        item_id: itemId,
        title,
        category,
        thumbnail_url: thumbnailUrl,
        target_url: targetUrl,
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
        broadcastSync(listType, finalValue);
      } else {
        throw new Error("Sync failed");
      }
    } catch {
      // Rollback optimistic state if backend call failed
      if (listType === "wishlist") {
        setWishlisted(prevValue);
      } else {
        setSaved(prevValue);
      }
      writeStoredFlag(key, prevValue);
      broadcastSync(listType, prevValue);
      toast.error("Could not update saved list. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="absolute top-9 right-2.5 z-20 flex flex-col gap-1.5"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={busy === "wishlist"}
        aria-label={wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
        aria-pressed={wishlisted}
        title={wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
        onClick={(e) => handleToggle(e, "wishlist")}
        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full backdrop-blur-md flex items-center justify-center shadow-md transition-all duration-200 active:scale-90 cursor-pointer disabled:opacity-70 ${
          wishlisted
            ? "bg-rose-600 text-white ring-2 ring-white/80"
            : "bg-white/95 text-slate-700 border border-slate-200/80 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
        }`}
      >
        <Heart size={14} weight={wishlisted ? "fill" : "bold"} />
      </button>

      <button
        type="button"
        disabled={busy === "saved"}
        aria-label={saved ? "Remove from Saved" : "Save for Later"}
        aria-pressed={saved}
        title={saved ? "Remove from Saved" : "Save for Later"}
        onClick={(e) => handleToggle(e, "saved")}
        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full backdrop-blur-md flex items-center justify-center shadow-md transition-all duration-200 active:scale-90 cursor-pointer disabled:opacity-70 ${
          saved
            ? "bg-blue-600 text-white ring-2 ring-white/80"
            : "bg-white/95 text-slate-700 border border-slate-200/80 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
        }`}
      >
        <BookmarkSimple size={14} weight={saved ? "fill" : "bold"} />
      </button>
    </div>
  );
}
