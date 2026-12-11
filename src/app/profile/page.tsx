"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PremiumMembershipCard from "../../components/PremiumMembershipCard";
import { ReviewModal } from "../../components/ReviewFeedbackSystem";
import { toggleSavedItem } from "../../utils/pendingAction";

const API_BASE = "https://bodhsetu-backend.onrender.com";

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
    downloads: any[];
    activity_counts: {
        visits: number;
        reads: number;
        downloads: number;
    };
    activities: ActivityItem[];
    }

    export default function FullProfilePage() {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [loginEmail, setLoginEmail] = useState<string | null>(null);
    const [data, setData] = useState<FullProfileData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<
        "details" | "activity" | "saved" | "reviews"
    >("details");
    const [savedSubTab, setSavedSubTab] = useState<"wishlist" | "saved">("wishlist");
    const [activityFilter, setActivityFilter] = useState<
        "all" | "download" | "read" | "visit"
    >("all");

    // Edit form states
const [name, setName] = useState("");
const [displayEmail, setDisplayEmail] = useState("");
const [mobile, setMobile] = useState("");
const [college, setCollege] = useState("");
const [branch, setBranch] = useState("");
const [bio, setBio] = useState("");
const [avatar, setAvatar] = useState<string | null>(null);
const [isSaving, setIsSaving] = useState(false);
const [saveMsg, setSaveMsg] = useState<string | null>(null);

const [showReviewModal, setShowReviewModal] = useState(false);
const [refreshKey, setRefreshKey] = useState(0);

const loadFullProfile = async (email: string) => {
    try {
        const res = await fetch(
            `${API_BASE}/api/profile/full?email=${encodeURIComponent(email)}`
        );
        if (!res.ok) return;
        const json: FullProfileData = await res.json();
        setData(json);
        setName(json.profile.name || "");
        setDisplayEmail(json.profile.display_email || email);
        setMobile(json.profile.mobile || "");
        setCollege(json.profile.college || "");
        setBranch(json.profile.branch || "");
        setBio(json.profile.bio || "");
        setAvatar(json.profile.profile_image || null);
        } catch {
        // ignore
        } finally {
        setIsLoading(false);
        }
    };

    useEffect(() => {
        const savedEmail = localStorage.getItem("bodhsetu_user_email");
        if (!savedEmail) {
        router.replace("/?login=1");
        return;
        }
        setLoginEmail(savedEmail);
        loadFullProfile(savedEmail);
    }, [router, refreshKey]);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !loginEmail) return;
        const formData = new FormData();
        formData.append("file", file);
        formData.append("email", loginEmail);
        try {
        const res = await fetch(`${API_BASE}/api/upload-profile/`, {
            method: "POST",
            body: formData,
        });
        const json = await res.json();
        if (json.image_url) {
            setAvatar(json.image_url);
            setSaveMsg("Profile photo updated! ✅");
            setTimeout(() => setSaveMsg(null), 2500);
        }
        } catch {
        alert("Photo upload failed.");
        }
    };

    const handleSaveDetails = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!loginEmail) return;
        setIsSaving(true);
        setSaveMsg(null);
        try {
        const res = await fetch(`${API_BASE}/api/profile/update`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
            email: loginEmail,
            name: name.trim(),
            display_email: displayEmail.trim(),
            mobile: mobile.trim(),
            college: college.trim(),
            branch: branch.trim(),
            bio: bio.trim(),
            }),
        });
        const json = await res.json();
        if (res.ok) {
            if (name.trim()) {
            localStorage.setItem("bodhsetu_user_name", name.trim());
            }
            setSaveMsg("Profile details saved to database! ✅");
            setRefreshKey((k) => k + 1);
        } else {
            alert(json.detail || "Could not update profile.");
        }
        } catch {
        alert("Network error while saving profile.");
        } finally {
        setIsSaving(false);
        }
    };

    const handleRemoveSaved = async (item: SavedItem) => {
        await toggleSavedItem({
        list_type: item.list_type,
        item_kind: item.item_kind,
        item_id: item.item_id,
        title: item.title,
        category: item.category,
        thumbnail_url: item.thumbnail_url,
        target_url: item.target_url,
        });
        setRefreshKey((k) => k + 1);
    };

    if (isLoading) {
        return (
        <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-700" />
        </div>
        );
    }

    const activeSavedList =
        savedSubTab === "wishlist" ? data?.wishlist || [] : data?.saved || [];

    const filteredActivities = (data?.activities || []).filter((a) =>
        activityFilter === "all" ? true : a.action_type === activityFilter
    );

    return (
        <div className="min-h-screen bg-[#F4F7FE] p-4 md:p-8 font-sans text-gray-900">
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Top Bar */}
            <div className="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
                <button
                type="button"
                onClick={() => router.push("/")}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-purple-100 hover:text-purple-700 flex items-center justify-center font-bold text-gray-700 transition cursor-pointer"
                >
                ←
                </button>
                <div>
                <h1 className="text-lg md:text-2xl font-extrabold text-gray-900 leading-tight">
                    My Profile
                </h1>
                <p className="text-xs text-gray-500 font-medium">
                    Account settings, VIP telemetry, study history &amp; saved library
                </p>
                </div>
            </div>

            <button
                type="button"
                onClick={() => router.push("/")}
                className="px-4 py-2 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-700 hover:text-white text-xs font-extrabold transition cursor-pointer"
            >
                Dashboard →
            </button>
            </div>

            {/* Hero Header + Full VIP Card */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white rounded-3xl p-5 md:p-6 shadow-sm border border-gray-100 flex flex-col justify-between gap-5">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                <div className="relative shrink-0">
                    <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handlePhotoUpload}
                    className="hidden"
                    />
                    <div
                    onClick={() => fileInputRef.current?.click()}
                    className="w-20 h-20 rounded-full bg-[#7638ff] text-white text-3xl font-extrabold flex items-center justify-center overflow-hidden shadow-md cursor-pointer ring-4 ring-purple-50"
                    >
                    {avatar ? (
                        <img
                        src={avatar}
                        alt={name}
                        className="w-full h-full object-cover"
                        />
                    ) : (
                        (name || "S").charAt(0).toUpperCase()
                    )}
                    </div>
                    <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Change Photo"
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center shadow cursor-pointer"
                    >
                    📷
                    </button>
                </div>

                <div className="flex-1 text-center sm:text-left min-w-0">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                    <h2 className="text-xl font-extrabold text-gray-900 truncate">
                        {name || "BodhSetu Student"}
                    </h2>
                    <span className="bg-indigo-50 text-indigo-700 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                        {data?.summary.plan_name || "Free Student Plan"}
                    </span>
                    </div>
                    <p className="text-xs font-bold text-gray-500 truncate">
                    ✉️ {displayEmail || loginEmail}
                    </p>
                    {mobile && (
                    <p className="text-xs font-bold text-gray-500 mt-0.5">
                        📱 {mobile}
                    </p>
                    )}
                    {(college || branch) && (
                    <p className="text-xs font-semibold text-purple-700 mt-1">
                        🎓 {[branch, college].filter(Boolean).join(" • ")}
                    </p>
                    )}
                </div>
                </div>

                {/* Live Stats Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-50 rounded-2xl p-3 text-center border border-slate-100">
                    <div className="text-lg font-black text-purple-700">
                    {data?.activity_counts.downloads ?? 0}
                    </div>
                    <div className="text-[10px] font-bold text-gray-500">
                    Downloads
                    </div>
                </div>
                <div className="bg-slate-50 rounded-2xl p-3 text-center border border-slate-100">
                    <div className="text-lg font-black text-indigo-700">
                    {data?.activity_counts.reads ?? 0}
                    </div>
                    <div className="text-[10px] font-bold text-gray-500">
                    PDFs Read
                    </div>
                </div>
                <div className="bg-slate-50 rounded-2xl p-3 text-center border border-slate-100">
                    <div className="text-lg font-black text-rose-600">
                    {(data?.wishlist.length ?? 0) + (data?.saved.length ?? 0)}
                    </div>
                    <div className="text-[10px] font-bold text-gray-500">
                    Wishlist &amp; Saved
                    </div>
                </div>
                <div className="bg-slate-50 rounded-2xl p-3 text-center border border-slate-100">
                    <div className="text-lg font-black text-amber-600">
                    {data?.summary.stats.points ?? 0}
                    </div>
                    <div className="text-[10px] font-bold text-gray-500">
                    Reward Points
                    </div>
                </div>
                </div>
            </div>

            {/* Full Un-squished Live VIP Card */}
            <PremiumMembershipCard
                userEmail={loginEmail}
                subscriptionPlan={data?.summary.plan_name || "Free User"}
                refreshKey={refreshKey}
                onUpgradeClick={() => router.push("/")}
            />
            </div>

            {/* Section Tabs */}
            <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl shadow-sm border border-gray-100">
            {[
                { id: "details", label: "👤 Personal Details" },
                { id: "activity", label: "📊 Study History & Downloads" },
                { id: "saved", label: "❤️ Wishlist & Saved" },
                { id: "reviews", label: "⭐ My Review" },
            ].map((tab) => (
                <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    activeTab === tab.id
                    ? "bg-purple-700 text-white shadow-sm"
                    : "text-gray-600 hover:bg-purple-50 hover:text-purple-700"
                }`}
                >
                {tab.label}
                </button>
            ))}
            </div>

            {/* TAB 1: PERSONAL DETAILS */}
            {activeTab === "details" && (
            <form
                onSubmit={handleSaveDetails}
                className="bg-white rounded-3xl p-5 md:p-7 shadow-sm border border-gray-100 space-y-4"
            >
                <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-gray-900">
                    Edit Profile Information
                </h3>
                {saveMsg && (
                    <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                    {saveMsg}
                    </span>
                )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                    Full Name
                    </label>
                    <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                    Mobile Number
                    </label>
                    <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                    Display / Contact Email
                    </label>
                    <input
                    type="email"
                    value={displayEmail}
                    onChange={(e) => setDisplayEmail(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                    />
                    <p className="text-[10px] text-gray-400 font-semibold mt-1">
                    Google Login Account ({loginEmail}) stays securely linked for Premium access.
                    </p>
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                    Branch / Stream
                    </label>
                    <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="e.g. B.Tech CSE (RGPV)"
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                    College / University
                    </label>
                    <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="Apne college ka naam likhein"
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                    About / Study Goal
                    </label>
                    <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="e.g. Preparing for Semester Exams & GATE"
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500 resize-none"
                    />
                </div>
                </div>

                <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-extrabold text-sm shadow-md transition cursor-pointer"
                >
                {isSaving ? "Saving..." : "Save Profile Changes"}
                </button>
            </form>
            )}

            {/* TAB 2: STUDY ACTIVITY, READS & DOWNLOADS */}
            {activeTab === "activity" && (
            <div className="bg-white rounded-3xl p-5 md:p-7 shadow-sm border border-gray-100 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-extrabold text-gray-900">
                    Reading, Visits &amp; Download History
                </h3>
                <div className="flex gap-1.5">
                    {[
                    { id: "all", label: "All" },
                    { id: "download", label: "Downloads" },
                    { id: "read", label: "Read" },
                    { id: "visit", label: "Visited" },
                    ].map((f) => (
                    <button
                        key={f.id}
                        type="button"
                        onClick={() => setActivityFilter(f.id as any)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        activityFilter === f.id
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                    >
                    {f.label}
                    </button>
                    ))}
                </div>
                </div>

                {filteredActivities.length > 0 ? (
                <div className="space-y-2">
                    {filteredActivities.map((act) => (
                    <div
                        key={act.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-base shrink-0">
                            {act.action_type === "download"
                            ? "⬇️"
                            : act.action_type === "read"
                            ? "📖"
                            : "👀"}
                        </span>
                        <div className="min-w-0">
                            <h4 className="text-xs font-extrabold text-gray-900 truncate">
                            {act.title}
                            </h4>
                            <p className="text-[10px] font-bold text-gray-500 uppercase">
                            {act.action_type} • {act.item_kind} • {act.time}
                            </p>
                        </div>
                        </div>
                        {act.url && (
                        <a
                            href={act.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white text-[11px] font-extrabold shrink-0 transition"
                        >
                            Open ↗
                        </a>
                        )}
                    </div>
                    ))}
                </div>
                ) : (
                <div className="space-y-2">
                    {(data?.downloads || []).length > 0 ? (
                    (data?.downloads || []).map((dl: any, idx: number) => (
                        <div
                        key={idx}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100"
                        >
                        <div className="min-w-0">
                            <h4 className="text-xs font-extrabold text-gray-900 truncate">
                            📄 {dl.title}
                            </h4>
                            <p className="text-[10px] font-bold text-gray-500">
                            {dl.type || "PDF"} • {dl.size || ""} • {dl.time || ""}
                            </p>
                        </div>
                        </div>
                    ))
                    ) : (
                    <p className="text-xs text-gray-400 font-bold text-center py-8">
                        Abhi tak koi activity record nahi hui hai.
                    </p>
                    )}
                </div>
                )}
            </div>
            )}

            {/* TAB 3: WISHLIST & SAVED */}
            {activeTab === "saved" && (
            <div className="bg-white rounded-3xl p-5 md:p-7 shadow-sm border border-gray-100 space-y-5">
                <div className="flex items-center justify-between gap-3">
                <div className="flex gap-2">
                    <button
                    type="button"
                    onClick={() => setSavedSubTab("wishlist")}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                        savedSubTab === "wishlist"
                        ? "bg-rose-600 text-white"
                        : "bg-slate-100 text-gray-600"
                    }`}
                    >
                    ❤️ Wishlist ({data?.wishlist.length ?? 0})
                    </button>
                    <button
                    type="button"
                    onClick={() => setSavedSubTab("saved")}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                        savedSubTab === "saved"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-gray-600"
                    }`}
                    >
                    🔖 Saved ({data?.saved.length ?? 0})
                    </button>
                </div>
                </div>

                {activeSavedList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {activeSavedList.map((item) => (
                    <div
                        key={item.id}
                        className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col justify-between gap-3"
                    >
                        <div>
                        <span className="text-[10px] font-extrabold uppercase bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md">
                            {item.item_kind}
                        </span>
                        <h4 className="text-sm font-extrabold text-gray-900 mt-2 line-clamp-2">
                            {item.title}
                        </h4>
                        <p className="text-[10px] text-gray-500 font-semibold mt-1">
                            {item.category || "BodhSetu"} • Saved {item.date}
                        </p>
                        </div>
                        <div className="flex gap-2">
                        {item.target_url && (
                            <a
                            href={item.target_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 text-center py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition"
                            >
                            Open ↗
                            </a>
                        )}
                        <button
                            type="button"
                            onClick={() => handleRemoveSaved(item)}
                            className="px-3 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 transition cursor-pointer"
                        >
                            Remove
                        </button>
                        </div>
                    </div>
                    ))}
                </div>
                ) : (
                <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-gray-200">
                    <p className="text-xs font-bold text-gray-500">
                    Is list mein abhi kuch bhi saved nahi hai. Books ya Notes card par ❤️ / 🔖 click karke yahan save kar sakte ho.
                    </p>
                </div>
                )}
            </div>
            )}

            {/* TAB 4: MY REVIEW */}
            {activeTab === "reviews" && (
            <div className="bg-white rounded-3xl p-5 md:p-7 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-gray-900">
                    My Submitted Rating &amp; Review
                </h3>
                <button
                    type="button"
                    onClick={() => setShowReviewModal(true)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-extrabold hover:bg-indigo-700 transition cursor-pointer"
                >
                    {data?.my_review ? "✏️ Edit Review" : "⭐ Write Review"}
                </button>
                </div>

                {data?.my_review ? (
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                        <div className="text-[10px] font-bold text-gray-500">Overall</div>
                        <div className="text-lg font-black text-amber-500">
                        {data.my_review.rating} ★
                        </div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                        <div className="text-[10px] font-bold text-gray-500">📚 Books</div>
                        <div className="text-lg font-black text-indigo-700">
                        {data.my_review.books_rating} ★
                        </div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                        <div className="text-[10px] font-bold text-gray-500">📝 Notes</div>
                        <div className="text-lg font-black text-purple-700">
                        {data.my_review.notes_rating} ★
                        </div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                        <div className="text-[10px] font-bold text-gray-500">⚡ Website</div>
                        <div className="text-lg font-black text-emerald-700">
                        {data.my_review.website_rating} ★
                        </div>
                    </div>
                    </div>

                    {data.my_review.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {data.my_review.tags.map((t, i) => (
                        <span
                            key={i}
                            className="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full"
                        >
                            ✓ {t}
                        </span>
                        ))}
                    </div>
                    )}

                    {data.my_review.feedback && (
                    <p className="text-sm text-gray-700 font-medium leading-relaxed">
                        &ldquo;{data.my_review.feedback}&rdquo;
                    </p>
                    )}
                    <p className="text-[11px] text-gray-400 font-bold">
                    Last Updated: {data.my_review.updated_at}
                    </p>
                </div>
                ) : (
                <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-gray-200">
                    <p className="text-xs font-bold text-gray-500">
                    Aapne abhi tak BodhSetu ko rate nahi kiya hai. +20 Reward Points paane ke liye apna review dein!
                    </p>
                </div>
                )}
            </div>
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