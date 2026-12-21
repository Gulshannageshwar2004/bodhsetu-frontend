"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowsClockwise,
  BookOpen,
  BookmarkSimple,
  Books,
  Camera,
  Check,
  CheckCircle,
  ClockCounterClockwise,
  Crown,
  DownloadSimple,
  EnvelopeSimple,
  Eye,
  FileText,
  GraduationCap,
  Heart,
  House,
  PencilSimple,
  Phone,
  ShieldCheck,
  Star,
  Trash,
  User,
  WarningCircle,
} from "@phosphor-icons/react";
import PremiumMembershipCard from "../../components/PremiumMembershipCard";
import { ReviewModal } from "../../components/ReviewFeedbackSystem";
import { toggleSavedItem } from "../../utils/pendingAction";

const API_BASE = "https://api.bodhsetu.in";
const CREATOR_STUDIO_PATH = "/topics/creator-studio";
const MAX_BIO_CHARS = 240;
const SAFE_HANDLE_RE = /^[a-z0-9_]{3,28}$/;
const PROFILE_TIMEOUT_MS = 14000;
const CREATOR_TIMEOUT_MS = 10000;

type ProfileTab = "details" | "plan" | "activity" | "saved" | "reviews";
type ActivityFilter = "all" | "download" | "read" | "visit";
type IconComponent = typeof User;

interface SavedItem {
  id: number;
  list_type: "wishlist" | "saved";
  item_kind: "book" | "note" | "pyq";
  item_id: number;
  title: string;
  category: string;
  thumbnail_url: string;
  target_url: string;
  date: string;
}

interface ActivityItem {
  id: number;
  action_type: "visit" | "read" | "download";
  item_kind: string;
  item_id: number;
  title: string;
  url: string;
  time: string;
}

interface DownloadItem {
  title: string;
  type?: string;
  size?: string;
  time?: string;
}

interface CreatorSummaryData {
  is_creator: boolean;
  is_admin: boolean;
  creator: {
    handle: string;
    display_name: string;
    is_verified: boolean;
    status: string;
  } | null;
  stats: {
    total_guides: number;
    published_guides: number;
    pending_review: number;
    total_reads: number;
    views_last_28_days: number;
    profile_visits: number;
    total_helpful: number;
    pending_balance_inr: number;
  } | null;
}

interface FullProfileData {
  profile: {
    login_email: string;
    display_email: string;
    name: string;
    profile_image: string | null;
    mobile: string;
    college: string;
    branch: string;
    bio: string;
  };
  summary: {
    is_premium: boolean;
    plan_name: string;
    stats: {
      total_downloads: number;
      books_used: number;
      free_notes_used: number;
      premium_notes_used: number;
      unlocked_notes_count: number;
      reviews_count: number;
      points: number;
    };
  };
  my_review: {
    rating: number;
    books_rating: number;
    notes_rating: number;
    website_rating: number;
    tags: string[];
    feedback: string;
    updated_at: string;
  } | null;
  wishlist: SavedItem[];
  saved: SavedItem[];
  downloads: DownloadItem[];
  activity_counts: {
    visits: number;
    reads: number;
    downloads: number;
  };
  activities: ActivityItem[];
}

function isSafeUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  );
}

function isSafeImageSrc(src?: string | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  return (
    isSafeUrl(trimmed) ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("blob:")
  );
}

function readStoredAuth(): { email: string | null; token: string | null } {
  try {
    return {
      email: localStorage.getItem("bodhsetu_user_email"),
      token: localStorage.getItem("bodhsetu_auth_token"),
    };
  } catch {
    return { email: null, token: null };
  }
}

