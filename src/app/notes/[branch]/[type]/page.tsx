"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  isStudentLoggedIn,
  savePendingAction,
  popPendingAction,
} from "../../../../utils/pendingAction";

const API_BASE = "https://api.bodhsetu.in";

const BRANCH_NAME_MAP: Record<string, string> = {
  // Engineering
  cse: "Computer Science (CSE)",
  "cse-ds": "CSE-DS",
  "cse-aiml": "CSE-AIML",
  me: "Mechanical",
  ce: "Civil",
  ece: "Electronics (ECE)",
  it: "IT",
  ee: "Electrical (EE)",

  // Polytechnic (Diploma)
  "poly-cse": "Diploma CSE (Polytechnic)",
  "poly-me": "Diploma Mechanical (Polytechnic)",
  "poly-ce": "Diploma Civil (Polytechnic)",
  "poly-ee": "Diploma Electrical (Polytechnic)",
  "poly-ece": "Diploma Electronics (Polytechnic)",
  "poly-it": "Diploma IT (Polytechnic)",

  // Pharmacy
  "b-pharm": "B.Pharm (Pharmacy)",
  "d-pharm": "D.Pharm (Pharmacy)",
  "m-pharm": "M.Pharm (Pharmacy)",
  pharmaceutics: "Pharmaceutics",
  pharmacology: "Pharmacology",
  "pharm-chem": "Pharmaceutical Chemistry",

  // MBA
  "mba-core": "MBA Core (1st Year)",
  "mba-marketing": "MBA — Marketing Management",
  "mba-finance": "MBA — Finance Management",
  "mba-hr": "MBA — Human Resource (HR)",
  "mba-operations": "MBA — Operations & Supply Chain",
  "mba-analytics": "MBA — Business Analytics / IT",

  // M.Tech
  "mtech-cse": "M.Tech CSE",
  "mtech-ds-ai": "M.Tech Data Science & AI",
  "mtech-vlsi": "M.Tech VLSI & Embedded",
  "mtech-me": "M.Tech Mechanical / Thermal",
  "mtech-ce": "M.Tech Structural / Civil",
  "mtech-ee": "M.Tech Power Systems (EE)",
};

const isSafeUrl = (url?: string | null): boolean => {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  );
};

interface NoteItem {
  id: number;
  title: string;
  branch?: string;
  is_premium?: boolean;
  pages?: number;
  price?: number;
  file_size?: string;
  pdf_link?: string | null;
  file_path?: string;
  thumbnail_path?: string | null;
}

interface PurchasedItem {
  title?: string;
  unlocked?: boolean;
}

