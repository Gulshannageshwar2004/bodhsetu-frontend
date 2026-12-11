"use client";

import React, { useEffect, useState } from "react";
import { isStudentLoggedIn, toggleSavedItem } from "../utils/pendingAction";

interface Props {
    itemKind: "book" | "note" | "pyq";
    itemId: number;
    title: string;
    category?: string;
    thumbnailUrl?: string;
    targetUrl?: string;
    onRequireLogin: () => void;
}

function cacheKey(
    listType: "wishlist" | "saved",
    kind: string,
    id: number
    ) {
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

    useEffect(() => {
        if (typeof window === "undefined") return;
        setWishlisted(
        sessionStorage.getItem(cacheKey("wishlist", itemKind, itemId)) === "1"
        );
        setSaved(
        sessionStorage.getItem(cacheKey("saved", itemKind, itemId)) === "1"
        );
    }, [itemKind, itemId]);

    const handleToggle = async (
        e: React.MouseEvent,
        listType: "wishlist" | "saved"
    ) => {
        e.stopPropagation();
        if (!isStudentLoggedIn()) {
        onRequireLogin();
        return;
        }
        if (busy) return;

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
            sessionStorage.setItem(
            cacheKey("wishlist", itemKind, itemId),
            res.saved ? "1" : "0"
            );
        } else {
            setSaved(res.saved);
            sessionStorage.setItem(
            cacheKey("saved", itemKind, itemId),
            res.saved ? "1" : "0"
            );
        }
        }
    };

    return (
        <div className="absolute top-9 right-2.5 z-10 flex flex-col gap-1.5">
        <button
            type="button"
            title={wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
            onClick={(e) => handleToggle(e, "wishlist")}
            className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center text-xs shadow-md transition active:scale-90 cursor-pointer ${
            wishlisted
                ? "bg-rose-500 text-white"
                : "bg-white/90 text-gray-700 hover:bg-rose-50 hover:text-rose-600"
            }`}
        >
            {wishlisted ? "❤️" : "🤍"}
        </button>
        <button
            type="button"
            title={saved ? "Remove from Saved" : "Save for Later"}
            onClick={(e) => handleToggle(e, "saved")}
            className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center text-xs shadow-md transition active:scale-90 cursor-pointer ${
            saved
                ? "bg-indigo-600 text-white"
                : "bg-white/90 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600"
            }`}
        >
            🔖
        </button>
        </div>
    );
}