function buildAuthHeaders(
  token: string | null,
  extra?: Record<string, string>
): HeadersInit {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export default function FullProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const fieldRefs = useRef<
    Record<string, HTMLInputElement | HTMLTextAreaElement | null>
  >({});
  const activeFetchRef = useRef<AbortController | null>(null);
  const previewBlobRef = useRef<string | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [loginEmail, setLoginEmail] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [data, setData] = useState<FullProfileData | null>(null);
  const [creatorSummary, setCreatorSummary] =
    useState<CreatorSummaryData | null>(null);
  const [creatorLoading, setCreatorLoading] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSlowLoad, setIsSlowLoad] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ProfileTab>("details");
  const [savedSubTab, setSavedSubTab] = useState<"wishlist" | "saved">(
    "wishlist"
  );
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");

  // Edit form states
  const [name, setName] = useState("");
  const [displayEmail, setDisplayEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [college, setCollege] = useState("");
  const [branch, setBranch] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<number, boolean>>({});
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Cleanup timers, in-flight requests, and blob preview URLs on unmount
  useEffect(() => {
    return () => {
      activeFetchRef.current?.abort();
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      if (syncedTimerRef.current) clearTimeout(syncedTimerRef.current);
      if (previewBlobRef.current) URL.revokeObjectURL(previewBlobRef.current);
    };
  }, []);

  // Gentle "waking up server" cue if initial load takes > 3.5s
  useEffect(() => {
    if (!isLoading) return;
    const t = setTimeout(() => setIsSlowLoad(true), 3500);
    return () => clearTimeout(t);
  }, [isLoading]);

  // Keep active tab centered & visible on mobile horizontal scroll
  useEffect(() => {
    const activeEl = tabRefs.current[activeTab];
    if (activeEl) {
      activeEl.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [activeTab]);

  // Independent non-blocking fetch for Creator Studio summary
  const loadCreatorSummary = useCallback(
    async (token: string | null, signal?: AbortSignal) => {
      if (!token) return;
      setCreatorLoading(true);
      try {
        const res = await fetchWithTimeout(
          `${API_BASE}/api/creator/me/summary`,
          {
            headers: buildAuthHeaders(token),
            cache: "no-store",
          },
          CREATOR_TIMEOUT_MS,
          signal
        );
        if (res.ok) {
          const summaryJson = (await res
            .json()
            .catch(() => null)) as CreatorSummaryData | null;
          if (summaryJson) setCreatorSummary(summaryJson);
        }
      } catch {
        // Silent: Creator bar gracefully keeps fallback CTA if timeout/error
      } finally {
        if (!signal?.aborted) setCreatorLoading(false);
      }
    },
    []
  );

  // Main profile loader (decoupled from creator summary so UI never hangs)
  const loadFullProfile = useCallback(
    async (
      email: string,
      token: string | null,
      opts?: { manual?: boolean; preserveForm?: boolean }
    ) => {
      activeFetchRef.current?.abort();
      const controller = new AbortController();
      activeFetchRef.current = controller;

      if (opts?.manual) setIsRefreshing(true);

      // Fire Creator Summary independently in parallel (never blocks profile render)
      loadCreatorSummary(token, controller.signal);

      try {
        const res = await fetchWithTimeout(
          `${API_BASE}/api/profile/full?email=${encodeURIComponent(email)}`,
          {
            headers: buildAuthHeaders(token),
            cache: "no-store",
          },
          PROFILE_TIMEOUT_MS,
          controller.signal
        );

        if (controller.signal.aborted) return;

        setLoginEmail(email);
        setAuthToken(token);

        if (!res.ok) {
          setLoadError(
            "Profile details load nahi ho paayi. Neeche Retry par click karein."
          );
        } else {
          const json: FullProfileData = await res.json();
          if (controller.signal.aborted) return;
          setData(json);
          if (!opts?.preserveForm) {
            setName(json.profile?.name || "");
            setDisplayEmail(json.profile?.display_email || email);
            setMobile(json.profile?.mobile || "");
            setCollege(json.profile?.college || "");
            setBranch(json.profile?.branch || "");
            setBio(json.profile?.bio || "");
          }
          setAvatar(json.profile?.profile_image || null);
          setAvatarBroken(false);
          setLoadError(null);

          if (opts?.manual) {
            setJustSynced(true);
            if (syncedTimerRef.current) clearTimeout(syncedTimerRef.current);
            syncedTimerRef.current = setTimeout(
              () => setJustSynced(false),
              1700
            );
          }
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        const isTimeout = err instanceof DOMException && err.name === "AbortError";
        setLoginEmail(email);
        setAuthToken(token);
        setLoadError(
          isTimeout
            ? "Server respond karne mein time le raha hai. Ek baar Retry try karein."
            : "Network issue — profile load nahi ho paayi."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsSlowLoad(false);
          setIsRefreshing(false);
        }
      }
    },
    [loadCreatorSummary]
  );

  useEffect(() => {
    const { email: savedEmail, token: savedToken } = readStoredAuth();
    if (!savedEmail) {
      router.replace("/?login=1");
      return;
    }
    loadFullProfile(savedEmail, savedToken);
  }, [router, loadFullProfile]);

  // Detect unsaved form changes
  const isFormDirty = useMemo(() => {
    if (!data?.profile) return false;
    return (
      name.trim() !== (data.profile.name || "").trim() ||
      displayEmail.trim() !==
        (data.profile.display_email || loginEmail || "").trim() ||
      mobile.trim() !== (data.profile.mobile || "").trim() ||
      college.trim() !== (data.profile.college || "").trim() ||
      branch.trim() !== (data.profile.branch || "").trim() ||
      bio.trim() !== (data.profile.bio || "").trim()
    );
  }, [data, name, displayEmail, mobile, college, branch, bio, loginEmail]);

  // Missing optional academic fields for interactive quick-focus chips
  const missingFields = useMemo(() => {
    const items: { key: string; label: string }[] = [];
    if (!mobile.trim()) items.push({ key: "mobile", label: "Add Mobile" });
    if (!branch.trim()) items.push({ key: "branch", label: "Add Branch" });
    if (!college.trim()) items.push({ key: "college", label: "Add College" });
    if (!bio.trim()) items.push({ key: "bio", label: "Add Study Goal" });
    return items;
  }, [mobile, branch, college, bio]);

  const handleDiscardChanges = () => {
    if (!data?.profile) return;
    setName(data.profile.name || "");
    setDisplayEmail(data.profile.display_email || loginEmail || "");
    setMobile(data.profile.mobile || "");
    setCollege(data.profile.college || "");
    setBranch(data.profile.branch || "");
    setBio(data.profile.bio || "");
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !loginEmail) return;

    if (!file.type.startsWith("image/")) {
      toast.warning("Sirf image file (JPG, PNG, WebP) select karein.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.warning("Profile photo 5 MB se chhoti honi chahiye.");
      e.target.value = "";
      return;
    }

    // Optimistic instant local preview
    const previousAvatar = avatar;
    if (previewBlobRef.current) URL.revokeObjectURL(previewBlobRef.current);
    const localPreviewUrl = URL.createObjectURL(file);
    previewBlobRef.current = localPreviewUrl;
    setAvatar(localPreviewUrl);
    setAvatarBroken(false);
    setIsUploadingPhoto(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("email", loginEmail);

    try {
      const res = await fetchWithTimeout(
        `${API_BASE}/api/upload-profile/`,
        {
          method: "POST",
          headers: buildAuthHeaders(authToken),
          body: formData,
        },
        20000
      );
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.image_url && isSafeImageSrc(json.image_url)) {
        setAvatar(json.image_url);
        setAvatarBroken(false);
        setData((prev) =>
          prev
            ? {
                ...prev,
                profile: { ...prev.profile, profile_image: json.image_url },
              }
            : prev
        );
        toast.success("Profile photo updated.");
      } else {
        setAvatar(previousAvatar);
        toast.error(json.error || json.detail || "Photo upload failed.");
      }
    } catch {
      setAvatar(previousAvatar);
      toast.error("Photo upload failed. Please try again.");
    } finally {
      if (previewBlobRef.current === localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
        previewBlobRef.current = null;
      }
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail) return;

    const cleanName = name.trim();
    const cleanEmail = displayEmail.trim();
    const cleanMobile = mobile.trim();
    const cleanCollege = college.trim();
    const cleanBranch = branch.trim();
    const cleanBio = bio.trim().slice(0, MAX_BIO_CHARS);

    if (!cleanName) {
      toast.warning("Please enter your full name.");
      fieldRefs.current.name?.focus();
      return;
    }
    if (cleanMobile && !/^[0-9+\-\s()]{7,20}$/.test(cleanMobile)) {
      toast.warning("Please enter a valid mobile number.");
      fieldRefs.current.mobile?.focus();
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetchWithTimeout(
        `${API_BASE}/api/profile/update`,
        {
          method: "PUT",
          headers: buildAuthHeaders(authToken, {
            "Content-Type": "application/json",
          }),
          body: JSON.stringify({
            email: loginEmail,
            name: cleanName,
            display_email: cleanEmail,
            mobile: cleanMobile,
            college: cleanCollege,
            branch: cleanBranch,
            bio: cleanBio,
          }),
        },
        PROFILE_TIMEOUT_MS
      );
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        try {
          localStorage.setItem("bodhsetu_user_name", cleanName);
        } catch {
          // Ignore storage error
        }
        // Instant local state update (no jarring full reload)
        setData((prev) =>
          prev
            ? {
                ...prev,
                profile: {
                  ...prev.profile,
                  name: cleanName,
                  display_email: cleanEmail,
                  mobile: cleanMobile,
                  college: cleanCollege,
                  branch: cleanBranch,
                  bio: cleanBio,
                },
              }
            : prev
        );
        setJustSaved(true);
        if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
        savedTimerRef.current = setTimeout(() => setJustSaved(false), 2000);
        toast.success("Profile details saved.");
      } else {
        toast.error(json.detail || json.error || "Could not update profile.");
      }
    } catch {
      toast.error("Network error while saving profile.");
    } finally {
      setIsSaving(false);
    }
  };

  // Optimistic remove for Wishlist & Saved items (instant UI response)
  const handleRemoveSaved = async (item: SavedItem) => {
    if (removingId === item.id || !data) return;
    setRemovingId(item.id);

    const prevWishlist = data.wishlist;
    const prevSaved = data.saved;

    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        wishlist:
          item.list_type === "wishlist"
            ? prev.wishlist.filter((i) => i.id !== item.id)
            : prev.wishlist,
        saved:
          item.list_type === "saved"
            ? prev.saved.filter((i) => i.id !== item.id)
            : prev.saved,
      };
    });

    try {
      await toggleSavedItem({
        list_type: item.list_type,
        item_kind: item.item_kind,
        item_id: item.item_id,
        title: item.title,
        category: item.category,
        thumbnail_url: item.thumbnail_url,
        target_url: item.target_url,
      });
      toast.success(
        item.list_type === "wishlist"
          ? "Removed from Wishlist."
          : "Removed from Saved."
      );
    } catch {
      // Rollback cleanly on failure
      setData((prev) =>
        prev ? { ...prev, wishlist: prevWishlist, saved: prevSaved } : prev
      );
      toast.error("Could not update saved list.");
    } finally {
      setRemovingId(null);
    }
  };

  const handleOpenResource = (url: string) => {
    if (!isSafeUrl(url)) return;
    const trimmed = url.trim();
    if (trimmed.startsWith("/")) {
      router.push(trimmed);
    } else {
      window.open(trimmed, "_blank", "noopener,noreferrer");
    }
  };

  const focusField = (key: string) => {
    const el = fieldRefs.current[key];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.focus();
    }
  };

  const wishlistItems = data?.wishlist || [];
  const savedItems = data?.saved || [];
  const activeSavedList =
    savedSubTab === "wishlist" ? wishlistItems : savedItems;

  const allActivities = useMemo(() => data?.activities || [], [data]);
  const activityCountsByType = useMemo(() => {
    let download = 0;
    let read = 0;
    let visit = 0;
    for (const a of allActivities) {
      if (a.action_type === "download") download += 1;
      else if (a.action_type === "read") read += 1;
      else if (a.action_type === "visit") visit += 1;
    }
    return { all: allActivities.length, download, read, visit };
  }, [allActivities]);

  const filteredActivities = useMemo(
    () =>
      allActivities.filter((a) =>
        activityFilter === "all" ? true : a.action_type === activityFilter
      ),
    [allActivities, activityFilter]
  );

  // Silky Structured Shimmer Skeleton (Never Looks Frozen)
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] px-3.5 py-3.5 sm:p-6 md:p-8 text-[#141413]">
        <div className="fixed top-0 inset-x-0 z-50 h-[3px] overflow-hidden bg-teal-600/15">
        <div className="bs-topbar-slide h-full w-1/3 rounded-full bg-[#00796B]" />
      </div>
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex items-center justify-between py-0.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bs-shimmer-light" />
              <div className="space-y-1.5">
                <div className="h-4 w-24 rounded bs-shimmer-light" />
                <div className="h-2.5 w-40 rounded bs-shimmer-light" />
              </div>
            </div>
            <div className="h-9 w-24 rounded-xl bs-shimmer-light" />
          </div>

          <div className="rounded-2xl bg-white border border-[#E4E4E0] overflow-hidden">
            <div className="p-4 sm:p-6 flex items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 aspect-square bs-shimmer-light shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-44 rounded bs-shimmer-light" />
                <div className="h-3 w-56 rounded bs-shimmer-light" />
                <div className="h-3 w-36 rounded bs-shimmer-light" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#E4E4E0] border-t border-[#E4E4E0]">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="bg-[#FAFAF8] px-4 py-3 space-y-1.5">
                  <div className="h-2.5 w-14 rounded bs-shimmer-light" />
                  <div className="h-5 w-10 rounded bs-shimmer-light" />
                </div>
              ))}
            </div>
          </div>

          <div className="h-16 rounded-2xl bg-white border border-[#E4E4E0] p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bs-shimmer-light" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-28 rounded bs-shimmer-light" />
                <div className="h-2.5 w-44 rounded bs-shimmer-light" />
              </div>
            </div>
            <div className="h-8 w-24 rounded-xl bs-shimmer-light" />
          </div>

          <div className="h-12 rounded-2xl bg-white border border-[#E4E4E0] p-1.5 grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-xl bs-shimmer-light" />
            ))}
          </div>

          {isSlowLoad && (
            <p className="bs-fade-up text-center text-xs font-medium text-[#6B6B66] pt-1">
              Waking up BodhSetu server — just a moment...
            </p>
          )}
        </div>
      </div>
    );
  }

  const isPremium = Boolean(data?.summary?.is_premium);
  const safeAvatar =
    isSafeImageSrc(avatar) && !avatarBroken ? (avatar as string) : null;
  const reviewTags = Array.isArray(data?.my_review?.tags)
    ? data!.my_review!.tags
    : [];

  const isActiveCreator = Boolean(
    creatorSummary?.is_creator && creatorSummary?.creator
  );
  const safeCreatorHandle =
    creatorSummary?.creator?.handle &&
    SAFE_HANDLE_RE.test(creatorSummary.creator.handle)
      ? creatorSummary.creator.handle
      : null;

  const profileTabs: {
    id: ProfileTab;
    label: string;
    Icon: IconComponent;
    count?: number;
    badge?: string;
  }[] = [
    { id: "details", label: "Details", Icon: User },
    {
      id: "plan",
      label: "My Plan",
      Icon: Crown,
      badge: isPremium ? "Pro" : "Free",
    },
    {
      id: "activity",
      label: "History",
      Icon: ClockCounterClockwise,
      count: allActivities.length || data?.downloads?.length || 0,
    },
    {
      id: "saved",
      label: "Saved",
      Icon: BookmarkSimple,
      count: wishlistItems.length + savedItems.length,
    },
    { id: "reviews", label: "Review", Icon: Star },
  ];

  return (
    <div className="min-h-screen bg-[#F7F7F5] px-3.5 py-3.5 sm:p-6 md:p-8 pb-20 sm:pb-16 text-[#141413]">
      <div className="max-w-4xl mx-auto space-y-4 bs-fade-up">
        {/* Clean Editorial Top Bar */}
        <header className="flex items-center justify-between gap-3 py-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Back to Dashboard"
              onClick={() => router.push("/")}
              className="group bs-press w-9 h-9 rounded-xl bg-white hover:bg-[#EFEFEC] border border-[#E4E4E0] text-[#141413] flex items-center justify-center cursor-pointer shrink-0"
            >
              <ArrowLeft
                size={16}
                weight="bold"
                className="transition-transform group-hover:-translate-x-0.5"
              />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#141413] leading-tight">
                My Profile
              </h1>
              <p className="text-[11px] text-[#6B6B66] truncate">
                Account, membership &amp; study activity
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Sync profile data"
              title="Refresh profile"
              disabled={isRefreshing}
              onClick={() =>
                loginEmail &&
                loadFullProfile(loginEmail, authToken, {
                  manual: true,
                  preserveForm: isFormDirty,
                })
              }
              className={`bs-press w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-60 ${
                justSynced
                  ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                  : "bg-white hover:bg-[#EFEFEC] border-[#E4E4E0] text-[#52524E] hover:text-[#141413]"
              }`}
            >
              {justSynced ? (
                <Check size={15} weight="bold" className="bs-pop-tick" />
              ) : (
                <ArrowsClockwise
                  size={15}
                  weight="bold"
                  className={isRefreshing ? "animate-spin" : ""}
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => router.push("/")}
              className="bs-press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#EFEFEC] border border-[#E4E4E0] text-[#141413] text-xs font-semibold cursor-pointer"
            >
              <House size={15} weight="duotone" className="text-[#52524E]" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
          </div>
        </header>

        {/* Load Error Banner */}
        {loadError && (
          <div className="bs-fade-up bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <WarningCircle size={16} weight="duotone" className="shrink-0" />
              {loadError}
            </span>
            <button
              type="button"
              onClick={() =>
                loginEmail &&
                loadFullProfile(loginEmail, authToken, { manual: true })
              }
              className="bs-press inline-flex items-center gap-1 bg-red-700 hover:bg-red-800 text-white px-3 py-1.5 rounded-lg font-semibold cursor-pointer shrink-0"
            >
              <ArrowsClockwise size={13} weight="bold" />
              Retry
            </button>
          </div>
        )}

        {/* Identity + Interactive Hairline Stats Card */}
        <section className="bg-white rounded-2xl border border-[#E4E4E0] overflow-hidden">
          <div className="p-4 sm:p-6">
            <div className="flex items-start gap-3.5 sm:gap-4">
              {/* Avatar + Optimistic Upload Trigger */}
              <div className="relative shrink-0 w-16 h-16 sm:w-20 sm:h-20">
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  title="Change profile photo"
                  style={{ width: "100%", height: "100%" }}
                  className="group bs-press relative w-16 h-16 sm:w-20 sm:h-20 aspect-square shrink-0 rounded-full bg-[#141413] text-white text-xl font-bold flex items-center justify-center overflow-hidden cursor-pointer ring-2 ring-[#E4E4E0] hover:ring-[#00796B] transition disabled:opacity-75"
                >
                  {safeAvatar ? (
                    <img
                      src={safeAvatar}
                      alt={name || "Student"}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarBroken(true)}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      className="w-full h-full object-cover object-center block"
                    />
                  ) : (
                    (name || "S").charAt(0).toUpperCase()
                  )}
                  {!isUploadingPhoto && (
                    <span className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center">
                      <Camera
                        size={18}
                        weight="bold"
                        className="text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      />
                    </span>
                  )}
                  {isUploadingPhoto && (
                    <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
                      <ArrowsClockwise
                        size={18}
                        weight="bold"
                        className="text-white animate-spin"
                      />
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isUploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload new profile photo"
                  className="bs-press absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#141413] hover:bg-[#00796B] text-white border-2 border-white flex items-center justify-center cursor-pointer disabled:opacity-60"
                >
                  <Camera size={11} weight="bold" />
                </button>
              </div>

              {/* Name, Clickable Plan Pill & Contact */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#141413] truncate">
                    {name || "BodhSetu Student"}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("plan")}
                    className={`bs-press inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border cursor-pointer ${
                      isPremium
                        ? "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100/70"
                        : "bg-[#F7F7F5] text-[#52524E] border-[#E4E4E0] hover:border-[#141413] hover:text-[#141413]"
                    }`}
                  >
                    <Crown
                      size={11}
                      weight={isPremium ? "fill" : "duotone"}
                      className={
                        isPremium ? "text-amber-600" : "text-[#6B6B66]"
                      }
                    />
                    <span>{data?.summary?.plan_name || "Free Plan"}</span>
                  </button>
                </div>

                <div className="mt-1 space-y-0.5 text-xs text-[#6B6B66]">
                  <p className="flex items-center gap-1.5 min-w-0">
                    <EnvelopeSimple
                      size={13}
                      weight="regular"
                      className="text-[#8C8C85] shrink-0"
                    />
                    <span className="truncate">
                      {displayEmail || loginEmail}
                    </span>
                  </p>

                  {mobile && (
                    <p className="flex items-center gap-1.5">
                      <Phone
                        size={13}
                        weight="regular"
                        className="text-[#8C8C85] shrink-0"
                      />
                      <span className="tabular-nums">{mobile}</span>
                    </p>
                  )}

                  {(college || branch) && (
                    <p className="flex items-center gap-1.5 text-[#141413] font-medium pt-0.5 min-w-0">
                      <GraduationCap
                        size={14}
                        weight="regular"
                        className="text-[#6B6B66] shrink-0"
                      />
                      <span className="truncate">
                        {[branch, college].filter(Boolean).join(" · ")}
                      </span>
                    </p>
                  )}

                  {bio && (
                    <p className="text-xs text-[#6B6B66] pt-1 line-clamp-2">
                      {bio}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Hairline-Divided 2x2 / 4-Col Study Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#E4E4E0] border-t border-[#E4E4E0]">
            {[
              {
                label: "Downloads",
                value: data?.activity_counts?.downloads ?? 0,
                onClick: () => {
                  setActivityFilter("download");
                  setActiveTab("activity");
                },
              },
              {
                label: "PDFs Read",
                value: data?.activity_counts?.reads ?? 0,
                onClick: () => {
                  setActivityFilter("read");
                  setActiveTab("activity");
                },
              },
              {
                label: "Saved Items",
                value: wishlistItems.length + savedItems.length,
                onClick: () => setActiveTab("saved"),
              },
              {
                label: "Points",
                value: data?.summary?.stats?.points ?? 0,
                onClick: () => setActiveTab("plan"),
              },
            ].map((stat) => (
              <button
                key={stat.label}
                type="button"
                onClick={stat.onClick}
                className="group bs-press bg-[#FAFAF8] hover:bg-white px-4 py-3 text-left cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#6B6B66] group-hover:text-[#141413] transition-colors">
                    {stat.label}
                  </span>
                  <ArrowUpRight
                    size={11}
                    weight="bold"
                    className="text-[#9A9A93] opacity-0 group-hover:opacity-100 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </div>
                <div className="mt-0.5 text-lg font-bold text-[#141413] tabular-nums">
                  {stat.value}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Compact Creator Studio Bar (Loads Independently — Never Blocks Profile) */}
        <section
          aria-label="BodhSetu Creator Studio"
          className="bg-white rounded-2xl border border-[#E4E4E0] px-4 py-3.5 sm:px-5"
        >
          {creatorLoading && !creatorSummary ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bs-shimmer-light shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-28 rounded bs-shimmer-light" />
                  <div className="h-2.5 w-44 rounded bs-shimmer-light" />
                </div>
              </div>
              <div className="h-8 w-24 rounded-xl bs-shimmer-light" />
            </div>
          ) : isActiveCreator &&
            creatorSummary?.creator &&
            creatorSummary?.stats ? (
            <div className="bs-fade-up space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#141413] text-white flex items-center justify-center shrink-0">
                    <PencilSimple size={15} weight="bold" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-bold text-[#141413] tracking-tight">
                        Creator Studio
                      </h3>
                      {safeCreatorHandle && (
                        <span className="text-[11px] font-mono text-[#6B6B66]">
                          @{safeCreatorHandle}
                        </span>
                      )}
                      {creatorSummary.creator.is_verified && (
                        <CheckCircle
                          size={14}
                          weight="fill"
                          className="text-emerald-700 shrink-0"
                        />
                      )}
                      {creatorSummary.is_admin && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F7F7F5] text-[#141413] border border-[#E4E4E0]">
                          <ShieldCheck size={10} weight="fill" />
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#6B6B66] truncate">
                      Manage study guides, verified reads &amp; 70% UPI payouts
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {safeCreatorHandle && (
                    <a
                      href={`/topics/creator/${safeCreatorHandle}`}
                      className="group bs-press flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#E4E4E0] bg-white hover:bg-[#F7F7F5] text-[#141413] text-xs font-semibold"
                    >
                      <span>Public</span>
                      <ArrowUpRight
                        size={12}
                        weight="bold"
                        className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </a>
                  )}
                  <a
                    href={CREATOR_STUDIO_PATH}
                    className="group bs-press flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141413] hover:bg-[#2A2A27] text-white text-xs font-semibold"
                  >
                    <span>Open Studio</span>
                    <ArrowUpRight
                      size={12}
                      weight="bold"
                      className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </a>
                </div>
              </div>

              {/* Clean Single-Row Creator Metrics */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#EFEFEC] pt-2.5 text-xs text-[#6B6B66] tabular-nums">
                <span>
                  <strong className="font-semibold text-[#141413]">
                    {creatorSummary.stats.profile_visits.toLocaleString(
                      "en-IN"
                    )}
                  </strong>{" "}
                  visits
                </span>
                <span>
                  <strong className="font-semibold text-[#141413]">
                    {creatorSummary.stats.total_reads.toLocaleString("en-IN")}
                  </strong>{" "}
                  reads
                </span>
                <span>
                  <strong className="font-semibold text-[#141413]">
                    {creatorSummary.stats.published_guides}
                  </strong>{" "}
                  published
                  {creatorSummary.stats.pending_review > 0 && (
                    <span className="text-amber-800 font-medium">
                      {" "}
                      (+{creatorSummary.stats.pending_review} in review)
                    </span>
                  )}
                </span>
                <span className="sm:ml-auto font-semibold text-emerald-800">
                  ₹{creatorSummary.stats.pending_balance_inr.toFixed(0)} wallet
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#F7F7F5] border border-[#E4E4E0] text-[#141413] flex items-center justify-center shrink-0">
                  <PencilSimple size={15} weight="duotone" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-xs sm:text-sm font-bold text-[#141413] tracking-tight">
                      Creator Studio
                    </h3>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                      70% UPI
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B6B66] truncate mt-0.5">
                    Write study guides &amp; earn from verified reads
                  </p>
                </div>
              </div>

              <a
                href={CREATOR_STUDIO_PATH}
                className="group bs-press inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141413] hover:bg-[#2A2A27] text-white text-xs font-semibold shrink-0"
              >
                <span>
                  {creatorSummary?.is_admin ? "Admin Studio" : "Open Studio"}
                </span>
                <ArrowUpRight
                  size={13}
                  weight="bold"
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </a>
            </div>
          )}
        </section>

        {/* Auto-Scrolling Single-Row Tabs Bar with Mobile Fade Cue */}
        <div className="relative">
          <nav
            aria-label="Profile sections"
            className="bg-white p-1.5 rounded-2xl border border-[#E4E4E0] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="flex flex-nowrap sm:grid sm:grid-cols-5 gap-1 min-w-max sm:min-w-0 pr-5 sm:pr-0">
              {profileTabs.map((tab) => {
                const TabIcon = tab.Icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`bs-press py-2 px-3 sm:px-2.5 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-[#141413] text-white"
                        : "text-[#6B6B66] hover:bg-[#F7F7F5] hover:text-[#141413]"
                    }`}
                  >
                    <TabIcon
                      size={14}
                      weight={active ? "fill" : "regular"}
                      className={
                        active
                          ? tab.id === "plan"
                            ? "text-amber-300"
                            : "text-white"
                          : "text-[#8C8C85]"
                      }
                    />
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                          active
                            ? "bg-white/15 text-white"
                            : isPremium
                            ? "bg-amber-50 text-amber-900"
                            : "bg-[#F7F7F5] text-[#6B6B66]"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                    {tab.count !== undefined && tab.count > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                          active
                            ? "bg-white/15 text-white"
                            : "bg-[#F7F7F5] text-[#6B6B66]"
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
          <div
            aria-hidden="true"
            className="pointer-events-none sm:hidden absolute right-px top-px bottom-px w-7 rounded-r-2xl bg-gradient-to-l from-white via-white/80 to-transparent"
          />
        </div>

        {/* TAB 1: PERSONAL DETAILS */}
        {activeTab === "details" && (
          <form
            key="tab-details"
            onSubmit={handleSaveDetails}
            className="bs-fade-up bg-white rounded-2xl p-4 sm:p-6 border border-[#E4E4E0] space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EFEFEC] pb-3.5">
              <div>
                <h3 className="text-base font-bold text-[#141413]">
                  Profile Information
                </h3>
                <p className="text-xs text-[#6B6B66] mt-0.5">
                  Keep your academic details up to date
                </p>
              </div>
              {isFormDirty && (
                <span className="bs-fade-up inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Unsaved changes
                </span>
              )}
            </div>

            {/* Quick-Focus Chips for Empty Academic Details */}
            {missingFields.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#7A7A74] mr-1">
                  Quick complete:
                </span>
                {missingFields.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => focusField(f.key)}
                    className="bs-press text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#FAFAF8] hover:bg-[#EFEFEC] border border-[#E4E4E0] text-[#52524E] hover:text-[#141413] cursor-pointer"
                  >
                    + {f.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#52524E] mb-1.5">
                  Full Name
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.name = el;
                  }}
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-[#E4E4E0] bg-[#FAFAF8] rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-[#141413] outline-none focus:border-[#00796B] focus:bg-white focus:ring-2 focus:ring-teal-600/10 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52524E] mb-1.5">
                  Mobile Number
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.mobile = el;
                  }}
                  type="tel"
                  maxLength={20}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full border border-[#E4E4E0] bg-[#FAFAF8] rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-[#141413] placeholder:text-[#9A9A93] outline-none focus:border-[#00796B] focus:bg-white focus:ring-2 focus:ring-teal-600/10 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52524E] mb-1.5">
                  Display / Contact Email
                </label>
                <input
                  type="email"
                  maxLength={120}
                  value={displayEmail}
                  onChange={(e) => setDisplayEmail(e.target.value)}
                  className="w-full border border-[#E4E4E0] bg-[#FAFAF8] rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-[#141413] outline-none focus:border-[#00796B] focus:bg-white focus:ring-2 focus:ring-teal-600/10 transition"
                />
                <p className="flex items-start gap-1.5 text-[11px] text-[#7A7A74] mt-1.5">
                  <ShieldCheck
                    size={13}
                    weight="duotone"
                    className="text-emerald-700 shrink-0 mt-0.5"
                  />
                  <span>
                    Login account ({loginEmail}) stays linked for Premium
                    access.
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52524E] mb-1.5">
                  Branch / Stream
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.branch = el;
                  }}
                  type="text"
                  maxLength={80}
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="e.g. B.Tech CSE (RGPV)"
                  className="w-full border border-[#E4E4E0] bg-[#FAFAF8] rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-[#141413] placeholder:text-[#9A9A93] outline-none focus:border-[#00796B] focus:bg-white focus:ring-2 focus:ring-teal-600/10 transition"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#52524E] mb-1.5">
                  College / University
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.college = el;
                  }}
                  type="text"
                  maxLength={140}
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="Apne college ya university ka naam likhein"
                  className="w-full border border-[#E4E4E0] bg-[#FAFAF8] rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-[#141413] placeholder:text-[#9A9A93] outline-none focus:border-[#00796B] focus:bg-white focus:ring-2 focus:ring-teal-600/10 transition"
                />
              </div>

              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#52524E]">
                    About / Study Goal
                  </label>
                  <span className="text-[10px] font-medium text-[#8C8C85] tabular-nums">
                    {bio.length}/{MAX_BIO_CHARS}
                  </span>
                </div>
                <textarea
                  ref={(el) => {
                    fieldRefs.current.bio = el;
                  }}
                  rows={2}
                  maxLength={MAX_BIO_CHARS}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="e.g. Preparing for Semester Exams & GATE"
                  className="w-full border border-[#E4E4E0] bg-[#FAFAF8] rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-[#141413] placeholder:text-[#9A9A93] outline-none focus:border-[#00796B] focus:bg-white focus:ring-2 focus:ring-teal-600/10 resize-none transition"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={isSaving}
                className={`bs-press w-full sm:w-auto px-6 py-3 sm:py-2.5 rounded-xl font-semibold text-sm cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60 ${
                  justSaved
                    ? "bg-[#00796B] text-white"
                    : "bg-[#141413] hover:bg-[#2A2A27] text-white"
                }`}
              >
                {isSaving ? (
                  <>
                    <ArrowsClockwise
                      size={15}
                      weight="bold"
                      className="animate-spin"
                    />
                    <span>Saving...</span>
                  </>
                ) : justSaved ? (
                  <>
                    <Check size={15} weight="bold" className="bs-pop-tick" />
                    <span>Saved</span>
                  </>
                ) : (
                  <span>Save Profile Changes</span>
                )}
              </button>

              {isFormDirty && !isSaving && (
                <button
                  type="button"
                  onClick={handleDiscardChanges}
                  className="bs-press w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[#E4E4E0] bg-white hover:bg-[#F7F7F5] text-[#52524E] hover:text-[#141413] font-semibold text-xs cursor-pointer"
                >
                  Discard
                </button>
              )}
            </div>
          </form>
        )}

        {/* TAB 2: MY PLAN & MEMBERSHIP */}
        {activeTab === "plan" && (
          <section
            key="tab-plan"
            className="bs-fade-up bg-white rounded-2xl p-4 sm:p-6 border border-[#E4E4E0] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEFEC] pb-3.5">
              <div>
                <h3 className="text-base font-bold text-[#141413]">
                  My Plan &amp; Membership
                </h3>
                <p className="text-xs text-[#6B6B66] mt-0.5">
                  Pass validity, usage summary &amp; upgrade options
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                  isPremium
                    ? "bg-amber-50 text-amber-900 border-amber-200"
                    : "bg-[#F7F7F5] text-[#52524E] border-[#E4E4E0]"
                }`}
              >
                <Crown
                  size={13}
                  weight="fill"
                  className={isPremium ? "text-amber-600" : "text-[#8C8C85]"}
                />
                {data?.summary?.plan_name || "Free Student Plan"}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7">
                <PremiumMembershipCard
                  userEmail={loginEmail}
                  subscriptionPlan={data?.summary?.plan_name || "Free User"}
                  refreshKey={refreshKey}
                  onUpgradeClick={() => router.push("/")}
                />
              </div>

              <div className="lg:col-span-5 bg-[#FAFAF8] rounded-2xl p-4 sm:p-5 border border-[#E4E4E0] space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#6B6B66]">
                  Account Usage Summary
                </h4>
                <div className="divide-y divide-[#EFEFEC] text-xs">
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#6B6B66] font-medium">
                      Books Used
                    </span>
                    <span className="font-bold text-[#141413] tabular-nums">
                      {data?.summary?.stats?.books_used ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#6B6B66] font-medium">
                      Free Notes Used
                    </span>
                    <span className="font-bold text-[#141413] tabular-nums">
                      {data?.summary?.stats?.free_notes_used ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#6B6B66] font-medium">
                      Unlocked Premium Notes
                    </span>
                    <span className="font-bold text-[#141413] tabular-nums">
                      {data?.summary?.stats?.unlocked_notes_count ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-[#6B6B66] font-medium">
                      Reward Points
                    </span>
                    <span className="font-bold text-emerald-800 tabular-nums">
                      {data?.summary?.stats?.points ?? 0} pts
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-[#7A7A74] leading-relaxed pt-1">
                  Linked account:{" "}
                  <span className="font-semibold text-[#141413]">
                    {loginEmail}
                  </span>
                </p>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: STUDY ACTIVITY, READS & DOWNLOADS */}
        {activeTab === "activity" && (
          <section
            key="tab-activity"
            className="bs-fade-up bg-white rounded-2xl p-4 sm:p-6 border border-[#E4E4E0] space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFEFEC] pb-3.5">
              <div>
                <h3 className="text-base font-bold text-[#141413]">
                  Study Activity &amp; Downloads
                </h3>
                <p className="text-xs text-[#6B6B66] mt-0.5">
                  Recently opened notes, books, and downloaded PDFs
                </p>
              </div>
              <div className="flex flex-nowrap overflow-x-auto gap-1.5 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {(
                  [
                    { id: "all", label: "All", count: activityCountsByType.all },
                    {
                      id: "download",
                      label: "Downloads",
                      count: activityCountsByType.download,
                    },
                    {
                      id: "read",
                      label: "Read",
                      count: activityCountsByType.read,
                    },
                    {
                      id: "visit",
                      label: "Visited",
                      count: activityCountsByType.visit,
                    },
                  ] as const
                ).map((f) => {
                  const active = activityFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setActivityFilter(f.id)}
                      className={`bs-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? "bg-[#141413] text-white"
                          : "bg-[#F7F7F5] text-[#6B6B66] hover:bg-[#EFEFEC] hover:text-[#141413]"
                      }`}
                    >
                      <span>{f.label}</span>
                      {f.count > 0 && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded tabular-nums ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-white text-[#6B6B66]"
                          }`}
                        >
                          {f.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div key={activityFilter} className="bs-fade-up">
              {filteredActivities.length > 0 ? (
                <div className="divide-y divide-[#EFEFEC] border border-[#E4E4E0] rounded-xl overflow-hidden">
                  {filteredActivities.map((act) => {
                    const safeUrl = isSafeUrl(act.url) ? act.url : null;
                    return (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-3 bg-white hover:bg-[#FAFAF8] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                              act.action_type === "download"
                                ? "bg-[#F7F7F5] border-[#E4E4E0] text-[#141413]"
                                : act.action_type === "read"
                                ? "bg-emerald-50 border-emerald-200/80 text-emerald-800"
                                : "bg-[#FAFAF8] border-[#E4E4E0] text-[#6B6B66]"
                            }`}
                          >
                            {act.action_type === "download" ? (
                              <DownloadSimple size={15} weight="regular" />
                            ) : act.action_type === "read" ? (
                              <BookOpen size={15} weight="regular" />
                            ) : (
                              <Eye size={15} weight="regular" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <h4 className="text-xs sm:text-sm font-semibold text-[#141413] truncate">
                              {act.title}
                            </h4>
                            <p className="text-[11px] text-[#6B6B66] capitalize">
                              {act.action_type} · {act.item_kind} · {act.time}
                            </p>
                          </div>
                        </div>
                        {safeUrl && (
                          <button
                            type="button"
                            onClick={() => handleOpenResource(safeUrl)}
                            className="group bs-press inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E0] hover:border-[#141413] text-[#141413] text-xs font-semibold shrink-0 cursor-pointer"
                          >
                            <span>Open</span>
                            <ArrowUpRight
                              size={12}
                              weight="bold"
                              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : activityFilter === "all" &&
                (data?.downloads || []).length > 0 ? (
                <div className="divide-y divide-[#EFEFEC] border border-[#E4E4E0] rounded-xl overflow-hidden">
                  {(data?.downloads || []).map((dl, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 px-3.5 py-3 bg-white hover:bg-[#FAFAF8] transition-colors"
                    >
                      <span className="w-8 h-8 rounded-lg bg-[#F7F7F5] border border-[#E4E4E0] text-[#141413] flex items-center justify-center shrink-0">
                        <FileText size={15} weight="regular" />
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-semibold text-[#141413] truncate">
                          {dl.title}
                        </h4>
                        <p className="text-[11px] text-[#6B6B66]">
                          {[dl.type || "PDF", dl.size, dl.time]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-[#FAFAF8] rounded-xl border border-dashed border-[#D6D6CF]">
                  <ClockCounterClockwise
                    size={22}
                    weight="regular"
                    className="mx-auto text-[#8C8C85] mb-2"
                  />
                  <p className="text-xs font-medium text-[#6B6B66]">
                    Is filter mein abhi koi activity record nahi hui hai.
                  </p>
                  {activityFilter !== "all" && allActivities.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActivityFilter("all")}
                      className="mt-2 text-xs font-semibold text-[#00796B] hover:underline cursor-pointer"
                    >
                      Show all activity
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 4: WISHLIST & SAVED */}
        {activeTab === "saved" && (
          <section
            key="tab-saved"
            className="bs-fade-up bg-white rounded-2xl p-4 sm:p-6 border border-[#E4E4E0] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEFEC] pb-3.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSavedSubTab("wishlist")}
                  className={`bs-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer border ${
                    savedSubTab === "wishlist"
                      ? "bg-[#141413] text-white border-[#141413]"
                      : "bg-white text-[#6B6B66] border-[#E4E4E0] hover:bg-[#F7F7F5] hover:text-[#141413]"
                  }`}
                >
                  <Heart
                    size={14}
                    weight={savedSubTab === "wishlist" ? "fill" : "regular"}
                  />
                  Wishlist
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                      savedSubTab === "wishlist"
                        ? "bg-white/20 text-white"
                        : "bg-[#F7F7F5] text-[#6B6B66]"
                    }`}
                  >
                    {wishlistItems.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSavedSubTab("saved")}
                  className={`bs-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer border ${
                    savedSubTab === "saved"
                      ? "bg-[#141413] text-white border-[#141413]"
                      : "bg-white text-[#6B6B66] border-[#E4E4E0] hover:bg-[#F7F7F5] hover:text-[#141413]"
                  }`}
                >
                  <BookmarkSimple
                    size={14}
                    weight={savedSubTab === "saved" ? "fill" : "regular"}
                  />
                  Saved
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                      savedSubTab === "saved"
                        ? "bg-white/20 text-white"
                        : "bg-[#F7F7F5] text-[#6B6B66]"
                    }`}
                  >
                    {savedItems.length}
                  </span>
                </button>
              </div>
            </div>

            <div key={savedSubTab} className="bs-fade-up">
              {activeSavedList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {activeSavedList.map((item) => {
                    const safeThumb =
                      isSafeImageSrc(item.thumbnail_url) &&
                      !brokenThumbs[item.id]
                        ? item.thumbnail_url
                        : null;
                    const safeTarget = isSafeUrl(item.target_url)
                      ? item.target_url
                      : null;

                    return (
                      <article
                        key={item.id}
                        className="bs-card-interactive bg-[#FAFAF8] hover:bg-white rounded-xl p-3.5 border border-[#E4E4E0] hover:border-[#BDBDB5] flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-16 rounded-lg bg-white border border-[#E4E4E0] overflow-hidden shrink-0 flex items-center justify-center">
                            {safeThumb ? (
                              <img
                                src={safeThumb}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenThumbs((prev) => ({
                                    ...prev,
                                    [item.id]: true,
                                  }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Books
                                size={18}
                                weight="regular"
                                className="text-[#8C8C85]"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="inline-block text-[10px] font-semibold uppercase tracking-wide bg-white text-[#52524E] border border-[#E4E4E0] px-1.5 py-0.5 rounded">
                              {item.item_kind}
                            </span>
                            <h4 className="text-xs sm:text-sm font-bold text-[#141413] mt-1 line-clamp-2 leading-snug">
                              {item.title}
                            </h4>
                            <p className="text-[10px] text-[#6B6B66] mt-1 truncate">
                              {item.category || "BodhSetu"} · {item.date}
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          {safeTarget && (
                            <button
                              type="button"
                              onClick={() => handleOpenResource(safeTarget)}
                              className="group bs-press flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-[#141413] hover:bg-[#2A2A27] text-white text-xs font-semibold cursor-pointer"
                            >
                              <span>Open</span>
                              <ArrowUpRight
                                size={12}
                                weight="bold"
                                className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={removingId === item.id}
                            onClick={() => handleRemoveSaved(item)}
                            className="bs-press inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-white border border-[#E4E4E0] text-red-700 text-xs font-semibold hover:bg-red-50 hover:border-red-200 cursor-pointer disabled:opacity-50"
                          >
                            <Trash size={13} weight="regular" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 bg-[#FAFAF8] rounded-xl border border-dashed border-[#D6D6CF]">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#E4E4E0] text-[#8C8C85] flex items-center justify-center mx-auto mb-2.5">
                    {savedSubTab === "wishlist" ? (
                      <Heart size={18} weight="regular" />
                    ) : (
                      <BookmarkSimple size={18} weight="regular" />
                    )}
                  </div>
                  <p className="text-xs font-medium text-[#6B6B66] max-w-sm mx-auto">
                    Is list mein abhi kuch saved nahi hai. Books ya Notes cards
                    par heart ya bookmark icon dabakar yahan save karein.
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 5: MY REVIEW */}
        {activeTab === "reviews" && (
          <section
            key="tab-reviews"
            className="bs-fade-up bg-white rounded-2xl p-4 sm:p-6 border border-[#E4E4E0] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEFEC] pb-3.5">
              <div>
                <h3 className="text-base font-bold text-[#141413]">
                  My Rating &amp; Review
                </h3>
                <p className="text-xs text-[#6B6B66] mt-0.5">
                  Your feedback helps improve notes quality and speed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewModal(true)}
                className="bs-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141413] hover:bg-[#2A2A27] text-white text-xs font-semibold cursor-pointer"
              >
                {data?.my_review ? (
                  <>
                    <PencilSimple size={13} weight="bold" />
                    Edit Review
                  </>
                ) : (
                  <>
                    <Star size={13} weight="fill" className="text-amber-400" />
                    Write Review
                  </>
                )}
              </button>
            </div>

            {data?.my_review ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#E4E4E0] rounded-xl overflow-hidden border border-[#E4E4E0]">
                  <div className="bg-[#FAFAF8] px-4 py-3 text-center">
                    <div className="text-[11px] font-medium text-[#6B6B66]">
                      Overall
                    </div>
                    <div className="text-lg font-bold text-[#141413] mt-0.5 inline-flex items-center gap-1 tabular-nums">
                      {data.my_review.rating}
                      <Star
                        size={14}
                        weight="fill"
                        className="text-amber-500"
                      />
                    </div>
                  </div>
                  <div className="bg-[#FAFAF8] px-4 py-3 text-center">
                    <div className="text-[11px] font-medium text-[#6B6B66]">
                      Books
                    </div>
                    <div className="text-lg font-bold text-[#141413] mt-0.5 inline-flex items-center gap-1 tabular-nums">
                      {data.my_review.books_rating}
                      <Star
                        size={14}
                        weight="fill"
                        className="text-amber-500"
                      />
                    </div>
                  </div>
                  <div className="bg-[#FAFAF8] px-4 py-3 text-center">
                    <div className="text-[11px] font-medium text-[#6B6B66]">
                      Notes
                    </div>
                    <div className="text-lg font-bold text-[#141413] mt-0.5 inline-flex items-center gap-1 tabular-nums">
                      {data.my_review.notes_rating}
                      <Star
                        size={14}
                        weight="fill"
                        className="text-amber-500"
                      />
                    </div>
                  </div>
                  <div className="bg-[#FAFAF8] px-4 py-3 text-center">
                    <div className="text-[11px] font-medium text-[#6B6B66]">
                      Website
                    </div>
                    <div className="text-lg font-bold text-[#141413] mt-0.5 inline-flex items-center gap-1 tabular-nums">
                      {data.my_review.website_rating}
                      <Star
                        size={14}
                        weight="fill"
                        className="text-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {reviewTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {reviewTags.map((t, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#F7F7F5] text-[#141413] border border-[#E4E4E0] px-2.5 py-1 rounded-md"
                      >
                        <Check
                          size={11}
                          weight="bold"
                          className="text-emerald-700"
                        />
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {data.my_review.feedback && (
                  <blockquote className="border-l-2 border-[#141413] pl-3.5 text-sm text-[#141413] font-medium leading-relaxed">
                    &ldquo;{data.my_review.feedback}&rdquo;
                  </blockquote>
                )}

                <p className="text-[11px] text-[#8C8C85] tabular-nums">
                  Last updated: {data.my_review.updated_at}
                </p>
              </div>
            ) : (
              <div className="text-center py-10 bg-[#FAFAF8] rounded-xl border border-dashed border-[#D6D6CF]">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#E4E4E0] text-amber-500 flex items-center justify-center mx-auto mb-2.5">
                  <Star size={18} weight="duotone" />
                </div>
                <p className="text-xs font-medium text-[#6B6B66]">
                  Aapne abhi tak BodhSetu ko rate nahi kiya hai. +20 reward
                  points paane ke liye apna review submit karein.
                </p>
              </div>
            )}
          </section>
        )}
      </div>

      <ReviewModal
        isOpen={showReviewModal}
        userEmail={loginEmail}
        mode="normal"
        onClose={() => setShowReviewModal(false)}
        onSubmitted={() => {
          setRefreshKey((k) => k + 1);
          if (loginEmail) {
            loadFullProfile(loginEmail, authToken, { preserveForm: isFormDirty });
          }
        }}
      />
    </div>
  );
}