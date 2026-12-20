"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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
  Desktop,
  DownloadSimple,
  EnvelopeSimple,
  Eye,
  FileText,
  Gift,
  GraduationCap,
  Heart,
  House,
  PencilSimple,
  Phone,
  ShieldCheck,
  Star,
  Trash,
  User,
  Users,
  Wallet,
  WarningCircle,
} from "@phosphor-icons/react";
import PremiumMembershipCard from "../../components/PremiumMembershipCard";
import { ReviewModal } from "../../components/ReviewFeedbackSystem";
import { toggleSavedItem } from "../../utils/pendingAction";

const API_BASE = "https://api.bodhsetu.in";
const CREATOR_STUDIO_PATH = "/topics/creator-studio";
const MAX_BIO_CHARS = 240;
const SAFE_HANDLE_RE = /^[a-z0-9_]{3,28}$/;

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
  return isSafeUrl(trimmed) || trimmed.startsWith("data:image/");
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

export default function FullProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loginEmail, setLoginEmail] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [data, setData] = useState<FullProfileData | null>(null);
  const [creatorSummary, setCreatorSummary] =
    useState<CreatorSummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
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
  const [removingId, setRemovingId] = useState<number | null>(null);

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadFullProfile = useCallback(
    async (email: string, token: string | null) => {
      try {
        const profileReq = fetch(
          `${API_BASE}/api/profile/full?email=${encodeURIComponent(email)}`,
          {
            headers: buildAuthHeaders(token),
            cache: "no-store",
          }
        );

        const creatorReq = token
          ? fetch(`${API_BASE}/api/creator/me/summary`, {
              headers: buildAuthHeaders(token),
              cache: "no-store",
            }).catch(() => null)
          : Promise.resolve(null);

        const [res, creatorRes] = await Promise.all([profileReq, creatorReq]);

        if (!res.ok) {
          setLoadError("Profile details load nahi ho paayi. Dobara try karein.");
        } else {
          const json: FullProfileData = await res.json();
          setData(json);
          setName(json.profile?.name || "");
          setDisplayEmail(json.profile?.display_email || email);
          setMobile(json.profile?.mobile || "");
          setCollege(json.profile?.college || "");
          setBranch(json.profile?.branch || "");
          setBio(json.profile?.bio || "");
          setAvatar(json.profile?.profile_image || null);
          setAvatarBroken(false);
          setLoadError(null);
        }

        if (creatorRes && creatorRes.ok) {
          const summaryJson = (await creatorRes
            .json()
            .catch(() => null)) as CreatorSummaryData | null;
          if (summaryJson) setCreatorSummary(summaryJson);
        }
      } catch {
        setLoadError("Network issue — profile load nahi ho paayi.");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const { email: savedEmail, token: savedToken } = readStoredAuth();
      if (!savedEmail) {
        router.replace("/?login=1");
        return;
      }
      if (cancelled) return;
      setLoginEmail(savedEmail);
      setAuthToken(savedToken);
      await loadFullProfile(savedEmail, savedToken);
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [router, refreshKey, loadFullProfile]);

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

    setIsUploadingPhoto(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("email", loginEmail);

    try {
      const res = await fetch(`${API_BASE}/api/upload-profile/`, {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.image_url && isSafeImageSrc(json.image_url)) {
        setAvatar(json.image_url);
        setAvatarBroken(false);
        toast.success("Profile photo updated.");
      } else {
        toast.error(json.error || json.detail || "Photo upload failed.");
      }
    } catch {
      toast.error("Photo upload failed. Please try again.");
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail) return;

    const cleanName = name.trim();
    const cleanMobile = mobile.trim();
    if (!cleanName) {
      toast.warning("Please enter your full name.");
      return;
    }
    if (cleanMobile && !/^[0-9+\-\s()]{7,20}$/.test(cleanMobile)) {
      toast.warning("Please enter a valid mobile number.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/profile/update`, {
        method: "PUT",
        headers: buildAuthHeaders(authToken, {
          "Content-Type": "application/json",
        }),
        body: JSON.stringify({
          email: loginEmail,
          name: cleanName,
          display_email: displayEmail.trim(),
          mobile: cleanMobile,
          college: college.trim(),
          branch: branch.trim(),
          bio: bio.trim().slice(0, MAX_BIO_CHARS),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        try {
          localStorage.setItem("bodhsetu_user_name", cleanName);
        } catch {
          // Ignore storage error
        }
        toast.success("Profile details saved.");
        setRefreshKey((k) => k + 1);
      } else {
        toast.error(json.detail || json.error || "Could not update profile.");
      }
    } catch {
      toast.error("Network error while saving profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveSaved = async (item: SavedItem) => {
    if (removingId === item.id) return;
    setRemovingId(item.id);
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
      setRefreshKey((k) => k + 1);
    } catch {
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-3.5 sm:p-5 md:p-8">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="h-14 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
          <div className="h-52 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
          <div className="h-16 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
          <div className="h-12 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
        </div>
      </div>
    );
  }

  const wishlistItems = data?.wishlist || [];
  const savedItems = data?.saved || [];
  const activeSavedList =
    savedSubTab === "wishlist" ? wishlistItems : savedItems;

  const allActivities = data?.activities || [];
  const filteredActivities = allActivities.filter((a) =>
    activityFilter === "all" ? true : a.action_type === activityFilter
  );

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
    { id: "details", label: "Personal Details", Icon: User },
    {
      id: "plan",
      label: "My Plan",
      Icon: Crown,
      badge: isPremium ? "Active" : "Free",
    },
    {
      id: "activity",
      label: "Study History",
      Icon: ClockCounterClockwise,
      count: allActivities.length || data?.downloads?.length || 0,
    },
    {
      id: "saved",
      label: "Wishlist & Saved",
      Icon: BookmarkSimple,
      count: wishlistItems.length + savedItems.length,
    },
    { id: "reviews", label: "My Review", Icon: Star },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-3.5 py-3.5 sm:p-5 md:p-8 pb-20 sm:pb-16 text-slate-900">
      <div className="max-w-5xl mx-auto space-y-3.5 sm:space-y-4">
        {/* Top Bar */}
        <header className="bg-white rounded-2xl px-3.5 py-3 sm:px-5 sm:py-3.5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label="Back to Dashboard"
              onClick={() => router.push("/")}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 hover:text-slate-950 flex items-center justify-center transition cursor-pointer shrink-0 active:scale-[0.97]"
            >
              <ArrowLeft size={17} weight="bold" />
            </button>
            <img
              src="/icon.png"
              alt="BodhSetu"
              className="w-9 h-9 rounded-xl object-cover shrink-0 hidden sm:block"
            />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-950 leading-none">
                My Profile
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-1 truncate">
                Account, membership, Creator Studio &amp; study history
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-950 text-xs font-semibold transition cursor-pointer shrink-0 active:scale-[0.98]"
          >
            <House size={15} weight="duotone" className="text-blue-600" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>
        </header>

        {/* Load Error Banner */}
        {loadError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <WarningCircle size={16} weight="duotone" className="shrink-0" />
              {loadError}
            </span>
            <button
              type="button"
              onClick={() =>
                loginEmail && loadFullProfile(loginEmail, authToken)
              }
              className="inline-flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg font-semibold cursor-pointer shrink-0"
            >
              <ArrowsClockwise size={13} weight="bold" />
              Retry
            </button>
          </div>
        )}

        {/* Clean Full-Width Hero Profile Card */}
        <section className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex items-start gap-3.5 sm:gap-4">
            {/* Avatar + Upload Trigger */}
            <div className="relative shrink-0">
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
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-slate-900 text-white text-xl sm:text-2xl font-bold flex items-center justify-center overflow-hidden shadow-sm cursor-pointer ring-4 ring-slate-100 hover:ring-blue-100 transition disabled:opacity-60"
              >
                {safeAvatar ? (
                  <img
                    src={safeAvatar}
                    alt={name || "Student"}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarBroken(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (name || "S").charAt(0).toUpperCase()
                )}
              </button>
              <button
                type="button"
                disabled={isUploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload new profile photo"
                className="absolute -bottom-0.5 -right-0.5 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-blue-600 hover:bg-blue-700 text-white border-2 border-white flex items-center justify-center shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                {isUploadingPhoto ? (
                  <ArrowsClockwise
                    size={12}
                    weight="bold"
                    className="animate-spin"
                  />
                ) : (
                  <Camera size={12} weight="bold" />
                )}
              </button>
            </div>

            {/* Identity & Clickable Plan Pill */}
            <div className="flex-1 text-left min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
                <h2 className="text-base sm:text-xl font-bold tracking-tight text-slate-950 truncate">
                  {name || "BodhSetu Student"}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("plan")}
                  className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-md border transition cursor-pointer ${
                    isPremium
                      ? "bg-amber-50 text-amber-800 border-amber-200/80 hover:bg-amber-100/70"
                      : "bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-100/70"
                  }`}
                >
                  <Crown
                    size={11}
                    weight="fill"
                    className={isPremium ? "text-amber-500" : "text-blue-500"}
                  />
                  <span>{data?.summary?.plan_name || "Free Student Plan"}</span>
                </button>
              </div>

              <div className="space-y-1 text-xs text-slate-600 font-medium">
                <p className="flex items-center gap-1.5 min-w-0">
                  <EnvelopeSimple
                    size={14}
                    weight="duotone"
                    className="text-slate-400 shrink-0"
                  />
                  <span className="truncate">{displayEmail || loginEmail}</span>
                </p>

                {mobile && (
                  <p className="flex items-center gap-1.5">
                    <Phone
                      size={14}
                      weight="duotone"
                      className="text-slate-400 shrink-0"
                    />
                    <span>{mobile}</span>
                  </p>
                )}

                {(college || branch) && (
                  <p className="flex items-center gap-1.5 text-slate-800 font-semibold pt-0.5 min-w-0">
                    <GraduationCap
                      size={15}
                      weight="duotone"
                      className="text-blue-600 shrink-0"
                    />
                    <span className="truncate">
                      {[branch, college].filter(Boolean).join(" · ")}
                    </span>
                  </p>
                )}

                {bio && (
                  <p className="text-xs text-slate-500 pt-0.5 line-clamp-2">
                    {bio}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 4 Compact Live Study Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
            <div className="bg-slate-50/85 rounded-xl px-3 py-2.5 border border-slate-200/75">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500">
                  Downloads
                </span>
                <DownloadSimple
                  size={14}
                  weight="duotone"
                  className="text-blue-600"
                />
              </div>
              <div className="text-lg font-bold text-slate-950 tabular-nums mt-0.5">
                {data?.activity_counts?.downloads ?? 0}
              </div>
            </div>

            <div className="bg-slate-50/85 rounded-xl px-3 py-2.5 border border-slate-200/75">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500">
                  PDFs Read
                </span>
                <BookOpen
                  size={14}
                  weight="duotone"
                  className="text-emerald-600"
                />
              </div>
              <div className="text-lg font-bold text-slate-950 tabular-nums mt-0.5">
                {data?.activity_counts?.reads ?? 0}
              </div>
            </div>

            <div className="bg-slate-50/85 rounded-xl px-3 py-2.5 border border-slate-200/75">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500">
                  Saved Items
                </span>
                <Heart size={14} weight="duotone" className="text-rose-500" />
              </div>
              <div className="text-lg font-bold text-slate-950 tabular-nums mt-0.5">
                {wishlistItems.length + savedItems.length}
              </div>
            </div>

            <div className="bg-slate-50/85 rounded-xl px-3 py-2.5 border border-slate-200/75">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500">
                  Points
                </span>
                <Gift size={14} weight="duotone" className="text-amber-500" />
              </div>
              <div className="text-lg font-bold text-slate-950 tabular-nums mt-0.5">
                {data?.summary?.stats?.points ?? 0}
              </div>
            </div>
          </div>
        </section>

        {/* Sleek, Compact Creator Studio Strip */}
        <section
          aria-label="BodhSetu Creator Studio"
          className="bg-white rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        >
          {isActiveCreator && creatorSummary?.creator && creatorSummary?.stats ? (
            <div className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <PencilSimple size={16} weight="bold" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-bold text-slate-950 tracking-tight">
                        Creator Studio
                      </h3>
                      {safeCreatorHandle && (
                        <span className="text-[11px] font-mono font-semibold text-slate-500">
                          @{safeCreatorHandle}
                        </span>
                      )}
                      {creatorSummary.creator.is_verified && (
                        <CheckCircle
                          size={14}
                          weight="fill"
                          className="text-emerald-600 shrink-0"
                        />
                      )}
                      {creatorSummary.is_admin && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                          <ShieldCheck size={10} weight="fill" />
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      Guides, verified reads, profile visits &amp; 70% UPI
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {safeCreatorHandle && (
                    <a
                      href={`/topics/creator/${safeCreatorHandle}`}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition active:scale-[0.99]"
                    >
                      <span>Public</span>
                      <ArrowUpRight size={12} weight="bold" />
                    </a>
                  )}
                  <a
                    href={CREATOR_STUDIO_PATH}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition active:scale-[0.99]"
                  >
                    <PencilSimple size={13} weight="bold" />
                    <span>Open Studio</span>
                    <ArrowUpRight size={12} weight="bold" />
                  </a>
                </div>
              </div>

              {/* Compact 4-Metric Creator Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2.5 border-t border-slate-100">
                <div className="bg-slate-50/80 rounded-xl px-3 py-2 border border-slate-200/70">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-500">
                      Profile Visits
                    </span>
                    <Users
                      size={13}
                      weight="duotone"
                      className="text-slate-600"
                    />
                  </div>
                  <div className="text-base font-bold text-slate-950 tabular-nums mt-0.5">
                    {creatorSummary.stats.profile_visits.toLocaleString(
                      "en-IN"
                    )}
                  </div>
                </div>

                <div className="bg-slate-50/80 rounded-xl px-3 py-2 border border-slate-200/70">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-500">
                      Guide Reads
                    </span>
                    <Eye
                      size={13}
                      weight="duotone"
                      className="text-blue-600"
                    />
                  </div>
                  <div className="text-base font-bold text-slate-950 tabular-nums mt-0.5">
                    {creatorSummary.stats.total_reads.toLocaleString("en-IN")}
                  </div>
                </div>

                <div className="bg-slate-50/80 rounded-xl px-3 py-2 border border-slate-200/70">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-500">
                      Published
                    </span>
                    <FileText
                      size={13}
                      weight="duotone"
                      className="text-emerald-600"
                    />
                  </div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-base font-bold text-slate-950 tabular-nums">
                      {creatorSummary.stats.published_guides}
                    </span>
                    {creatorSummary.stats.pending_review > 0 && (
                      <span className="text-[10px] font-semibold text-amber-700">
                        +{creatorSummary.stats.pending_review} review
                      </span>
                    )}
                  </div>
                </div>

                <div className="bg-slate-50/80 rounded-xl px-3 py-2 border border-slate-200/70">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-500">
                      Wallet
                    </span>
                    <Wallet
                      size={13}
                      weight="duotone"
                      className="text-emerald-700"
                    />
                  </div>
                  <div className="text-base font-bold text-emerald-800 tabular-nums mt-0.5">
                    ₹{creatorSummary.stats.pending_balance_inr.toFixed(0)}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-900 flex items-center justify-center shrink-0">
                  <PencilSimple size={16} weight="duotone" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-950 tracking-tight">
                      Creator Studio
                    </h3>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                      70% UPI
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    Write study guides &amp; earn from verified reads
                  </p>
                </div>
              </div>

              <a
                href={CREATOR_STUDIO_PATH}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition shrink-0 active:scale-[0.98]"
              >
                <span>
                  {creatorSummary?.is_admin ? "Admin Studio" : "Write Guide"}
                </span>
                <ArrowUpRight size={13} weight="bold" />
              </a>
            </div>
          )}
        </section>

        {/* Section Tabs — Single-Row Scrollable Strip on Phone, 5-Col Grid on Desktop */}
        <nav
          aria-label="Profile sections"
          className="bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex flex-nowrap sm:grid sm:grid-cols-5 gap-1.5 min-w-max sm:min-w-0">
            {profileTabs.map((tab) => {
              const TabIcon = tab.Icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2.5 px-3.5 sm:px-2.5 rounded-xl text-xs font-semibold transition cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.98] ${
                    active
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  <TabIcon
                    size={15}
                    weight={active ? "fill" : "duotone"}
                    className={
                      active
                        ? tab.id === "plan"
                          ? "text-amber-300"
                          : "text-blue-300"
                        : tab.id === "plan"
                        ? "text-amber-500"
                        : "text-slate-400"
                    }
                  />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                        active
                          ? "bg-white/15 text-white"
                          : isPremium
                          ? "bg-amber-50 text-amber-800"
                          : "bg-slate-100 text-slate-600"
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
                          : "bg-slate-100 text-slate-600"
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

        {/* TAB 1: PERSONAL DETAILS */}
        {activeTab === "details" && (
          <form
            onSubmit={handleSaveDetails}
            className="bg-white rounded-2xl p-4 sm:p-5 md:p-7 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5"
          >
            <div>
              <h3 className="text-base font-bold text-slate-950">
                Profile Information
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Keep your academic details up to date for personalized
                recommendations
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-slate-900 outline-none focus:border-blue-600 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  maxLength={20}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Display / Contact Email
                </label>
                <input
                  type="email"
                  maxLength={120}
                  value={displayEmail}
                  onChange={(e) => setDisplayEmail(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-slate-900 outline-none focus:border-blue-600 transition"
                />
                <p className="flex items-start gap-1.5 text-[11px] text-slate-400 font-medium mt-1.5">
                  <ShieldCheck
                    size={13}
                    weight="duotone"
                    className="text-emerald-600 shrink-0 mt-0.5"
                  />
                  <span>
                    Login account ({loginEmail}) stays securely linked for
                    Premium access.
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Branch / Stream
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="e.g. B.Tech CSE (RGPV)"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 transition"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  College / University
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="Apne college ya university ka naam likhein"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 transition"
                />
              </div>

              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    About / Study Goal
                  </label>
                  <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                    {bio.length}/{MAX_BIO_CHARS}
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={MAX_BIO_CHARS}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="e.g. Preparing for Semester Exams & GATE"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 resize-none transition"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full sm:w-auto px-6 py-3 sm:py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer active:scale-[0.99]"
              >
                {isSaving ? "Saving..." : "Save Profile Changes"}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: MY PLAN & MEMBERSHIP */}
        {activeTab === "plan" && (
          <section className="bg-white rounded-2xl p-4 sm:p-5 md:p-7 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-950">
                  My Plan &amp; Membership
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  View your active pass validity, usage summary, or upgrade
                  access
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                  isPremium
                    ? "bg-amber-50 text-amber-800 border-amber-200/80"
                    : "bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                <Crown
                  size={13}
                  weight="fill"
                  className={isPremium ? "text-amber-500" : "text-slate-400"}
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

              <div className="lg:col-span-5 bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/75 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Account Usage Summary
                </h4>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60">
                    <span className="text-slate-600 font-medium">
                      Books Used
                    </span>
                    <span className="font-bold text-slate-950 tabular-nums">
                      {data?.summary?.stats?.books_used ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60">
                    <span className="text-slate-600 font-medium">
                      Free Notes Used
                    </span>
                    <span className="font-bold text-slate-950 tabular-nums">
                      {data?.summary?.stats?.free_notes_used ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60">
                    <span className="text-slate-600 font-medium">
                      Unlocked Premium Notes
                    </span>
                    <span className="font-bold text-slate-950 tabular-nums">
                      {data?.summary?.stats?.unlocked_notes_count ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-600 font-medium">
                      Reward Points
                    </span>
                    <span className="font-bold text-amber-700 tabular-nums">
                      {data?.summary?.stats?.points ?? 0} pts
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                  Linked account:{" "}
                  <span className="font-semibold text-slate-700">
                    {loginEmail}
                  </span>
                </p>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: STUDY ACTIVITY, READS & DOWNLOADS */}
        {activeTab === "activity" && (
          <section className="bg-white rounded-2xl p-4 sm:p-5 md:p-7 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-950">
                  Study Activity &amp; Downloads
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Recently opened notes, books, and downloaded PDFs
                </p>
              </div>
              <div className="flex flex-nowrap overflow-x-auto gap-1.5 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "download", label: "Downloads" },
                    { id: "read", label: "Read" },
                    { id: "visit", label: "Visited" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActivityFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      activityFilter === f.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredActivities.length > 0 ? (
              <div className="space-y-2">
                {filteredActivities.map((act) => {
                  const safeUrl = isSafeUrl(act.url) ? act.url : null;
                  return (
                    <div
                      key={act.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 hover:border-slate-300 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                            act.action_type === "download"
                              ? "bg-blue-50 border-blue-100 text-blue-600"
                              : act.action_type === "read"
                              ? "bg-emerald-50 border-emerald-100 text-emerald-600"
                              : "bg-white border-slate-200 text-slate-600"
                          }`}
                        >
                          {act.action_type === "download" ? (
                            <DownloadSimple size={16} weight="duotone" />
                          ) : act.action_type === "read" ? (
                            <BookOpen size={16} weight="duotone" />
                          ) : (
                            <Eye size={16} weight="duotone" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                            {act.title}
                          </h4>
                          <p className="text-[11px] font-medium text-slate-500 capitalize">
                            {act.action_type} · {act.item_kind} · {act.time}
                          </p>
                        </div>
                      </div>
                      {safeUrl && (
                        <button
                          type="button"
                          onClick={() => handleOpenResource(safeUrl)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 text-slate-700 text-xs font-semibold shrink-0 transition cursor-pointer"
                        >
                          Open
                          <ArrowUpRight size={12} weight="bold" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {activityFilter === "all" &&
                (data?.downloads || []).length > 0 ? (
                  (data?.downloads || []).map((dl, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                          <FileText size={16} weight="duotone" />
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                            {dl.title}
                          </h4>
                          <p className="text-[11px] font-medium text-slate-500">
                            {[dl.type || "PDF", dl.size, dl.time]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
                    <ClockCounterClockwise
                      size={24}
                      weight="duotone"
                      className="mx-auto text-slate-400 mb-2"
                    />
                    <p className="text-xs font-semibold text-slate-500">
                      Abhi tak is filter mein koi activity record nahi hui hai.
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: WISHLIST & SAVED */}
        {activeTab === "saved" && (
          <section className="bg-white rounded-2xl p-4 sm:p-5 md:p-7 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSavedSubTab("wishlist")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                    savedSubTab === "wishlist"
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Heart
                    size={14}
                    weight={savedSubTab === "wishlist" ? "fill" : "duotone"}
                  />
                  Wishlist
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                      savedSubTab === "wishlist"
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {wishlistItems.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSavedSubTab("saved")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                    savedSubTab === "saved"
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <BookmarkSimple
                    size={14}
                    weight={savedSubTab === "saved" ? "fill" : "duotone"}
                  />
                  Saved
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                      savedSubTab === "saved"
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {savedItems.length}
                  </span>
                </button>
              </div>
            </div>

            {activeSavedList.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeSavedList.map((item) => {
                  const safeThumb =
                    isSafeImageSrc(item.thumbnail_url) && !brokenThumbs[item.id]
                      ? item.thumbnail_url
                      : null;
                  const safeTarget = isSafeUrl(item.target_url)
                    ? item.target_url
                    : null;

                  return (
                    <article
                      key={item.id}
                      className="bg-slate-50/75 rounded-2xl p-4 border border-slate-200/75 flex flex-col justify-between gap-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-16 rounded-xl bg-white border border-slate-200/80 overflow-hidden shrink-0 flex items-center justify-center">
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
                              size={20}
                              weight="duotone"
                              className="text-slate-400"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="inline-block text-[10px] font-semibold uppercase tracking-wide bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-md">
                            {item.item_kind}
                          </span>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 mt-1.5 line-clamp-2 leading-snug">
                            {item.title}
                          </h4>
                          <p className="text-[10px] text-slate-500 font-medium mt-1 truncate">
                            {item.category || "BodhSetu"} · {item.date}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        {safeTarget && (
                          <button
                            type="button"
                            onClick={() => handleOpenResource(safeTarget)}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                          >
                            Open
                            <ArrowUpRight size={12} weight="bold" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={removingId === item.id}
                          onClick={() => handleRemoveSaved(item)}
                          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-semibold hover:bg-red-600 hover:text-white transition cursor-pointer disabled:opacity-50"
                        >
                          <Trash size={13} weight="bold" />
                          {removingId === item.id ? "..." : "Remove"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                  {savedSubTab === "wishlist" ? (
                    <Heart size={20} weight="duotone" />
                  ) : (
                    <BookmarkSimple size={20} weight="duotone" />
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-500 max-w-sm mx-auto">
                  Is list mein abhi kuch saved nahi hai. Books ya Notes cards par
                  heart ya bookmark icon dabakar yahan save karein.
                </p>
              </div>
            )}
          </section>
        )}

        {/* TAB 5: MY REVIEW */}
        {activeTab === "reviews" && (
          <section className="bg-white rounded-2xl p-4 sm:p-5 md:p-7 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-950">
                  My Rating &amp; Review
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your feedback helps improve notes quality and speed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
              >
                {data?.my_review ? (
                  <>
                    <PencilSimple size={14} weight="bold" />
                    Edit Review
                  </>
                ) : (
                  <>
                    <Star size={14} weight="fill" className="text-amber-400" />
                    Write Review
                  </>
                )}
              </button>
            </div>

            {data?.my_review ? (
              <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/75 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 text-center">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Overall
                    </div>
                    <div className="text-lg font-bold text-slate-950 mt-1 inline-flex items-center gap-1 tabular-nums">
                      {data.my_review.rating}
                      <Star
                        size={15}
                        weight="fill"
                        className="text-amber-400"
                      />
                    </div>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 text-center">
                    <div className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                      <Books
                        size={13}
                        weight="duotone"
                        className="text-blue-600"
                      />
                      Books
                    </div>
                    <div className="text-lg font-bold text-slate-950 mt-1 flex items-center justify-center gap-1 tabular-nums">
                      {data.my_review.books_rating}
                      <Star
                        size={15}
                        weight="fill"
                        className="text-amber-400"
                      />
                    </div>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 text-center">
                    <div className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                      <FileText
                        size={13}
                        weight="duotone"
                        className="text-emerald-600"
                      />
                      Notes
                    </div>
                    <div className="text-lg font-bold text-slate-950 mt-1 flex items-center justify-center gap-1 tabular-nums">
                      {data.my_review.notes_rating}
                      <Star
                        size={15}
                        weight="fill"
                        className="text-amber-400"
                      />
                    </div>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 text-center">
                    <div className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                      <Desktop
                        size={13}
                        weight="duotone"
                        className="text-amber-600"
                      />
                      Website
                    </div>
                    <div className="text-lg font-bold text-slate-950 mt-1 flex items-center justify-center gap-1 tabular-nums">
                      {data.my_review.website_rating}
                      <Star
                        size={15}
                        weight="fill"
                        className="text-amber-400"
                      />
                    </div>
                  </div>
                </div>

                {reviewTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {reviewTags.map((t, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded-md"
                      >
                        <Check size={11} weight="bold" />
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {data.my_review.feedback && (
                  <p className="text-sm text-slate-700 font-medium leading-relaxed">
                    &ldquo;{data.my_review.feedback}&rdquo;
                  </p>
                )}

                <p className="text-[11px] text-slate-400 font-medium tabular-nums">
                  Last updated: {data.my_review.updated_at}
                </p>
              </div>
            ) : (
              <div className="text-center py-10 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-amber-500 flex items-center justify-center mx-auto mb-2.5">
                  <Star size={20} weight="duotone" />
                </div>
                <p className="text-xs font-semibold text-slate-500">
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
        onSubmitted={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}