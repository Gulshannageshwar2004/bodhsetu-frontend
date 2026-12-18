"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowsClockwise,
  CheckCircle,
  Crown,
  DownloadSimple,
  Eye,
  FilePdf,
  Files,
  GearSix,
  House,
  Image as ImageIcon,
  LockSimple,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  UploadSimple,
  WarningCircle,
  WifiHigh,
  WifiSlash,
  X,
} from "@phosphor-icons/react";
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

  // Nursing
  "bsc-nursing": "B.Sc Nursing",
  "gnm-nursing": "GNM Nursing",
  "anm-nursing": "ANM Nursing",
  "pb-bsc-nursing": "Post Basic B.Sc Nursing",
  "msc-nursing": "M.Sc Nursing",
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

const isSafeImageSrc = (src?: string | null): boolean => {
  if (!src) return false;
  const trimmed = src.trim();
  return isSafeUrl(trimmed) || trimmed.startsWith("data:image/");
};

const isPdfFile = (file: File): boolean =>
  file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

interface UploadProgressState {
  percent: number;
  loadedMB: string;
  totalMB: string;
  stage: "uploading" | "processing";
}

interface XhrUploadResult {
  ok: boolean;
  status: number;
  data: Record<string, any>;
}

const uploadFormDataWithProgress = (
  url: string,
  method: "POST" | "PUT",
  token: string,
  formData: FormData,
  onProgress: (state: UploadProgressState) => void,
  xhrRef: React.MutableRefObject<XMLHttpRequest | null>
): Promise<XhrUploadResult> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;

    xhr.open(method, url, true);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.timeout = 180000; // 3 min timeout for large HD PDFs

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const rawPercent = Math.round((event.loaded / event.total) * 100);
        const isDoneSending = event.loaded >= event.total;
        onProgress({
          percent: isDoneSending ? 99 : Math.min(rawPercent, 99),
          loadedMB: (event.loaded / (1024 * 1024)).toFixed(2),
          totalMB: (event.total / (1024 * 1024)).toFixed(2),
          stage: isDoneSending ? "processing" : "uploading",
        });
      }
    };

    xhr.onload = () => {
      xhrRef.current = null;
      let parsed: Record<string, any> = {};
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        parsed = { error: "Invalid server response." };
      }
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        data: parsed,
      });
    };

    xhr.onerror = () => {
      xhrRef.current = null;
      reject(
        new Error(
          "Network issue! Internet check karo ya 10 sec baad dobara try karo."
        )
      );
    };

    xhr.ontimeout = () => {
      xhrRef.current = null;
      reject(
        new Error("Upload timeout ho gaya (slow network). Dobara try karein.")
      );
    };

    xhr.onabort = () => {
      xhrRef.current = null;
      reject(new Error("UPLOAD_ABORTED"));
    };

    xhr.send(formData);
  });
};