export default function NotesPage({
  params,
}: {
  params: { branch: string; type: string };
}) {
  const router = useRouter();

  // Strict route param sanitization
  let decodedBranch = "";
  try {
    decodedBranch = decodeURIComponent(params.branch || "").toLowerCase().trim();
  } catch {
    decodedBranch = "";
  }
  const isValidBranch = /^[a-z0-9-]+$/.test(decodedBranch);
  const branchSlug = isValidBranch ? decodedBranch : "";

  const rawType = (params.type || "").toLowerCase().trim();
  const isValidType = rawType === "premium" || rawType === "free";
  const isPremium = rawType === "premium";
  const noteType = isPremium ? "premium" : "free";

  const branchName =
    BRANCH_NAME_MAP[branchSlug] ||
    branchSlug.replace(/-/g, " ").toUpperCase();

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasFullSubscription, setHasFullSubscription] = useState(false);
  const [unlockedTitles, setUnlockedTitles] = useState<string[]>([]);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<number, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Login Prompt & Popup-Blocked Fallback Banner
  const [loginPromptTitle, setLoginPromptTitle] = useState<string | null>(null);
  const [resumeBanner, setResumeBanner] = useState<{
    title: string;
    url: string;
  } | null>(null);
  const resumedRef = useRef(false);

  // Admin Edit Note Modal states
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPages, setEditPages] = useState("0");
  const [editPrice, setEditPrice] = useState("19");
  const [editThumbUrl, setEditThumbUrl] = useState("");
  const [editThumbFile, setEditThumbFile] = useState<File | null>(null);
  const [editPdfFile, setEditPdfFile] = useState<File | null>(null);
  const [isUpdatingNote, setIsUpdatingNote] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem("bodhsetu_user_email");
    const savedToken = localStorage.getItem("bodhsetu_auth_token");

    const loadUserProfile = (emailToLoad: string) => {
      fetch(
        `${API_BASE}/api/user/profile/?email=${encodeURIComponent(emailToLoad)}`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && !data.error) {
            const plan = data?.subscription?.plan || "";
            setHasFullSubscription(
              Boolean(data?.is_premium) || plan.toLowerCase().includes("premium")
            );
            const items: PurchasedItem[] = Array.isArray(data?.purchased_notes)
              ? data.purchased_notes
              : [];
            const unlocked = items
              .filter((item) => item?.unlocked && item?.title)
              .map((item) => (item.title as string).trim().toLowerCase());
            setUnlockedTitles(unlocked);
          }
        })
        .catch(() => {})
        .finally(() => {
          setProfileLoaded(true);
        });
    };

    if (savedToken) {
      setAuthToken(savedToken);
      fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((authData) => {
          if (authData?.authenticated && authData?.email) {
            setIsAdmin(Boolean(authData.is_admin));
            setUserEmail(authData.email);
            loadUserProfile(authData.email);
          } else {
            setIsAdmin(false);
            if (savedEmail) {
              setUserEmail(savedEmail);
              loadUserProfile(savedEmail);
            } else {
              setProfileLoaded(true);
            }
          }
        })
        .catch(() => {
          setIsAdmin(false);
          if (savedEmail) {
            setUserEmail(savedEmail);
            loadUserProfile(savedEmail);
          } else {
            setProfileLoaded(true);
          }
        });
    } else if (savedEmail) {
      setUserEmail(savedEmail);
      loadUserProfile(savedEmail);
    } else {
      setProfileLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isValidBranch || !isValidType) {
      setNotes([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    const fetchNotes = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/branch-notes/${encodeURIComponent(
            branchSlug
          )}/${encodeURIComponent(noteType)}`
        );
        const data = await response.json();
        if (!cancelled) {
          if (!data.error && Array.isArray(data)) {
            setNotes(data);
          } else {
            setNotes([]);
          }
        }
      } catch (error) {
        console.error("Failed to fetch notes:", error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchNotes();
    return () => {
      cancelled = true;
    };
  }, [branchSlug, noteType, isValidBranch, isValidType]);

  const handleAdminNoteUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdmin) return alert("Unauthorized action.");
    if (!isValidBranch || !isValidType) return alert("Invalid branch or type.");
    if (!uploadFile) return alert("Please select a PDF file");

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      return alert(
        "Session expired. Please Logout and Login again from Dashboard."
      );
    }

    setIsUploading(true);

    const formData = new FormData();
    const titleInput = e.currentTarget.elements.namedItem(
      "title"
    ) as HTMLInputElement;
    const pagesInput = e.currentTarget.elements.namedItem(
      "pages"
    ) as HTMLInputElement | null;
    const priceInput = e.currentTarget.elements.namedItem(
      "price"
    ) as HTMLInputElement | null;

    const title = titleInput.value.trim();
    const pages = pagesInput?.value || "0";
    const price = isPremium ? priceInput?.value || "19" : "0";

    formData.append("title", title);
    formData.append("branch", branchSlug);
    formData.append("note_type", noteType);
    formData.append("pages", pages);
    formData.append("price", price);
    formData.append("admin_email", userEmail || "");
    if (thumbnailFile) {
      formData.append("thumbnail", thumbnailFile);
    }
    formData.append("file", uploadFile);

    try {
      const res = await fetch(`${API_BASE}/api/branch-notes/upload/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();

      if (res.ok && (data.id || data.title)) {
        setNotes((prev) => [
          ...prev,
          { ...data, price: Number(data.price ?? price) },
        ]);
        setShowUploadModal(false);
        setUploadFile(null);
        setThumbnailFile(null);
        alert("Uploaded Successfully! ✅");
      } else {
        alert(data.error || data.detail || "Upload failed");
      }
    } catch {
      alert(
        "Error connecting to server. Render backend wake-up ho raha hoga, 10 sec baad dobara try karo."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const openEditNoteModal = (note: NoteItem) => {
    if (!isAdmin) return;
    setEditingNote(note);
    setEditTitle(note.title || "");
    setEditPages(String(note.pages ?? 0));
    setEditPrice(String(note.price && note.price > 0 ? note.price : 19));
    setEditThumbUrl(
      note.thumbnail_path && !String(note.thumbnail_path).startsWith("data:")
        ? note.thumbnail_path
        : ""
    );
    setEditThumbFile(null);
    setEditPdfFile(null);
  };

  const handleAdminNoteUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdmin || !editingNote) return;

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      return alert(
        "Session expired. Please Logout and Login again from Dashboard."
      );
    }

    const trimmedThumbUrl = editThumbUrl.trim();
    if (trimmedThumbUrl && !isSafeUrl(trimmedThumbUrl)) {
      return alert("Invalid cover image URL. Please use a valid https:// URL.");
    }

    setIsUpdatingNote(true);

    const formData = new FormData();
    formData.append("title", editTitle.trim());
    formData.append("pages", editPages || "0");
    if (isPremium) {
      formData.append("price", editPrice || "19");
    }
    formData.append("admin_email", userEmail || "");

    if (editThumbFile) {
      formData.append("thumbnail", editThumbFile);
    } else if (
      trimmedThumbUrl &&
      trimmedThumbUrl !== editingNote.thumbnail_path
    ) {
      formData.append("thumbnail_url", trimmedThumbUrl);
    }

    if (editPdfFile) {
      formData.append("file", editPdfFile);
    }

    try {
      const res = await fetch(`${API_BASE}/api/branch-notes/${editingNote.id}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();

      if (res.ok && data.note) {
        setNotes((prev) =>
          prev.map((n) => (n.id === data.note.id ? data.note : n))
        );
        setBrokenThumbs((prev) => {
          const next = { ...prev };
          delete next[data.note.id];
          return next;
        });
        setEditingNote(null);
        setEditThumbFile(null);
        setEditPdfFile(null);
        alert("Note Updated Successfully! ✅");
      } else {
        alert(data.error || data.detail || "Update failed");
      }
    } catch {
      alert(
        "Error connecting to server. Render backend wake-up ho raha hoga, 10 sec baad dobara try karo."
      );
    } finally {
      setIsUpdatingNote(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!isAdmin) return;
    if (confirm("Are you sure you want to delete this PDF?")) {
      const token = authToken || localStorage.getItem("bodhsetu_auth_token");
      if (!token) {
        return alert(
          "Session expired. Please Logout and Login again from Dashboard."
        );
      }

      try {
        const response = await fetch(
          `${API_BASE}/api/branch-notes/${id}?admin_email=${encodeURIComponent(
            userEmail || ""
          )}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const data = await response.json();

        if (response.ok && !data.error) {
          setNotes((prev) => prev.filter((note) => note.id !== id));
          alert("Admin: Note deleted successfully!");
        } else {
          alert(data.error || data.detail || "Delete failed");
        }
      } catch {
        alert("Failed to delete note.");
      }
    }
  };

  const isNoteUnlocked = (note: NoteItem) => {
    if (!isPremium) return true;
    const normalizedTitle = (note.title || "").trim().toLowerCase();
    return (
      isAdmin ||
      hasFullSubscription ||
      unlockedTitles.includes(normalizedTitle)
    );
  };

  const redirectToPayment = (note: NoteItem, emailForPay: string) => {
    const notePrice = note.price && note.price > 0 ? note.price : 19;
    const query = new URLSearchParams({
      type: "note",
      title: note.title,
      amount: String(notePrice),
      email: emailForPay,
      returnUrl: `/notes/${branchSlug}/premium`,
    });
    router.push(`/payment?${query.toString()}`);
  };

  const recordAndExecutePdf = (
    note: NoteItem,
    action: "open" | "download"
  ) => {
    const token =
      authToken || localStorage.getItem("bodhsetu_auth_token") || "";
    const activeEmail =
      userEmail || localStorage.getItem("bodhsetu_user_email") || "";

    if (isPremium && !token) {
      savePendingAction({
        kind: "premium_note",
        action,
        id: note.id,
        title: note.title,
        branch: branchSlug,
        returnPath: `/notes/${branchSlug}/${noteType}`,
      });
      setLoginPromptTitle(note.title);
      return;
    }

    const baseDownloadUrl = `${API_BASE}/api/branch-notes/download/${note.id}`;
    const qs = new URLSearchParams();
    if (action === "download") qs.set("download", "1");
    if (isPremium && token) qs.set("token", token);
    const targetUrl = qs.toString()
      ? `${baseDownloadUrl}?${qs.toString()}`
      : baseDownloadUrl;

    if (activeEmail) {
      const fileTitle = note.title.endsWith(".pdf")
        ? note.title
        : `${note.title}.pdf`;
      fetch(`${API_BASE}/api/user/record-download/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        keepalive: true,
        body: JSON.stringify({
          email: activeEmail,
          title: fileTitle,
          size: note.file_size || "PDF",
          type: isPremium ? "Premium Note" : "Free Note",
          url: baseDownloadUrl,
          note_id: note.id,
          is_premium: isPremium,
        }),
      }).catch(() => {});
    }

    if (action === "download") {
      // Attachment header triggers direct file download without leaving the page
      window.location.assign(targetUrl);
      return;
    }

    const win = window.open(targetUrl, "_blank", "noopener,noreferrer");
    if (!win) {
      setResumeBanner({ title: note.title, url: targetUrl });
    }
  };

  const handleNoteAction = (note: NoteItem, action: "open" | "download") => {
    const loggedIn = Boolean(userEmail || authToken || isStudentLoggedIn());

    // 1. Guest User -> Login first, save exact intent to auto-resume after login
    if (!loggedIn) {
      savePendingAction({
        kind: isPremium ? "premium_note" : "free_note",
        action,
        id: note.id,
        title: note.title,
        branch: branchSlug,
        returnPath: `/notes/${branchSlug}/${noteType}`,
      });
      setLoginPromptTitle(note.title);
      return;
    }

    // 2. STRICT LOCK: Premium Note without payment -> NEVER downloads, opens payment
    if (isPremium && !isNoteUnlocked(note)) {
      const activeEmail =
        userEmail || localStorage.getItem("bodhsetu_user_email") || "";
      if (!activeEmail) {
        savePendingAction({
          kind: "premium_note",
          action,
          id: note.id,
          title: note.title,
          branch: branchSlug,
          returnPath: `/notes/${branchSlug}/${noteType}`,
        });
        setLoginPromptTitle(note.title);
        return;
      }
      redirectToPayment(note, activeEmail);
      return;
    }

    // 3. Free Note OR Unlocked Premium Note -> Open or Download
    recordAndExecutePdf(note, action);
  };

  // Auto-Resume after Student Login (runs strictly AFTER profile + notes are loaded)
  useEffect(() => {
    if (resumedRef.current || isLoading || !profileLoaded || notes.length === 0) {
      return;
    }
    const loggedIn = Boolean(userEmail || authToken || isStudentLoggedIn());
    if (!loggedIn) return;

    const pending = popPendingAction();
    if (!pending) return;

    // Do not consume pending actions meant for Books or a different section
    if (pending.kind === "book") {
      savePendingAction(pending);
      return;
    }
    if (
      (isPremium && pending.kind !== "premium_note") ||
      (!isPremium && pending.kind !== "free_note")
    ) {
      savePendingAction(pending);
      return;
    }

    const targetNote = notes.find((n) => n.id === pending.id);
    if (!targetNote) return;

    resumedRef.current = true;
    const safeAction: "open" | "download" =
      pending.action === "download" ? "download" : "open";

    if (!isPremium) {
      recordAndExecutePdf(targetNote, safeAction);
      return;
    }

    // Premium Note: verify access before executing
    if (isNoteUnlocked(targetNote)) {
      recordAndExecutePdf(targetNote, safeAction);
    } else {
      const activeEmail =
        userEmail || localStorage.getItem("bodhsetu_user_email") || "";
      if (activeEmail) {
        redirectToPayment(targetNote, activeEmail);
      }
    }
  }, [
    isLoading,
    profileLoaded,
    notes,
    userEmail,
    authToken,
    isAdmin,
    hasFullSubscription,
    unlockedTitles,
  ]);

  if (!isValidBranch || !isValidType) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 max-w-md w-full">
          <div className="text-4xl mb-3">⚠️</div>
          <h1 className="text-xl font-extrabold text-gray-900 mb-2">
            Invalid Notes Category
          </h1>
          <p className="text-sm text-gray-500 mb-5">
            Ye notes page exist nahi karta. Dashboard par wapas jaakar apni
            branch chunein.
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="bg-purple-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-purple-700 transition cursor-pointer"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FE] p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-row justify-between items-center bg-white p-4 md:p-5 rounded-2xl shadow-sm border border-gray-100 mb-6 gap-2">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-600 shrink-0 hover:bg-purple-100 hover:text-purple-700 transition cursor-pointer"
            >
              ←
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 leading-none">
                  {branchName} Notes
                </h1>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-md font-bold shrink-0 ${
                    isPremium
                      ? "bg-indigo-100 text-indigo-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {isPremium ? "Premium" : "Free"}
                </span>
              </div>
              <p className="text-gray-500 text-xs mt-1 hidden sm:block">
                {isPremium
                  ? "HD full detailed Full Chapter pages exam-ready study material (₹19/PDF)"
                  : "Quick revision & short summary notes (Free)"}
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="bg-purple-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm flex items-center gap-2 shrink-0 hover:bg-purple-700 transition cursor-pointer"
            >
              <span className="text-lg leading-none">+</span> Upload
            </button>
          )}
        </div>

        {/* Free Section → Premium Upgrade Banner */}
        {!isPremium && (
          <div className="mb-6 bg-gradient-to-r from-indigo-600 to-purple-700 text-white rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
            <div>
              <h2 className="font-extrabold text-sm md:text-base">
                👑 Need HD Full Detailed Pro Pages Handwritten Notes?
              </h2>
              <p className="text-xs text-indigo-100 mt-0.5">
                Free section mein short/revision notes hain. Complete
                chapter-wise HD detailed PDFs (₹19/PDF) Premium section mein
                milengi.
              </p>
            </div>
            <button
              onClick={() => router.push(`/notes/${branchSlug}/premium`)}
              className="bg-white text-indigo-700 font-extrabold text-xs px-4 py-2.5 rounded-xl hover:bg-indigo-50 transition shrink-0 cursor-pointer"
            >
              View Premium Notes →
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-700"></div>
          </div>
        ) : (
          <>
            {/* Notes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {notes.map((note) => {
                const unlocked = isNoteUnlocked(note);
                const notePrice =
                  note.price && note.price > 0 ? note.price : 19;
                const rawPreviewUrl =
                  note.pdf_link ||
                  note.file_path ||
                  `${API_BASE}/api/branch-notes/download/${note.id}`;
                const freePreviewUrl = isSafeUrl(rawPreviewUrl)
                  ? rawPreviewUrl
                  : `${API_BASE}/api/branch-notes/download/${note.id}`;
                const safeThumbUrl = isSafeUrl(note.thumbnail_path)
                  ? (note.thumbnail_path as string)
                  : null;
                const showThumbnail =
                  Boolean(safeThumbUrl) && !brokenThumbs[note.id];

                return (
                  <div
                    key={note.id}
                    className="group bg-white rounded-2xl p-4 shadow-sm border border-gray-200 flex flex-col h-full hover:shadow-md transition"
                  >
                    {/* Cover Thumbnail / Free PDF Preview / Premium Card */}
                    <div
                      onClick={() => handleNoteAction(note, "open")}
                      className="w-full h-44 bg-gray-50 rounded-xl mb-4 overflow-hidden relative border border-gray-100 cursor-pointer"
                    >
                      {isAdmin && (
                        <button
                          type="button"
                          title="Edit Note & Thumbnail"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditNoteModal(note);
                          }}
                          className="absolute top-2 left-2 z-30 w-7 h-7 bg-white/95 hover:bg-purple-600 hover:text-white text-purple-700 rounded-full flex items-center justify-center text-xs shadow-md transition-colors cursor-pointer"
                        >
                          ✏️
                        </button>
                      )}

                      {showThumbnail && safeThumbUrl ? (
                        <>
                          <img
                            src={safeThumbUrl}
                            alt={note.title}
                            onError={() =>
                              setBrokenThumbs((prev) => ({
                                ...prev,
                                [note.id]: true,
                              }))
                            }
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {!unlocked && (
                            <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                              <span className="bg-white/90 text-indigo-900 text-xs font-extrabold px-3 py-1 rounded-full shadow">
                                🔒 Locked
                              </span>
                            </div>
                          )}
                          <div
                            className={`absolute top-2 right-2 text-white text-[10px] font-extrabold px-2 py-0.5 rounded shadow-sm z-20 ${
                              isPremium && !unlocked
                                ? "bg-indigo-600"
                                : "bg-red-500"
                            }`}
                          >
                            {isPremium && !unlocked ? `₹${notePrice}` : "PDF"}
                          </div>
                        </>
                      ) : !isPremium && freePreviewUrl ? (
                        <>
                          <div className="absolute inset-0 z-10"></div>
                          <iframe
                            src={`${freePreviewUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                            className="w-full h-[600px] pointer-events-none -mt-12"
                            title={note.title}
                          />
                          <div className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded shadow-sm z-20">
                            PDF
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-indigo-50 to-purple-100 flex flex-col items-center justify-center p-4 text-center">
                          <span className="text-3xl mb-1.5">
                            {unlocked ? "📄" : "🔒"}
                          </span>
                          <span className="text-xs font-extrabold text-indigo-900">
                            {isPremium
                              ? "HD Full Detailed Notes"
                              : "Handwritten Study Notes"}
                          </span>
                          {note.pages && note.pages > 0 ? (
                            <span className="text-[11px] font-bold text-indigo-600 mt-1">
                              {note.pages} Pages PDF
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold text-indigo-600 mt-1">
                              {unlocked
                                ? "Click to Open PDF"
                                : `Click to Unlock for ₹${notePrice}`}
                            </span>
                          )}
                          <div
                            className={`absolute top-2 right-2 text-white text-[10px] font-extrabold px-2 py-0.5 rounded shadow-sm ${
                              unlocked ? "bg-red-500" : "bg-indigo-600"
                            }`}
                          >
                            {unlocked ? "PDF" : `₹${notePrice}`}
                          </div>
                        </div>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-gray-800 mb-1 line-clamp-2 leading-tight">
                      {note.title}
                    </h3>
                    <p className="text-xs text-gray-400 mb-3">
                      {note.file_size || "PDF"}
                      {note.pages && note.pages > 0
                        ? ` • ${note.pages} Pages`
                        : ""}
                    </p>

                    <div className="mt-auto space-y-2">
                      {isPremium && !unlocked ? (
                        <button
                          type="button"
                          onClick={() => handleNoteAction(note, "open")}
                          className="w-full h-9 flex justify-between items-center bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-3.5 rounded-xl text-xs font-bold hover:from-indigo-700 hover:to-purple-700 transition shadow-sm cursor-pointer active:scale-95"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            🔒 Unlock Full PDF
                          </span>
                          <span className="bg-white/20 px-2 py-0.5 rounded text-[11px] font-extrabold">
                            ₹{notePrice}
                          </span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 w-full">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNoteAction(note, "open");
                            }}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap transition active:scale-95 cursor-pointer"
                          >
                            <svg
                              className="w-3.5 h-3.5 shrink-0 text-indigo-600"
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
                              handleNoteAction(note, "download");
                            }}
                            className={`flex-1 h-8 px-2.5 rounded-lg text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shadow-sm transition active:scale-95 cursor-pointer ${
                              isPremium
                                ? "bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700"
                                : "bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700"
                            }`}
                          >
                            <svg
                              className="w-3.5 h-3.5 shrink-0"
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
                      )}

                      {isAdmin && (
                        <div className="flex gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => openEditNoteModal(note)}
                            className="flex-1 text-purple-600 hover:text-white hover:bg-purple-600 text-[10px] font-bold py-2 border border-purple-200 rounded-lg transition cursor-pointer flex items-center justify-center gap-1"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(note.id)}
                            className="flex-1 text-red-500 hover:text-white hover:bg-red-500 text-[10px] font-bold py-2 border border-red-100 rounded-lg transition cursor-pointer flex items-center justify-center gap-1"
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Empty State */}
            {notes.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
                <span className="text-5xl block mb-3 opacity-50">📭</span>
                <h3 className="text-lg font-bold text-gray-700">
                  No PDFs uploaded yet.
                </h3>
                <p className="text-sm text-gray-400 mt-1">
                  {isAdmin
                    ? "Click the upload button to add material."
                    : "Study material will be added soon."}
                </p>
              </div>
            )}
          </>
        )}

        {/* LOGIN REQUIRED MODAL (Login-First -> Auto-Resume) */}
        {loginPromptTitle && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setLoginPromptTitle(null)}
          >
            <div
              className="bg-white p-6 rounded-3xl shadow-2xl max-w-sm w-full text-center relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setLoginPromptTitle(null)}
                className="absolute top-4 right-4 text-gray-400 font-bold hover:text-gray-800 text-lg cursor-pointer"
              >
                ✕
              </button>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl mx-auto mb-3">
                🔐
              </div>
              <h2 className="text-lg font-extrabold text-gray-900 mb-1">
                Login Required
              </h2>
              <p className="text-xs text-gray-500 font-medium mb-4 leading-relaxed">
                <span className="font-bold text-gray-800">
                  {loginPromptTitle}
                </span>{" "}
                access karne ke liye pehle login karein. Login hote hi ye
                automatically continue ho jayega.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setLoginPromptTitle(null)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/?login=1")}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-extrabold hover:from-indigo-700 hover:to-blue-700 transition shadow-sm cursor-pointer"
                >
                  Login Now →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* POPUP-BLOCKED FALLBACK BANNER */}
        {resumeBanner && (
          <div className="fixed bottom-4 right-4 z-50 bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 text-xs font-bold max-w-sm">
            <span className="truncate">✅ Ready: {resumeBanner.title}</span>
            <a
              href={resumeBanner.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setResumeBanner(null)}
              className="bg-white text-emerald-700 px-3 py-1.5 rounded-lg font-extrabold shrink-0"
            >
              Open PDF ↗
            </a>
            <button
              type="button"
              onClick={() => setResumeBanner(null)}
              className="text-white/80 hover:text-white font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* ADMIN UPLOAD MODAL */}
        {showUploadModal && isAdmin && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative animate-fade-in">
              <button
                onClick={() => setShowUploadModal(false)}
                className="absolute top-4 right-4 text-gray-400 font-bold hover:text-gray-800 text-xl cursor-pointer"
              >
                ✕
              </button>
              <h2 className="text-xl font-bold text-gray-900 mb-1">
                Upload {isPremium ? "HD Detailed (Premium)" : "Free"} PDF
              </h2>
              <p className="text-xs text-purple-600 font-bold mb-4">
                Branch: {branchName}
              </p>

              <form onSubmit={handleAdminNoteUpload} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    PDF Title
                  </label>
                  <input
                    name="title"
                    required
                    type="text"
                    placeholder="Eg. Unit 1-2 Complete Handwritten Notes"
                    className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-purple-500 font-medium"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Total Pages
                    </label>
                    <input
                      name="pages"
                      type="number"
                      min="0"
                      defaultValue={isPremium ? "300" : "25"}
                      className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-purple-500 font-medium"
                    />
                  </div>

                  {isPremium && (
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Price (₹)
                      </label>
                      <input
                        name="price"
                        required
                        type="number"
                        min="1"
                        defaultValue="19"
                        className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-purple-500 font-medium"
                      />
                    </div>
                  )}
                </div>

                {/* Cover Image (Optional) + PDF (Required) */}
                <div className="flex gap-3 pt-1">
                  <div className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        setThumbnailFile(e.target.files?.[0] || null)
                      }
                      className="hidden"
                      id="noteThumbUpload"
                    />
                    <label
                      htmlFor="noteThumbUpload"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <span className="text-2xl mb-1.5">🖼️</span>
                      <span className="text-[11px] font-bold text-blue-600 line-clamp-1">
                        {thumbnailFile ? thumbnailFile.name : "Cover Image"}
                      </span>
                      <span className="text-[10px] text-gray-400 mt-0.5">
                        (Optional)
                      </span>
                    </label>
                  </div>

                  <div className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      required
                      onChange={(e) =>
                        setUploadFile(e.target.files?.[0] || null)
                      }
                      className="hidden"
                      id="pdfUpload"
                    />
                    <label
                      htmlFor="pdfUpload"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <span className="text-2xl mb-1.5">📄</span>
                      <span className="text-[11px] font-bold text-purple-600 line-clamp-1">
                        {uploadFile ? uploadFile.name : "Select PDF"}
                      </span>
                      <span className="text-[10px] text-gray-400 mt-0.5">
                        (Required)
                      </span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full bg-gray-900 text-white font-bold p-3 rounded-xl text-sm hover:bg-gray-800 transition shadow-md mt-2 cursor-pointer"
                >
                  {isUploading ? "Uploading..." : "Upload Note"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ADMIN EDIT NOTE MODAL (✏️ PENCIL) */}
        {editingNote && isAdmin && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setEditingNote(null)}
          >
            <div
              className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative animate-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setEditingNote(null)}
                className="absolute top-4 right-4 text-gray-400 font-bold hover:text-gray-800 text-xl cursor-pointer"
              >
                ✕
              </button>
              <h2 className="text-xl font-extrabold text-gray-900 mb-1 flex items-center gap-2">
                ✏️ Edit Note
              </h2>
              <p className="text-xs text-gray-500 font-medium mb-4">
                Thumbnail, Title, Pages ya PDF update karein (saved
                permanently).
              </p>

              <form onSubmit={handleAdminNoteUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    PDF Title
                  </label>
                  <input
                    required
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-purple-500 font-bold text-gray-800"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Total Pages
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editPages}
                      onChange={(e) => setEditPages(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-purple-500 font-bold text-gray-800"
                    />
                  </div>

                  {isPremium && (
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Price (₹)
                      </label>
                      <input
                        required
                        type="number"
                        min="1"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-purple-500 font-bold text-gray-800"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Direct Cover Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={editThumbUrl}
                    onChange={(e) => setEditThumbUrl(e.target.value)}
                    placeholder="https://... (ya neeche nayi photo chunein)"
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-purple-500 font-semibold text-gray-800"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1 border-2 border-dashed border-purple-200 rounded-xl p-4 text-center hover:bg-purple-50/40 transition">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        setEditThumbFile(e.target.files?.[0] || null)
                      }
                      className="hidden"
                      id="editNoteThumbUpload"
                    />
                    <label
                      htmlFor="editNoteThumbUpload"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <span className="text-2xl mb-1">🖼️</span>
                      <span className="text-[10px] font-extrabold text-purple-700 line-clamp-1">
                        {editThumbFile ? editThumbFile.name : "New Cover Photo"}
                      </span>
                    </label>
                  </div>

                  <div className="flex-1 border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(e) =>
                        setEditPdfFile(e.target.files?.[0] || null)
                      }
                      className="hidden"
                      id="editNotePdfUpload"
                    />
                    <label
                      htmlFor="editNotePdfUpload"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <span className="text-2xl mb-1">📄</span>
                      <span className="text-[10px] font-extrabold text-gray-600 line-clamp-1">
                        {editPdfFile ? editPdfFile.name : "Replace PDF (Opt.)"}
                      </span>
                    </label>
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingNote(null)}
                    className="flex-1 bg-gray-100 text-gray-700 font-bold p-3 rounded-xl text-sm hover:bg-gray-200 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingNote}
                    className="flex-1 bg-purple-600 text-white font-bold p-3 rounded-xl text-sm hover:bg-purple-700 transition shadow-md cursor-pointer"
                  >
                    {isUpdatingNote ? "Updating..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