// Shimmer Skeleton Card Grid
function NotesSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: 8 }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl p-3.5 border border-slate-200/80 flex flex-col h-full animate-pulse"
        >
          <div className="w-full h-44 bg-slate-200/75 rounded-xl mb-3.5 relative overflow-hidden">
            <div className="absolute top-2.5 right-2.5 w-10 h-4 bg-slate-300/80 rounded" />
          </div>
          <div className="space-y-2 mb-2.5">
            <div className="h-4 bg-slate-200 rounded-md w-11/12" />
            <div className="h-3.5 bg-slate-200/75 rounded-md w-2/3" />
          </div>
          <div className="h-3 bg-slate-100 rounded-md w-2/5 mb-4" />
          <div className="mt-auto flex items-center gap-2">
            <div className="h-8 w-16 bg-slate-200/80 rounded-lg" />
            <div className="h-8 flex-1 bg-slate-200 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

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
  const [searchQuery, setSearchQuery] = useState("");
  const [brokenThumbs, setBrokenThumbs] = useState<Record<number, boolean>>({});
  const [isMobileView, setIsMobileView] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSlowNetwork, setIsSlowNetwork] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [retryTrigger, setRetryTrigger] = useState(0);

  // Admin Upload Modal states + real progress
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] =
    useState<UploadProgressState | null>(null);
  const uploadXhrRef = useRef<XMLHttpRequest | null>(null);

  // Login Prompt & Popup-Blocked Fallback Banner
  const [loginPromptTitle, setLoginPromptTitle] = useState<string | null>(null);
  const [resumeBanner, setResumeBanner] = useState<{
    title: string;
    url: string;
  } | null>(null);
  const resumedRef = useRef(false);

  // Admin Edit Note Modal states + real progress
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPages, setEditPages] = useState("0");
  const [editPrice, setEditPrice] = useState("19");
  const [editThumbUrl, setEditThumbUrl] = useState("");
  const [editThumbFile, setEditThumbFile] = useState<File | null>(null);
  const [editPdfFile, setEditPdfFile] = useState<File | null>(null);
  const [isUpdatingNote, setIsUpdatingNote] = useState(false);
  const [editProgress, setEditProgress] = useState<UploadProgressState | null>(
    null
  );
  const editXhrRef = useRef<XMLHttpRequest | null>(null);

  // In-App Delete Confirmation Modal states
  const [deleteTarget, setDeleteTarget] = useState<NoteItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Detect screen size for PDF preview rendering
  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Escape key closes open modals cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLoginPromptTitle(null);
        if (!isUploading) setShowUploadModal(false);
        if (!isUpdatingNote) setEditingNote(null);
        if (!isDeleting) setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isUploading, isUpdatingNote, isDeleting]);

  // Cleanup active XHR uploads on unmount
  useEffect(() => {
    return () => {
      uploadXhrRef.current?.abort();
      editXhrRef.current?.abort();
    };
  }, []);

  // Auto-retry when internet reconnects after a network error
  useEffect(() => {
    const handleOnline = () => {
      if (networkError) {
        setRetryTrigger((prev) => prev + 1);
      }
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [networkError]);

  useEffect(() => {
    const savedEmail = localStorage.getItem("bodhsetu_user_email");
    const savedToken = localStorage.getItem("bodhsetu_auth_token");

    const loadUserProfile = (emailToLoad: string) => {
      fetch(
        `${API_BASE}/api/user/profile/?email=${encodeURIComponent(emailToLoad)}`,
        { cache: "no-store" }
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
        cache: "no-store",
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
    const controller = new AbortController();

    setIsLoading(true);
    setNetworkError(null);
    setIsSlowNetwork(false);

    // Show slow network hint after 4.5s while keeping skeleton UI
    const slowTimer = setTimeout(() => {
      if (!cancelled) setIsSlowNetwork(true);
    }, 4500);

    // Abort hung requests after 25s
    const timeoutTimer = setTimeout(() => {
      controller.abort();
    }, 25000);

    const fetchNotes = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/branch-notes/${encodeURIComponent(
            branchSlug
          )}/${encodeURIComponent(noteType)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (!response.ok) {
          throw new Error(`Server error (${response.status})`);
        }
        const data = await response.json();
        if (!cancelled) {
          if (!data.error && Array.isArray(data)) {
            setNotes(data);
            setNetworkError(null);
          } else {
            setNotes([]);
          }
        }
      } catch (error: any) {
        if (!cancelled) {
          if (error?.name === "AbortError") {
            setNetworkError(
              "Connection slow hai ya server wake-up ho raha hai. Retry karein."
            );
          } else if (typeof navigator !== "undefined" && !navigator.onLine) {
            setNetworkError(
              "Internet disconnected hai. Online hote hi notes load ho jayenge."
            );
          } else {
            setNetworkError(
              "Network issue! Notes load nahi ho paaye. Dobara try karein."
            );
          }
        }
      } finally {
        clearTimeout(slowTimer);
        clearTimeout(timeoutTimer);
        if (!cancelled) {
          setIsLoading(false);
          setIsSlowNetwork(false);
        }
      }
    };

    fetchNotes();
    return () => {
      cancelled = true;
      clearTimeout(slowTimer);
      clearTimeout(timeoutTimer);
      controller.abort();
    };
  }, [branchSlug, noteType, isValidBranch, isValidType, retryTrigger]);

  const visibleNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter((n) =>
      String(n.title || "").toLowerCase().includes(q)
    );
  }, [notes, searchQuery]);

  const handleCancelUpload = () => {
    if (uploadXhrRef.current) {
      uploadXhrRef.current.abort();
    }
    setIsUploading(false);
    setUploadProgress(null);
    toast.info("Upload cancelled.");
  };

  const handleCancelEditUpload = () => {
    if (editXhrRef.current) {
      editXhrRef.current.abort();
    }
    setIsUpdatingNote(false);
    setEditProgress(null);
    toast.info("Update cancelled.");
  };

  const handleAdminNoteUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error("Unauthorized action.");
      return;
    }
    if (!isValidBranch || !isValidType) {
      toast.error("Invalid branch or type.");
      return;
    }
    if (!uploadFile) {
      toast.warning("Please select a PDF file.");
      return;
    }
    if (!isPdfFile(uploadFile)) {
      toast.warning("Sirf valid PDF file upload karein.");
      return;
    }
    if (thumbnailFile && !thumbnailFile.type.startsWith("image/")) {
      toast.warning("Cover image valid photo (JPG/PNG/WebP) honi chahiye.");
      return;
    }

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      toast.error("Session expired. Please login again from Dashboard.");
      return;
    }

    setIsUploading(true);
    setUploadProgress({
      percent: 0,
      loadedMB: "0.00",
      totalMB: (uploadFile.size / (1024 * 1024)).toFixed(2),
      stage: "uploading",
    });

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
      const { ok, data } = await uploadFormDataWithProgress(
        `${API_BASE}/api/branch-notes/upload/`,
        "POST",
        token,
        formData,
        setUploadProgress,
        uploadXhrRef
      );

      if (ok && (data.id || data.title)) {
        setUploadProgress((prev) =>
          prev ? { ...prev, percent: 100, stage: "processing" } : null
        );
        setNotes((prev) => [
          { ...(data as NoteItem), price: Number(data.price ?? price) },
          ...prev,
        ]);
        setShowUploadModal(false);
        setUploadFile(null);
        setThumbnailFile(null);
        setUploadProgress(null);
        toast.success("Note uploaded successfully.");
      } else {
        toast.error(data.error || data.detail || "Upload failed.");
      }
    } catch (err: any) {
      if (err?.message !== "UPLOAD_ABORTED") {
        toast.error(
          err?.message ||
            "Server se connect nahi ho paya. Thodi der baad dobara try karein."
        );
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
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
    setEditProgress(null);
  };

  const handleAdminNoteUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdmin || !editingNote) return;

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      toast.error("Session expired. Please login again from Dashboard.");
      return;
    }

    const trimmedThumbUrl = editThumbUrl.trim();
    if (trimmedThumbUrl && !isSafeUrl(trimmedThumbUrl)) {
      toast.warning("Invalid cover image URL. Please use a valid https:// URL.");
      return;
    }
    if (editThumbFile && !editThumbFile.type.startsWith("image/")) {
      toast.warning("Cover image valid photo honi chahiye.");
      return;
    }
    if (editPdfFile && !isPdfFile(editPdfFile)) {
      toast.warning("Sirf valid PDF file upload karein.");
      return;
    }

    setIsUpdatingNote(true);
    const totalBytes = (editPdfFile?.size || 0) + (editThumbFile?.size || 0);
    setEditProgress({
      percent: 0,
      loadedMB: "0.00",
      totalMB: (totalBytes / (1024 * 1024)).toFixed(2),
      stage: "uploading",
    });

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
      const { ok, data } = await uploadFormDataWithProgress(
        `${API_BASE}/api/branch-notes/${editingNote.id}`,
        "PUT",
        token,
        formData,
        setEditProgress,
        editXhrRef
      );

      if (ok && data.note) {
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
        setEditProgress(null);
        toast.success("Note updated successfully.");
      } else {
        toast.error(data.error || data.detail || "Update failed.");
      }
    } catch (err: any) {
      if (err?.message !== "UPLOAD_ABORTED") {
        toast.error(
          err?.message ||
            "Server se connect nahi ho paya. Thodi der baad dobara try karein."
        );
      }
    } finally {
      setIsUpdatingNote(false);
      setEditProgress(null);
    }
  };

  const confirmDeleteNote = async () => {
    if (!isAdmin || !deleteTarget) return;

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      toast.error("Session expired. Please login again from Dashboard.");
      return;
    }

    setIsDeleting(true);
    try {
      const response = await fetch(
        `${API_BASE}/api/branch-notes/${deleteTarget.id}?admin_email=${encodeURIComponent(
          userEmail || ""
        )}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json().catch(() => ({}));

      if (response.ok && !data.error) {
        setNotes((prev) => prev.filter((note) => note.id !== deleteTarget.id));
        setDeleteTarget(null);
        toast.success("Note deleted permanently.");
      } else {
        toast.error(data.error || data.detail || "Delete failed.");
      }
    } catch {
      toast.error("Failed to delete note.");
    } finally {
      setIsDeleting(false);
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
      window.location.assign(targetUrl);
      toast.success("Download started.");
      return;
    }

    const win = window.open(targetUrl, "_blank", "noopener,noreferrer");
    if (!win && isSafeUrl(targetUrl)) {
      setResumeBanner({ title: note.title, url: targetUrl });
    }
  };

  const handleNoteAction = (note: NoteItem, action: "open" | "download") => {
    const loggedIn = Boolean(userEmail || authToken || isStudentLoggedIn());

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

    recordAndExecutePdf(note, action);
  };

  // Auto-Resume after Student Login
  useEffect(() => {
    if (resumedRef.current || isLoading || !profileLoaded || notes.length === 0) {
      return;
    }
    const loggedIn = Boolean(userEmail || authToken || isStudentLoggedIn());
    if (!loggedIn) return;

    const pending = popPendingAction();
    if (!pending) return;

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
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm max-w-md w-full">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center mx-auto mb-3.5">
            <WarningCircle size={24} weight="duotone" />
          </div>
          <h1 className="text-lg font-bold text-slate-950 mb-1.5">
            Invalid Notes Category
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mb-5 leading-relaxed">
            Ye notes page exist nahi karta. Dashboard par wapas jaakar apni
            branch chunein.
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 bg-slate-900 text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
          >
            <ArrowLeft size={14} weight="bold" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-3.5 sm:p-5 md:p-8 pb-20 text-slate-900">
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between bg-white px-4 py-3.5 md:px-5 md:py-4 rounded-2xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] mb-5 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Go back"
              onClick={() => router.back()}
              className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center text-slate-700 shrink-0 hover:bg-slate-200/80 hover:text-slate-950 transition cursor-pointer"
            >
              <ArrowLeft size={17} weight="bold" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-slate-950 leading-none truncate">
                  {branchName} Notes
                </h1>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold shrink-0 border ${
                    isPremium
                      ? "bg-amber-50 text-amber-800 border-amber-200/80"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                  }`}
                >
                  {isPremium && <Crown size={11} weight="fill" className="text-amber-500" />}
                  {isPremium ? "Premium HD" : "Free"}
                </span>
                {!isLoading && (
                  <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md tabular-nums">
                    {visibleNotes.length} {visibleNotes.length === 1 ? "PDF" : "PDFs"}
                  </span>
                )}
              </div>
              <p className="text-slate-500 text-xs mt-1 hidden sm:block">
                {isPremium
                  ? "Complete chapter-wise HD handwritten notes built for semester exams (₹19/PDF)"
                  : "Quick revision & short summary notes for fast exam prep"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {notes.length > 0 && (
              <div className="relative flex-1 sm:w-52">
                <MagnifyingGlass
                  size={14}
                  weight="bold"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search subject..."
                  className="w-full bg-slate-50/80 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-medium outline-none focus:border-blue-600 focus:bg-white transition"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => router.push("/")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 transition cursor-pointer shrink-0"
            >
              <House size={15} weight="duotone" className="text-blue-600" />
              <span className="hidden md:inline">Dashboard</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="bg-blue-600 text-white px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-blue-700 transition cursor-pointer"
              >
                <Plus size={14} weight="bold" />
                Upload
              </button>
            )}
          </div>
        </header>

        {/* Free Section → Premium Upgrade Banner */}
        {!isPremium && (
          <div className="mb-5 bg-slate-900 text-white rounded-2xl p-4 md:p-5 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <Crown size={20} weight="duotone" />
              </div>
              <div>
                <h2 className="font-bold text-sm md:text-base tracking-tight">
                  Looking for complete unit-wise HD handwritten notes?
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  This section has short revision summaries. Full chapter-wise HD
                  PDFs (₹19/PDF) are available in the Premium section.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.push(`/notes/${branchSlug}/premium`)}
              className="inline-flex items-center gap-1.5 bg-white text-slate-950 font-semibold text-xs px-4 py-2.5 rounded-xl hover:bg-slate-100 transition shrink-0 cursor-pointer"
            >
              View Premium Notes
              <ArrowRight size={13} weight="bold" />
            </button>
          </div>
        )}

        {/* Loading OR Network Issue State (Shimmer Skeleton Cards) */}
        {isLoading ? (
          <div className="space-y-4">
            {isSlowNetwork && (
              <div className="bg-amber-50 border border-amber-200/80 text-amber-900 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
                <WifiHigh size={16} weight="duotone" className="text-amber-600 shrink-0" />
                <span>
                  Slow network ya server wake-up ho raha hai — notes load ho rahe hain...
                </span>
              </div>
            )}
            <NotesSkeletonGrid />
          </div>
        ) : networkError ? (
          <div className="space-y-4">
            <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0">
                  <WifiSlash size={20} weight="duotone" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Network Issue</p>
                  <p className="text-xs text-slate-500 font-medium">{networkError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRetryTrigger((prev) => prev + 1)}
                className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-xl transition cursor-pointer shrink-0"
              >
                <ArrowsClockwise size={14} weight="bold" />
                Retry Now
              </button>
            </div>
            <NotesSkeletonGrid />
          </div>
        ) : (
          <>
            {/* Notes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {visibleNotes.map((note) => {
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
                const safeThumbUrl = isSafeImageSrc(note.thumbnail_path)
                  ? (note.thumbnail_path as string)
                  : null;
                const showThumbnail =
                  Boolean(safeThumbUrl) && !brokenThumbs[note.id];

                return (
                  <article
                    key={note.id}
                    className="group bg-white rounded-2xl p-3.5 border border-slate-200/85 hover:border-blue-300 hover:shadow-md flex flex-col h-full transition-all"
                  >
                    {/* Cover Thumbnail / Free PDF Preview / Structured Cover Card */}
                    <div
                      onClick={() => handleNoteAction(note, "open")}
                      className="w-full h-44 bg-slate-50 rounded-xl mb-3.5 overflow-hidden relative border border-slate-200/70 cursor-pointer"
                    >
                      {isAdmin && (
                        <button
                          type="button"
                          title="Edit Note & Thumbnail"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditNoteModal(note);
                          }}
                          className="absolute top-2 left-2 z-30 w-7 h-7 bg-white/95 hover:bg-slate-900 hover:text-white text-slate-700 border border-slate-200/80 rounded-lg flex items-center justify-center shadow-sm transition cursor-pointer"
                        >
                          <PencilSimple size={13} weight="bold" />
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
                            <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-[1px] flex items-center justify-center">
                              <span className="inline-flex items-center gap-1.5 bg-white/95 text-slate-900 text-[11px] font-bold px-3 py-1 rounded-lg shadow-sm">
                                <LockSimple size={13} weight="duotone" className="text-amber-600" />
                                Locked
                              </span>
                            </div>
                          )}
                          <div
                            className={`absolute top-2 right-2 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm z-20 tabular-nums ${
                              isPremium && !unlocked
                                ? "bg-slate-900/90"
                                : "bg-blue-600"
                            }`}
                          >
                            {isPremium && !unlocked ? `₹${notePrice}` : "PDF"}
                          </div>
                        </>
                      ) : !isPremium && !isMobileView && freePreviewUrl ? (
                        <>
                          <div className="absolute inset-0 z-10 bg-transparent group-hover:bg-slate-900/5 transition-colors" />
                          <iframe
                            src={`${freePreviewUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                            loading="lazy"
                            className="w-full h-[600px] pointer-events-none -mt-12 bg-white"
                            title={note.title}
                          />
                          <div className="absolute top-2 right-2 bg-slate-900/85 text-white text-[10px] font-bold px-2 py-0.5 rounded-md z-20">
                            PDF
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full bg-gradient-to-b from-slate-50 to-slate-100/80 flex flex-col items-center justify-center p-4 text-center">
                          <div
                            className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-2.5 ${
                              unlocked
                                ? "bg-blue-50 border-blue-100 text-blue-600"
                                : "bg-amber-50 border-amber-200/80 text-amber-600"
                            }`}
                          >
                            {unlocked ? (
                              <FilePdf size={22} weight="duotone" />
                            ) : (
                              <LockSimple size={22} weight="duotone" />
                            )}
                          </div>
                          <span className="text-xs font-bold text-slate-900">
                            {isPremium
                              ? "HD Full Detailed Notes"
                              : "Handwritten Study Notes"}
                          </span>
                          {note.pages && note.pages > 0 ? (
                            <span className="text-[11px] font-semibold text-slate-500 mt-1 tabular-nums">
                              {note.pages} Pages PDF
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-blue-600 mt-1">
                              {unlocked
                                ? "Click to open PDF"
                                : `Unlock for ₹${notePrice}`}
                            </span>
                          )}
                          <div
                            className={`absolute top-2 right-2 text-white text-[10px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
                              unlocked ? "bg-slate-900/85" : "bg-amber-600"
                            }`}
                          >
                            {unlocked ? "PDF" : `₹${notePrice}`}
                          </div>
                        </div>
                      )}
                    </div>

                    <h3
                      title={note.title}
                      className="text-sm font-bold text-slate-900 mb-1 line-clamp-2 leading-snug"
                    >
                      {note.title}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500 mb-3.5 tabular-nums">
                      {note.file_size || "PDF"}
                      {note.pages && note.pages > 0
                        ? ` · ${note.pages} Pages`
                        : ""}
                    </p>

                    <div className="mt-auto space-y-2">
                      {isPremium && !unlocked ? (
                        <button
                          type="button"
                          onClick={() => handleNoteAction(note, "open")}
                          className="w-full h-9 flex justify-between items-center bg-slate-900 hover:bg-slate-800 text-white px-3.5 rounded-xl text-xs font-semibold transition cursor-pointer active:scale-[0.99]"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <LockSimple size={14} weight="bold" className="text-amber-400" />
                            Unlock Full PDF
                          </span>
                          <span className="bg-amber-500/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums">
                            ₹{notePrice}
                          </span>
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-1.5 w-full">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNoteAction(note, "open");
                            }}
                            className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition active:scale-[0.98] cursor-pointer"
                          >
                            <Eye size={14} weight="bold" className="text-blue-600 shrink-0" />
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNoteAction(note, "download");
                            }}
                            className={`h-9 px-2.5 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition active:scale-[0.98] cursor-pointer ${
                              isPremium
                                ? "bg-emerald-600 hover:bg-emerald-700"
                                : "bg-blue-600 hover:bg-blue-700"
                            }`}
                          >
                            <DownloadSimple size={14} weight="bold" className="shrink-0" />
                            Save
                          </button>
                        </div>
                      )}

                      {isAdmin && (
                        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => openEditNoteModal(note)}
                            className="text-slate-700 hover:bg-slate-100 text-[11px] font-semibold py-1.5 border border-slate-200 rounded-lg transition cursor-pointer inline-flex items-center justify-center gap-1"
                          >
                            <PencilSimple size={12} weight="bold" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(note)}
                            className="text-red-600 hover:text-white hover:bg-red-600 text-[11px] font-semibold py-1.5 border border-red-200 rounded-lg transition cursor-pointer inline-flex items-center justify-center gap-1"
                          >
                            <Trash size={12} weight="bold" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Empty State */}
            {visibleNotes.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
                <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <Files size={24} weight="duotone" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  {searchQuery.trim()
                    ? `No notes matched "${searchQuery.trim()}"`
                    : "No PDFs uploaded yet"}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {searchQuery.trim()
                    ? "Try clearing the search query to see all notes."
                    : isAdmin
                    ? "Use the Upload button above to add material."
                    : "Study material for this branch will be added soon."}
                </p>
              </div>
            )}
          </>
        )}

        {/* LOGIN REQUIRED MODAL */}
        {loginPromptTitle && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setLoginPromptTitle(null)}
          >
            <div
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full text-center relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setLoginPromptTitle(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
              >
                <X size={16} weight="bold" />
              </button>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <LockSimple size={24} weight="duotone" />
              </div>
              <h2 className="text-base font-bold text-slate-950 mb-1">
                Sign in required
              </h2>
              <p className="text-xs text-slate-500 font-medium mb-5 leading-relaxed">
                <span className="font-semibold text-slate-800">
                  {loginPromptTitle}
                </span>{" "}
                access karne ke liye pehle login karein. Login hote hi ye
                automatically continue ho jayega.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setLoginPromptTitle(null)}
                  className="py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200/80 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/?login=1")}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                >
                  Sign in
                  <ArrowRight size={13} weight="bold" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* POPUP-BLOCKED FALLBACK BANNER */}
        {resumeBanner && (
          <div className="fixed bottom-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl border border-slate-800 shadow-xl flex items-center gap-3 text-xs font-semibold max-w-sm">
            <CheckCircle
              size={18}
              weight="duotone"
              className="text-emerald-400 shrink-0"
            />
            <span className="truncate">Ready: {resumeBanner.title}</span>
            <a
              href={resumeBanner.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setResumeBanner(null)}
              className="bg-white text-slate-900 px-2.5 py-1.5 rounded-lg font-bold shrink-0 inline-flex items-center gap-1"
            >
              Open
              <ArrowUpRight size={12} weight="bold" />
            </a>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setResumeBanner(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X size={14} weight="bold" />
            </button>
          </div>
        )}

        {/* ADMIN UPLOAD MODAL WITH REAL % PROGRESS */}
        {showUploadModal && isAdmin && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => !isUploading && setShowUploadModal(false)}
          >
            <div
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={isUploading}
                aria-label="Close modal"
                onClick={() => setShowUploadModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
              >
                <X size={16} weight="bold" />
              </button>
              <h2 className="text-lg font-bold text-slate-950 mb-0.5">
                Upload {isPremium ? "HD Detailed (Premium)" : "Free"} PDF
              </h2>
              <p className="text-xs text-blue-600 font-semibold mb-4">
                Branch: {branchName}
              </p>

              <form onSubmit={handleAdminNoteUpload} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PDF Title
                  </label>
                  <input
                    name="title"
                    required
                    disabled={isUploading}
                    type="text"
                    placeholder="e.g. Unit 1–2 Complete Handwritten Notes"
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:border-blue-600 font-medium disabled:bg-slate-50"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Total Pages
                    </label>
                    <input
                      name="pages"
                      type="number"
                      min="0"
                      disabled={isUploading}
                      defaultValue={isPremium ? "300" : "25"}
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:border-blue-600 font-medium disabled:bg-slate-50"
                    />
                  </div>

                  {isPremium && (
                    <div className="flex-1">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Price (₹)
                      </label>
                      <input
                        name="price"
                        required
                        type="number"
                        min="1"
                        disabled={isUploading}
                        defaultValue="19"
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:border-blue-600 font-medium disabled:bg-slate-50"
                      />
                    </div>
                  )}
                </div>

                {/* Cover Image (Optional) + PDF (Required) */}
                <div className="flex gap-3 pt-1">
                  <div className="flex-1 border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploading}
                      onChange={(e) =>
                        setThumbnailFile(e.target.files?.[0] || null)
                      }
                      className="hidden"
                      id="noteThumbUpload"
                    />
                    <label
                      htmlFor="noteThumbUpload"
                      className="cursor-pointer flex flex-col items-center gap-1"
                    >
                      <ImageIcon size={22} weight="duotone" className="text-blue-600" />
                      <span className="text-[11px] font-semibold text-slate-700 line-clamp-1">
                        {thumbnailFile ? thumbnailFile.name : "Cover Image"}
                      </span>
                      <span className="text-[10px] text-slate-400">(Optional)</span>
                    </label>
                  </div>

                  <div className="flex-1 border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      required
                      disabled={isUploading}
                      onChange={(e) =>
                        setUploadFile(e.target.files?.[0] || null)
                      }
                      className="hidden"
                      id="pdfUpload"
                    />
                    <label
                      htmlFor="pdfUpload"
                      className="cursor-pointer flex flex-col items-center gap-1"
                    >
                      <UploadSimple size={22} weight="duotone" className="text-blue-600" />
                      <span className="text-[11px] font-semibold text-slate-700 line-clamp-1">
                        {uploadFile ? uploadFile.name : "Select PDF"}
                      </span>
                      <span className="text-[10px] text-slate-400">(Required)</span>
                    </label>
                  </div>
                </div>

                {/* Live Upload Progress Bar */}
                {isUploading && uploadProgress && (
                  <div className="bg-blue-50/70 border border-blue-200/70 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-800 inline-flex items-center gap-1.5">
                        {uploadProgress.stage === "processing" ? (
                          <>
                            <GearSix size={14} weight="duotone" className="animate-spin text-blue-600" />
                            Saving PDF to server...
                          </>
                        ) : (
                          <>
                            <UploadSimple size={14} weight="bold" className="text-blue-600" />
                            Uploading {uploadProgress.loadedMB} / {uploadProgress.totalMB} MB
                          </>
                        )}
                      </span>
                      <span className="text-blue-700 bg-white border border-blue-100 px-2 py-0.5 rounded-md tabular-nums">
                        {uploadProgress.percent}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-blue-200/60 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-200"
                        style={{ width: `${uploadProgress.percent}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  {isUploading && (
                    <button
                      type="button"
                      onClick={handleCancelUpload}
                      className="px-4 bg-red-50 text-red-600 border border-red-200 font-semibold py-2.5 rounded-xl text-xs hover:bg-red-100 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer disabled:opacity-70"
                  >
                    {isUploading
                      ? uploadProgress?.stage === "processing"
                        ? "Finalizing (99%)..."
                        : `Uploading ${uploadProgress?.percent ?? 0}%...`
                      : "Upload Note"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ADMIN EDIT NOTE MODAL WITH REAL % PROGRESS */}
        {editingNote && isAdmin && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => {
              if (!isUpdatingNote) setEditingNote(null);
            }}
          >
            <div
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={isUpdatingNote}
                aria-label="Close modal"
                onClick={() => setEditingNote(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
              >
                <X size={16} weight="bold" />
              </button>
              <h2 className="text-lg font-bold text-slate-950 mb-0.5 flex items-center gap-2">
                <PencilSimple size={18} weight="duotone" className="text-blue-600" />
                Edit Note
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Thumbnail, title, pages ya PDF update karein.
              </p>

              <form onSubmit={handleAdminNoteUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PDF Title
                  </label>
                  <input
                    required
                    disabled={isUpdatingNote}
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:border-blue-600 font-medium text-slate-900 disabled:bg-slate-50"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Total Pages
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={isUpdatingNote}
                      value={editPages}
                      onChange={(e) => setEditPages(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:border-blue-600 font-semibold text-slate-800 disabled:bg-slate-50"
                    />
                  </div>

                  {isPremium && (
                    <div className="flex-1">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Price (₹)
                      </label>
                      <input
                        required
                        type="number"
                        min="1"
                        disabled={isUpdatingNote}
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:border-blue-600 font-semibold text-slate-800 disabled:bg-slate-50"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Direct Cover Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    disabled={isUpdatingNote}
                    value={editThumbUrl}
                    onChange={(e) => setEditThumbUrl(e.target.value)}
                    placeholder="https://... (ya neeche nayi photo chunein)"
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-600 font-medium text-slate-800 disabled:bg-slate-50"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1 border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUpdatingNote}
                      onChange={(e) =>
                        setEditThumbFile(e.target.files?.[0] || null)
                      }
                      className="hidden"
                      id="editNoteThumbUpload"
                    />
                    <label
                      htmlFor="editNoteThumbUpload"
                      className="cursor-pointer flex flex-col items-center gap-1.5"
                    >
                      <ImageIcon size={22} weight="duotone" className="text-blue-600" />
                      <span className="text-[11px] font-semibold text-slate-700 line-clamp-1">
                        {editThumbFile ? editThumbFile.name : "New Cover Photo"}
                      </span>
                    </label>
                  </div>

                  <div className="flex-1 border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      disabled={isUpdatingNote}
                      onChange={(e) =>
                        setEditPdfFile(e.target.files?.[0] || null)
                      }
                      className="hidden"
                      id="editNotePdfUpload"
                    />
                    <label
                      htmlFor="editNotePdfUpload"
                      className="cursor-pointer flex flex-col items-center gap-1.5"
                    >
                      <UploadSimple size={22} weight="duotone" className="text-blue-600" />
                      <span className="text-[11px] font-semibold text-slate-700 line-clamp-1">
                        {editPdfFile ? editPdfFile.name : "Replace PDF (Opt.)"}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Live Update Progress Bar */}
                {isUpdatingNote && editProgress && (
                  <div className="bg-blue-50/70 border border-blue-200/70 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-800 inline-flex items-center gap-1.5">
                        {editProgress.stage === "processing" ? (
                          <>
                            <GearSix size={14} weight="duotone" className="animate-spin text-blue-600" />
                            Saving changes...
                          </>
                        ) : (
                          <>
                            <UploadSimple size={14} weight="bold" className="text-blue-600" />
                            Uploading {editProgress.percent}%
                          </>
                        )}
                      </span>
                      <span className="text-blue-700 bg-white border border-blue-100 px-2 py-0.5 rounded-md tabular-nums">
                        {editProgress.percent}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-blue-200/60 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-200"
                        style={{ width: `${editProgress.percent}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (isUpdatingNote) {
                        handleCancelEditUpload();
                      } else {
                        setEditingNote(null);
                      }
                    }}
                    className="flex-1 bg-slate-100 text-slate-700 font-semibold py-2.5 rounded-xl text-sm hover:bg-slate-200/80 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingNote}
                    className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer disabled:opacity-70"
                  >
                    {isUpdatingNote
                      ? editProgress?.stage === "processing"
                        ? "Saving (99%)..."
                        : `Updating ${editProgress?.percent ?? 0}%...`
                      : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* IN-APP DELETE CONFIRMATION MODAL */}
        {isAdmin && deleteTarget && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => !isDeleting && setDeleteTarget(null)}
          >
            <div
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center">
                <Trash size={20} weight="duotone" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-950">
                  Delete this note PDF?
                </h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  <span className="font-semibold text-slate-800">
                    {deleteTarget.title}
                  </span>{" "}
                  permanently delete ho jayega aur students ko nahi dikhega.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  className="bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={confirmDeleteNote}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-60"
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
