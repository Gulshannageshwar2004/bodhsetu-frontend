"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowsClockwise,
  BookOpen,
  Books,
  CalendarBlank,
  Camera,
  CaretRight,
  ChartBar,
  Check,
  CheckCircle,
  ClipboardText,
  ClockCounterClockwise,
  CloudArrowUp,
  Crown,
  DownloadSimple,
  Eye,
  EyeSlash,
  FilePdf,
  FileText,
  FolderOpen,
  GearSix,
  Globe,
  House,
  Image as ImageIcon,
  Key,
  Lightning,
  List,
  LockSimple,
  MagnifyingGlass,
  Moon,
  Notebook,
  PencilSimple,
  Plus,
  ShieldCheck,
  SignOut,
  Stack,
  Star,
  Sun,
  Trash,
  UploadSimple,
  User,
  Users,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import AdminAnalyticsView from "../../components/AdminAnalyticsView";
import AdminReviewsPanel from "../../components/AdminReviewsPanel";
import AdminTeamMembersPanel from "../../components/AdminTeamMembersPanel";
import AdminTopicsPanel, { AdminTopicsStats } from "../../components/AdminTopicsPanel";
import BranchMultiSelect from "../../components/BranchMultiSelect";
import UploadProgressBar from "../../components/UploadProgressBar";
import { uploadWithProgress, UploadProgressState } from "../../utils/uploadWithProgress";

const API_BASE = "https://api.bodhsetu.in";
const ADMIN_TOKEN_KEY = "bodhsetu_admin_token";
const ADMIN_PROFILE_KEY = "bodhsetu_admin_profile";
const ADMIN_THEME_KEY = "bodhsetu_admin_theme";

type IconComponent = typeof House;

const BRANCHES = [
  { slug: "cse", label: "CSE" },
  { slug: "cse-ds", label: "CSE-DS" },
  { slug: "cse-aiml", label: "CSE-AIML" },
  { slug: "it", label: "IT" },
  { slug: "ece", label: "ECE" },
  { slug: "me", label: "ME" },
  { slug: "ce", label: "CE" },
  { slug: "ee", label: "EE" },
];

const EXTRA_COURSE_GROUPS: {
  group: string;
  allToken: string;
  branches: { slug: string; label: string }[];
}[] = [
  {
    group: "Polytechnic (Diploma)",
    allToken: "poly-all",
    branches: [
      { slug: "poly-cse", label: "Diploma CSE" },
      { slug: "poly-me", label: "Diploma ME" },
      { slug: "poly-ce", label: "Diploma CE" },
      { slug: "poly-ee", label: "Diploma EE" },
      { slug: "poly-ece", label: "Diploma ECE" },
      { slug: "poly-it", label: "Diploma IT" },
    ],
  },
  {
    group: "Pharmacy",
    allToken: "pharmacy-all",
    branches: [
      { slug: "b-pharm", label: "B.Pharm" },
      { slug: "d-pharm", label: "D.Pharm" },
      { slug: "m-pharm", label: "M.Pharm" },
      { slug: "pharmaceutics", label: "Pharmaceutics" },
      { slug: "pharmacology", label: "Pharmacology" },
      { slug: "pharm-chem", label: "Pharm. Chemistry" },
    ],
  },
  {
    group: "MBA",
    allToken: "mba-all",
    branches: [
      { slug: "mba-core", label: "MBA Core" },
      { slug: "mba-marketing", label: "MBA Marketing" },
      { slug: "mba-finance", label: "MBA Finance" },
      { slug: "mba-hr", label: "MBA HR" },
      { slug: "mba-operations", label: "MBA Operations" },
      { slug: "mba-analytics", label: "MBA Analytics" },
    ],
  },
  {
    group: "M.Tech",
    allToken: "mtech-all",
    branches: [
      { slug: "mtech-cse", label: "M.Tech CSE" },
      { slug: "mtech-ds-ai", label: "M.Tech DS & AI" },
      { slug: "mtech-vlsi", label: "M.Tech VLSI" },
      { slug: "mtech-me", label: "M.Tech ME" },
      { slug: "mtech-ce", label: "M.Tech CE" },
      { slug: "mtech-ee", label: "M.Tech EE" },
    ],
  },
  {
    group: "Nursing",
    allToken: "nursing-all",
    branches: [
      { slug: "bsc-nursing", label: "B.Sc Nursing" },
      { slug: "gnm-nursing", label: "GNM Nursing" },
      { slug: "anm-nursing", label: "ANM Nursing" },
      { slug: "pb-bsc-nursing", label: "Post Basic B.Sc" },
      { slug: "msc-nursing", label: "M.Sc Nursing" },
    ],
  },
];

const ALL_BRANCH_SLUGS = BRANCHES.map((b) => b.slug);
const EXTRA_BRANCH_LIST = EXTRA_COURSE_GROUPS.flatMap((g) => g.branches);

const DEGREE_ALL_TOKEN_MAP: Record<string, string> = Object.fromEntries(
  EXTRA_COURSE_GROUPS.flatMap((g) => g.branches.map((b) => [b.slug, g.allToken]))
);

const BRANCH_LABEL_MAP: Record<string, string> = Object.fromEntries([
  ...BRANCHES.map((b) => [b.slug, b.label]),
  ...EXTRA_BRANCH_LIST.map((b) => [b.slug, b.label]),
  ["poly-all", "All Polytechnic"],
  ["pharmacy-all", "All Pharmacy"],
  ["mba-all", "All MBA"],
  ["mtech-all", "All M.Tech"],
  ["nursing-all", "All Nursing"],
]);

const BOOK_CATEGORIES = [
  "Psychology",
  "Self Growth",
  "Finance",
  "Love & Relationships",
  "Hindi Novels",
  "English Novels",
  "Short Stories",
  "Spirituality & Philosophy",
  "Biography",
  "Mystery & Thriller",
  "Poetry & Shayari",
  "History & Mythology",
];

const MP_COLLEGES = [
  { id: "rgpv-bhopal", name: "RGPV Bhopal (All Affiliated)" },
  { id: "uit-rgpv", name: "UIT RGPV, Bhopal" },
  { id: "soit-rgpv", name: "SOIT RGPV, Bhopal" },
  { id: "manit-bhopal", name: "MANIT Bhopal" },
  { id: "iit-indore", name: "IIT Indore" },
  { id: "sgsits-indore", name: "SGSITS Indore" },
  { id: "iet-davv", name: "IET DAVV, Indore" },
  { id: "mits-gwalior", name: "MITS Gwalior" },
  { id: "jec-jabalpur", name: "JEC Jabalpur" },
  { id: "medicaps-indore", name: "Medi-Caps Indore" },
  { id: "bu-bhopal", name: "Barkatullah University" },
  { id: "davv-indore", name: "DAVV Indore" },
];

const SEMESTERS = ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5", "Sem 6", "Sem 7", "Sem 8"];

type StaffRole = "admin" | "pyq_uploader";

type AdminTab =
  | "dashboard"
  | "books"
  | "notes"
  | "pyqs"
  | "topics"
  | "users"
  | "members"
  | "reviews"
  | "analytics"
  | "settings";

type ConfirmModalState =
  | { kind: "delete_book"; id: number; title: string }
  | { kind: "delete_note"; id: number; title: string }
  | { kind: "delete_pyq"; id: number; title: string }
  | { kind: "toggle_premium"; email: string; currentlyPremium: boolean };

function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

function isSafeImageSrc(src?: string | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//")) ||
    trimmed.startsWith("data:image/")
  );
}

function isPdfFile(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function parseBranchTokens(raw?: string | null): string[] {
  const cleaned = String(raw || "").trim().toLowerCase();
  if (!cleaned) return [];
  if (cleaned === "all" || cleaned === "all-branches" || cleaned === "all_branches") {
    return [...ALL_BRANCH_SLUGS];
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of cleaned.split(",")) {
    const slug = part.trim();
    if (slug && !seen.has(slug)) {
      seen.add(slug);
      out.push(slug);
    }
  }
  return out;
}

function matchesBranchFilter(storedRaw?: string | null, targetRaw?: string | null): boolean {
  const target = String(targetRaw || "").trim().toLowerCase();
  if (!target || target === "all") return true;

  const stored = String(storedRaw || "").trim().toLowerCase();
  if (!stored) return false;

  const expectedGroupAll = DEGREE_ALL_TOKEN_MAP[target] || "all";
  if (expectedGroupAll === "all") {
    if (stored === "all" || stored === "all-branches" || stored === "all_branches") return true;
  } else if (stored === expectedGroupAll) {
    return true;
  }

  const tokens = parseBranchTokens(stored);
  return tokens.includes(target) || tokens.includes(expectedGroupAll);
}

function formatBranchBadge(raw?: string | null): string {
  const cleaned = String(raw || "").trim().toLowerCase();
  if (!cleaned) return "-";
  if (cleaned === "all" || cleaned === "all-branches" || cleaned === "all_branches") {
    return "All B.Tech (1st Yr)";
  }
  if (BRANCH_LABEL_MAP[cleaned]) return BRANCH_LABEL_MAP[cleaned];

  const tokens = parseBranchTokens(cleaned);
  const allBtechSet = new Set(ALL_BRANCH_SLUGS);
  if (tokens.length === ALL_BRANCH_SLUGS.length && tokens.every((t) => allBtechSet.has(t))) {
    return "All B.Tech (1st Yr)";
  }
  if (tokens.length === 1) return BRANCH_LABEL_MAP[tokens[0]] || tokens[0].toUpperCase();
  if (tokens.length === 2) {
    return `${BRANCH_LABEL_MAP[tokens[0]] || tokens[0].toUpperCase()} & ${
      BRANCH_LABEL_MAP[tokens[1]] || tokens[1].toUpperCase()
    }`;
  }
  return `${BRANCH_LABEL_MAP[tokens[0]] || tokens[0].toUpperCase()} +${tokens.length - 1}`;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Obsidian Gray + Teal Theme State
  const [adminTheme, setAdminTheme] = useState<"dark" | "light">("dark");
  const [selectedStudentEmail, setSelectedStudentEmail] = useState<string | null>(null);
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "degraded">("checking");
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const [justSynced, setJustSynced] = useState(false);

  // Dedicated Staff Auth State (Super Admin or PYQ Uploader Member)
  const [authChecking, setAuthChecking] = useState(true);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [staffRole, setStaffRole] = useState<StaffRole>("admin");
  const [staffDisplayName, setStaffDisplayName] = useState<string>("");

  const isSuperAdmin = staffRole === "admin";
  const isDark = adminTheme === "dark";

  // Admin Profile State (Customizable Name & Photo for Super Admin)
  const [adminName, setAdminName] = useState("Gulshan Kumar Nageshwar");
  const [adminAvatar, setAdminAvatar] = useState<string>("");

  // Login Form State
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Layout & Navigation
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  // Real Live Data States
  const [overview, setOverview] = useState({
    total_users: 0,
    premium_users: 0,
    total_downloads: 0,
    single_note_unlocks: 0,
    total_books: 0,
    total_notes: 0,
    free_notes: 0,
    premium_notes: 0,
    total_pyqs: 0,
  });
  const [books, setBooks] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [pyqs, setPyqs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [membersCount, setMembersCount] = useState<number>(0);
  const [reviewsCount, setReviewsCount] = useState<number>(0);
  const [topicsStats, setTopicsStats] = useState<AdminTopicsStats>({
    pending: 0,
    published: 0,
    total: 0,
    creators: 0,
    pendingPayoutInr: 0,
  });
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Tab Filters
  const [bookSearch, setBookSearch] = useState("");
  const [noteBranchFilter, setNoteBranchFilter] = useState("all");
  const [noteTypeFilter, setNoteTypeFilter] = useState("all");
  const [noteSearch, setNoteSearch] = useState("");
  const [pyqCollegeFilter, setPyqCollegeFilter] = useState("all");
  const [pyqBranchFilter, setPyqBranchFilter] = useState("all");
  const [pyqSearch, setPyqSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userPlanFilter, setUserPlanFilter] = useState<"all" | "premium" | "free">("all");
  const [togglingEmail, setTogglingEmail] = useState<string | null>(null);

  // Unified In-App Confirmation Modal State
  const [confirmState, setConfirmState] = useState<ConfirmModalState | null>(null);
  const [isConfirmingAction, setIsConfirmingAction] = useState(false);

  // Book Upload / Edit Modal
  const [showBookModal, setShowBookModal] = useState(false);
  const [editingBook, setEditingBook] = useState<any | null>(null);
  const [bookTitle, setBookTitle] = useState("");
  const [bookCategory, setBookCategory] = useState(BOOK_CATEGORIES[0]);
  const [bookThumbUrl, setBookThumbUrl] = useState("");
  const [bookAuthor, setBookAuthor] = useState("");
  const [bookDescription, setBookDescription] = useState("");
  const [bookThumbFile, setBookThumbFile] = useState<File | null>(null);
  const [bookPdfFile, setBookPdfFile] = useState<File | null>(null);
  const [savingBook, setSavingBook] = useState(false);

  // Branch Note Upload / Edit Modal
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<any | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBranch, setNoteBranch] = useState("cse");
  const [noteType, setNoteType] = useState<"free" | "premium">("premium");
  const [notePages, setNotePages] = useState("120");
  const [notePrice, setNotePrice] = useState("19");
  const [noteThumbUrl, setNoteThumbUrl] = useState("");
  const [noteThumbFile, setNoteThumbFile] = useState<File | null>(null);
  const [notePdfFile, setNotePdfFile] = useState<File | null>(null);
  const [savingNote, setSavingNote] = useState(false);

  // PYQ Upload / Edit Modal
  const [showPyqModal, setShowPyqModal] = useState(false);
  const [editingPyq, setEditingPyq] = useState<any | null>(null);
  const [pyqTitle, setPyqTitle] = useState("");
  const [pyqCollege, setPyqCollege] = useState("rgpv-bhopal");
  const [pyqBranch, setPyqBranch] = useState("CSE");
  const [pyqSemester, setPyqSemester] = useState("Sem 1");
  const [pyqExamYear, setPyqExamYear] = useState("");
  const [pyqSubjectCode, setPyqSubjectCode] = useState("");
  const [pyqPdfFile, setPyqPdfFile] = useState<File | null>(null);
  const [savingPyq, setSavingPyq] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  // Load Saved Theme Preference
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(ADMIN_THEME_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        setAdminTheme(savedTheme);
      }
    } catch {}
  }, []);

  const setThemeMode = (mode: "dark" | "light") => {
    setAdminTheme(mode);
    try {
      localStorage.setItem(ADMIN_THEME_KEY, mode);
    } catch {}
  };

  // Clear all session state cleanly
  const clearSessionState = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken(null);
    setAdminEmail("");
    setStaffRole("admin");
    setStaffDisplayName("");
    setActiveTab("dashboard");
    setBooks([]);
    setNotes([]);
    setPyqs([]);
    setUsers([]);
    setMembersCount(0);
    setReviewsCount(0);
    setLastSyncedAt("");
    setTopicsStats({
      pending: 0,
      published: 0,
      total: 0,
      creators: 0,
      pendingPayoutInr: 0,
    });
    setSelectedStudentEmail(null);
    setConfirmState(null);
    setShowBookModal(false);
    setShowNoteModal(false);
    setShowPyqModal(false);
  }, []);

  // Ctrl+K or "/" Global Search & Escape to Close Overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "/" && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setGlobalSearch("");
        setMobileMenuOpen(false);
        setSelectedStudentEmail(null);
        if (!isConfirmingAction) setConfirmState(null);
        if (!savingBook) setShowBookModal(false);
        if (!savingNote) setShowNoteModal(false);
        if (!savingPyq) setShowPyqModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [savingBook, savingNote, savingPyq, isConfirmingAction]);

  // Load saved Admin Profile (Name + Photo)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(ADMIN_PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name) setAdminName(parsed.name);
        if (parsed.avatar && isSafeImageSrc(parsed.avatar)) setAdminAvatar(parsed.avatar);
      }
    } catch {}
  }, []);

  // 1. Verify Dedicated Staff Token (Admin OR PYQ Uploader)
  useEffect(() => {
    const savedAdminToken = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!savedAdminToken) {
      setAuthChecking(false);
      return;
    }

    fetch(`${API_BASE}/api/admin/me`, {
      headers: { Authorization: `Bearer ${savedAdminToken}` },
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.email) {
          const role: StaffRole = data.role === "admin" ? "admin" : "pyq_uploader";
          setStaffRole(role);
          setAdminToken(savedAdminToken);
          setAdminEmail(data.email);
          setStaffDisplayName(data.name || data.email);
          if (role !== "admin") {
            setActiveTab("pyqs");
          }
        } else {
          localStorage.removeItem(ADMIN_TOKEN_KEY);
        }
      })
      .catch(() => localStorage.removeItem(ADMIN_TOKEN_KEY))
      .finally(() => setAuthChecking(false));
  }, []);

  // Staff Login Handler (Main Admin + PYQ Team Members)
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.authenticated && data?.token) {
        const role: StaffRole = data.role === "admin" ? "admin" : "pyq_uploader";
        localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
        setStaffRole(role);
        setAdminEmail(data.email || loginEmail.trim());
        setStaffDisplayName(data.name || data.email || loginEmail.trim());
        setActiveTab(role === "admin" ? "dashboard" : "pyqs");
        setAdminToken(data.token);
        setLoginPassword("");
        toast.success(role === "admin" ? "Signed in to Admin Console." : "Signed in as PYQ Uploader.");
      } else {
        setLoginError(data?.detail || data?.error || "Galat Email ya Password!");
      }
    } catch {
      setLoginError("Server se connect nahi ho paya. 10 sec baad dobara try karein.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAdminLogout = () => {
    clearSessionState();
    setLoginPassword("");
    setLoginError("");
    toast.success("Signed out safely.");
  };

  // Background Topics Badge Sync (non-blocking, dual-token safe)
  const syncTopicsSummary = useCallback(async (token: string) => {
    const fetchWithFallback = async (path: string) => {
      let res = await fetch(`${API_BASE}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }).catch(() => null);
      if (res && (res.status === 401 || res.status === 403)) {
        let oauthTok: string | null = null;
        try {
          oauthTok = localStorage.getItem("bodhsetu_auth_token");
        } catch {
          oauthTok = null;
        }
        if (oauthTok && oauthTok !== token) {
          res = await fetch(`${API_BASE}${path}`, {
            headers: { Authorization: `Bearer ${oauthTok}` },
            cache: "no-store",
          }).catch(() => null);
        }
      }
      return res;
    };

    try {
      const [queueRes, allRes, creatorsRes, payoutsRes] = await Promise.all([
        fetchWithFallback("/api/admin/articles/review-queue"),
        fetchWithFallback("/api/admin/articles/all?limit=150"),
        fetchWithFallback("/api/admin/creators/list"),
        fetchWithFallback("/api/admin/payouts/pending"),
      ]);

      if (!queueRes?.ok && !allRes?.ok) return;

      const [qData, aData, cData, pData] = await Promise.all([
        queueRes?.ok ? queueRes.json().catch(() => null) : Promise.resolve(null),
        allRes?.ok ? allRes.json().catch(() => null) : Promise.resolve(null),
        creatorsRes?.ok ? creatorsRes.json().catch(() => null) : Promise.resolve(null),
        payoutsRes?.ok ? payoutsRes.json().catch(() => null) : Promise.resolve(null),
      ]);

      const queueArr = Array.isArray(qData?.queue) ? qData.queue : [];
      const allArr = Array.isArray(aData?.articles) ? aData.articles : [];
      const creatorsArr = Array.isArray(cData?.creators) ? cData.creators : [];
      const payoutsArr = Array.isArray(pData?.pending_payouts) ? pData.pending_payouts : [];

      setTopicsStats({
        pending: queueArr.length,
        published: allArr.filter((g: any) => g.status === "published").length,
        total: allArr.length,
        creators: creatorsArr.length,
        pendingPayoutInr: payoutsArr.reduce(
          (sum: number, p: any) => sum + (Number(p.creator_share_70_inr) || 0),
          0
        ),
      });
    } catch {
      // Ignore silent background sync errors
    }
  }, []);

  // 2. Role-Aware Live Data Fetcher
  const loadAllAdminData = useCallback(
    async (token: string, role: StaffRole, manual = false) => {
      setIsLoadingData(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };

        // Restricted PYQ Uploader: ONLY load staff PYQ list (never touch admin-only APIs)
        if (role !== "admin") {
          const pyqsRes = await fetch(`${API_BASE}/api/admin/pyqs/all`, {
            headers,
            cache: "no-store",
          });
          if (pyqsRes.status === 401 || pyqsRes.status === 403) {
            clearSessionState();
            setLoginError("Aapka session expire ho gaya ya Admin ne access band kar diya hai.");
            return;
          }
          const pyqsData = await pyqsRes.json().catch(() => []);
          if (Array.isArray(pyqsData)) setPyqs(pyqsData);
          setApiStatus(pyqsRes.ok ? "online" : "degraded");
          setLastSyncedAt(
            new Date().toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          );
          if (manual && pyqsRes.ok) {
            setJustSynced(true);
            if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
            syncTimerRef.current = setTimeout(() => setJustSynced(false), 1600);
          }
          return;
        }

        // Super Admin: load full console data + non-blocking Topics badge stats
        syncTopicsSummary(token);

        const [ovRes, booksRes, notesRes, pyqsRes, usersRes, reviewsRes, membersRes] =
          await Promise.all([
            fetch(`${API_BASE}/api/admin/overview`, { headers, cache: "no-store" }),
            fetch(`${API_BASE}/api/books/all`, { cache: "no-store" }),
            fetch(`${API_BASE}/api/admin/branch-notes/all`, { headers, cache: "no-store" }),
            fetch(`${API_BASE}/api/admin/pyqs/all`, { headers, cache: "no-store" }),
            fetch(`${API_BASE}/api/admin/users`, { headers, cache: "no-store" }),
            fetch(`${API_BASE}/api/admin/reviews`, { cache: "no-store" }).catch(() => null),
            fetch(`${API_BASE}/api/admin/members`, { headers, cache: "no-store" }).catch(() => null),
          ]);

        if (ovRes.status === 401 || ovRes.status === 403) {
          clearSessionState();
          return;
        }

        const [ovData, booksData, notesData, pyqsData, usersData, reviewsData, membersData] =
          await Promise.all([
            ovRes.json().catch(() => ({})),
            booksRes.json().catch(() => []),
            notesRes.json().catch(() => []),
            pyqsRes.json().catch(() => []),
            usersRes.json().catch(() => []),
            reviewsRes ? reviewsRes.json().catch(() => ({})) : Promise.resolve({}),
            membersRes ? membersRes.json().catch(() => []) : Promise.resolve([]),
          ]);

        if (ovData && !ovData.error) setOverview(ovData);
        if (Array.isArray(booksData)) setBooks(booksData);
        if (Array.isArray(notesData)) setNotes(notesData);
        if (Array.isArray(pyqsData)) setPyqs(pyqsData);
        if (Array.isArray(usersData)) setUsers(usersData);
        if (reviewsData?.summary?.total !== undefined) {
          setReviewsCount(Number(reviewsData.summary.total) || 0);
        }
        if (Array.isArray(membersData)) {
          setMembersCount(membersData.length);
        }

        setApiStatus(ovRes.ok ? "online" : "degraded");
        setLastSyncedAt(
          new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
        if (manual && ovRes.ok) {
          setJustSynced(true);
          if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
          syncTimerRef.current = setTimeout(() => setJustSynced(false), 1600);
        }
      } catch {
        setApiStatus("degraded");
      } finally {
        setIsLoadingData(false);
      }
    },
    [clearSessionState, syncTopicsSummary]
  );

  useEffect(() => {
    if (!authChecking && adminToken) {
      loadAllAdminData(adminToken, staffRole, false);
    }
  }, [authChecking, adminToken, staffRole, loadAllAdminData]);

  // Enforce PYQ-only tab guard for restricted members
  useEffect(() => {
    if (!isSuperAdmin && activeTab !== "pyqs") {
      setActiveTab("pyqs");
    }
  }, [isSuperAdmin, activeTab]);

  // Derived Real-Time Metrics
  const isInitialLoad = isLoadingData && !lastSyncedAt;
  const totalPdfs = overview.total_books + overview.total_notes + overview.total_pyqs;
  const freeUsersCount = Math.max(0, overview.total_users - overview.premium_users);
  const estRevenue = overview.premium_users * 499 + overview.single_note_unlocks * 19;

  const selectedStudent = useMemo(() => {
    if (!selectedStudentEmail) return null;
    return users.find((u) => u.email === selectedStudentEmail) || null;
  }, [selectedStudentEmail, users]);

  const myPyqCount = useMemo(() => {
    const me = adminEmail.trim().toLowerCase();
    if (!me) return 0;
    return pyqs.filter((p) => String(p.uploaded_by || "").trim().toLowerCase() === me).length;
  }, [pyqs, adminEmail]);

  // Dynamic Today's Date
  const todayLabel = useMemo(() => {
    const now = new Date();
    return {
      date: now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      day: now.toLocaleDateString("en-IN", { weekday: "long" }),
    };
  }, []);

  // Global Search Results (Role-Scoped)
  const globalResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return null;
    const matchedPyqs = pyqs
      .filter(
        (p) =>
          String(p.title || "").toLowerCase().includes(q) ||
          String(p.subject_code || "").toLowerCase().includes(q) ||
          String(p.branch || "").toLowerCase().includes(q)
      )
      .slice(0, 6);

    if (!isSuperAdmin) {
      return { books: [], notes: [], pyqs: matchedPyqs, users: [] };
    }

    return {
      books: books.filter((b) => String(b.title || "").toLowerCase().includes(q)).slice(0, 4),
      notes: notes
        .filter(
          (n) =>
            String(n.title || "").toLowerCase().includes(q) ||
            String(n.branch || "").toLowerCase().includes(q)
        )
        .slice(0, 4),
      pyqs: matchedPyqs.slice(0, 4),
      users: users
        .filter(
          (u) =>
            String(u.name || "").toLowerCase().includes(q) ||
            String(u.email || "").toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [globalSearch, isSuperAdmin, books, notes, pyqs, users]);

  // Live Recent Activity Feed (Super Admin Only)
  const recentActivities = useMemo(() => {
    const feed: { Icon: IconComponent; badgeCls: string; text: string; tag: string }[] = [];
    users.slice(0, 3).forEach((u) => {
      feed.push({
        Icon: u.is_premium ? Crown : User,
        badgeCls: u.is_premium
          ? isDark
            ? "bg-amber-500/15 text-amber-400 border-amber-500/25"
            : "bg-amber-50 text-amber-700 border-amber-200/80"
          : isDark
          ? "bg-teal-500/15 text-teal-400 border-teal-500/25"
          : "bg-teal-50 text-[#00796B] border-teal-200/80",
        text: u.is_premium
          ? `Premium Student: ${u.name} (${u.downloads} downloads)`
          : `Registered Student: ${u.name} (${u.downloads} downloads)`,
        tag: u.is_premium ? "Yearly ₹499" : "Free User",
      });
    });
    notes.slice(0, 2).forEach((n) => {
      feed.push({
        Icon: n.is_premium ? Notebook : FileText,
        badgeCls: n.is_premium
          ? isDark
            ? "bg-amber-500/15 text-amber-300 border-amber-500/25"
            : "bg-amber-50 text-amber-700 border-amber-200/80"
          : isDark
          ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/25"
          : "bg-emerald-50 text-emerald-700 border-emerald-200/80",
        text: `${n.is_premium ? "Premium HD Note" : "Free Note"}: ${n.title}`,
        tag: formatBranchBadge(n.branch),
      });
    });
    books.slice(0, 2).forEach((b) => {
      feed.push({
        Icon: Books,
        badgeCls: isDark
          ? "bg-zinc-800 text-teal-300 border-zinc-700"
          : "bg-[#F2F2EE] text-[#141413] border-[#E4E4E0]",
        text: `Free Book: ${b.title}`,
        tag: b.category || "Book",
      });
    });
    return feed.slice(0, 6);
  }, [users, notes, books, isDark]);

  // Filtered Lists for Tabs
  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        String(b.title || "").toLowerCase().includes(q) ||
        String(b.category || "").toLowerCase().includes(q)
    );
  }, [books, bookSearch]);

  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    return notes.filter((n) => {
      const branchOk = matchesBranchFilter(n.branch, noteBranchFilter);
      const typeOk =
        noteTypeFilter === "all" ||
        (noteTypeFilter === "premium" ? Boolean(n.is_premium) : !Boolean(n.is_premium));
      const textOk =
        !q ||
        String(n.title || "").toLowerCase().includes(q) ||
        String(n.branch || "").toLowerCase().includes(q);
      return branchOk && typeOk && textOk;
    });
  }, [notes, noteBranchFilter, noteTypeFilter, noteSearch]);

  const filteredPyqs = useMemo(() => {
    const q = pyqSearch.trim().toLowerCase();
    return pyqs.filter((p) => {
      const collegeOk = pyqCollegeFilter === "all" || p.college_id === pyqCollegeFilter;
      const branchOk = matchesBranchFilter(p.branch, pyqBranchFilter);
      const textOk =
        !q ||
        String(p.title || "").toLowerCase().includes(q) ||
        String(p.subject_code || "").toLowerCase().includes(q) ||
        String(p.exam_year || "").toLowerCase().includes(q) ||
        String(p.uploaded_by || "").toLowerCase().includes(q);
      return collegeOk && branchOk && textOk;
    });
  }, [pyqs, pyqCollegeFilter, pyqBranchFilter, pyqSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const planOk =
        userPlanFilter === "all" ||
        (userPlanFilter === "premium" ? Boolean(u.is_premium) : !Boolean(u.is_premium));
      const textOk =
        !q ||
        String(u.name || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q);
      return planOk && textOk;
    });
  }, [users, userSearch, userPlanFilter]);

  // Branch-wise Analytics (Core B.Tech + Any Active Extra Course Category)
  const branchStats = useMemo(() => {
    const btechStats = BRANCHES.map((b) => {
      const bNotes = notes.filter((n) => matchesBranchFilter(n.branch, b.slug));
      const bPyqs = pyqs.filter((p) => matchesBranchFilter(p.branch, b.slug));
      return {
        label: b.label,
        totalNotes: bNotes.length,
        premiumNotes: bNotes.filter((n) => n.is_premium).length,
        pyqs: bPyqs.length,
      };
    });

    const extraGroupStats = EXTRA_COURSE_GROUPS.map((g) => {
      const slugs = new Set(g.branches.map((b) => b.slug));
      const gNotes = notes.filter((n) =>
        parseBranchTokens(n.branch).some((t) => slugs.has(t) || t === g.allToken)
      );
      const gPyqs = pyqs.filter((p) =>
        parseBranchTokens(p.branch).some((t) => slugs.has(t) || t === g.allToken)
      );
      return {
        label: g.group.split(" ")[0],
        totalNotes: gNotes.length,
        premiumNotes: gNotes.filter((n) => n.is_premium).length,
        pyqs: gPyqs.length,
      };
    }).filter((g) => g.totalNotes + g.pyqs > 0);

    return [...btechStats, ...extraGroupStats];
  }, [notes, pyqs]);

  // ======= CRUD HANDLERS =======
  const openCreateBook = () => {
    if (!isSuperAdmin) return;
    setEditingBook(null);
    setBookTitle("");
    setBookCategory(BOOK_CATEGORIES[0]);
    setBookThumbUrl("");
    setBookThumbFile(null);
    setBookPdfFile(null);
    setBookAuthor("");
    setBookDescription("");
    setShowBookModal(true);
  };

  const openEditBook = (book: any) => {
    if (!isSuperAdmin) return;
    setEditingBook(book);
    setBookAuthor(book.author || "");
    setBookDescription(book.description || "");
    setBookTitle(book.title || "");
    setBookCategory(book.category || BOOK_CATEGORIES[0]);
    setBookThumbUrl(
      book.thumbnail_path && !String(book.thumbnail_path).startsWith("data:")
        ? book.thumbnail_path
        : ""
    );
    setBookThumbFile(null);
    setBookPdfFile(null);
    setShowBookModal(true);
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !isSuperAdmin) return;
    if (!editingBook && !bookPdfFile) {
      toast.warning("Please select a Book PDF.");
      return;
    }
    if (bookPdfFile && !isPdfFile(bookPdfFile)) {
      toast.warning("Sirf valid PDF file upload karein.");
      return;
    }
    if (bookThumbFile && !bookThumbFile.type.startsWith("image/")) {
      toast.warning("Cover photo valid image (PNG/JPG/WebP) honi chahiye.");
      return;
    }
    if (!editingBook && !bookThumbFile && !bookThumbUrl.trim()) {
      toast.warning("Please select a Cover Photo or paste a Cover Image URL.");
      return;
    }
    if (bookThumbUrl.trim() && !isSafeHttpUrl(bookThumbUrl.trim())) {
      toast.warning("Invalid Cover Image URL. Please use a valid https:// URL.");
      return;
    }

    setSavingBook(true);
    const formData = new FormData();
    formData.append("title", bookTitle.trim());
    formData.append("category", bookCategory);
    formData.append("price", "0");
    formData.append("admin_email", adminEmail);
    formData.append("author", bookAuthor.trim());
    formData.append("description", bookDescription.trim());
    if (bookThumbFile) formData.append("thumbnail", bookThumbFile);
    else if (
      bookThumbUrl.trim() &&
      (!editingBook || bookThumbUrl.trim() !== editingBook.thumbnail_path)
    ) {
      formData.append("thumbnail_url", bookThumbUrl.trim());
    }
    if (bookPdfFile) formData.append("file", bookPdfFile);

    try {
      const url = editingBook
        ? `${API_BASE}/api/admin/update-book/${editingBook.id}`
        : `${API_BASE}/api/admin/upload-book/`;
      const res = await uploadWithProgress({
        url,
        method: editingBook ? "PUT" : "POST",
        token: adminToken,
        formData,
        onProgress: setUploadProgress,
      });
      const data = res.data;
      if (res.ok && data?.book) {
        setShowBookModal(false);
        await loadAllAdminData(adminToken, staffRole, false);
        toast.success(editingBook ? "Book updated successfully." : "Book uploaded successfully.");
      } else {
        toast.error(data?.error || data?.detail || "Book save failed.");
      }
    } catch {
      toast.error("Server error. Please try again.");
    } finally {
      setSavingBook(false);
      setUploadProgress(null);
    }
  };

  const openCreateNote = (defaultType: "free" | "premium" = "premium") => {
    if (!isSuperAdmin) return;
    setEditingNote(null);
    setNoteTitle("");
    setNoteBranch("cse");
    setNoteType(defaultType);
    setNotePages("120");
    setNotePrice("19");
    setNoteThumbUrl("");
    setNoteThumbFile(null);
    setNotePdfFile(null);
    setShowNoteModal(true);
  };

  const openEditNote = (note: any) => {
    if (!isSuperAdmin) return;
    setEditingNote(note);
    setNoteTitle(note.title || "");
    setNoteBranch((note.branch || "cse").toLowerCase());
    setNoteType(note.is_premium ? "premium" : "free");
    setNotePages(String(note.pages ?? 0));
    setNotePrice(String(note.price && note.price > 0 ? note.price : 19));
    setNoteThumbUrl(
      note.thumbnail_path && !String(note.thumbnail_path).startsWith("data:")
        ? note.thumbnail_path
        : ""
    );
    setNoteThumbFile(null);
    setNotePdfFile(null);
    setShowNoteModal(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !isSuperAdmin) return;
    if (!editingNote && !notePdfFile) {
      toast.warning("Please select a PDF file.");
      return;
    }
    if (notePdfFile && !isPdfFile(notePdfFile)) {
      toast.warning("Sirf valid PDF file upload karein.");
      return;
    }
    if (noteThumbFile && !noteThumbFile.type.startsWith("image/")) {
      toast.warning("Cover photo valid image honi chahiye.");
      return;
    }
    if (!noteBranch.trim()) {
      toast.warning("Please select at least one branch.");
      return;
    }
    if (editingNote && noteThumbUrl.trim() && !isSafeHttpUrl(noteThumbUrl.trim())) {
      toast.warning("Invalid Cover Image URL. Please use a valid https:// URL.");
      return;
    }

    setSavingNote(true);
    const formData = new FormData();
    formData.append("title", noteTitle.trim());
    formData.append("pages", notePages || "0");
    formData.append("price", noteType === "premium" ? notePrice || "19" : "0");
    formData.append("admin_email", adminEmail);
    formData.append("branch", noteBranch);
    if (!editingNote) {
      formData.append("note_type", noteType);
    }
    if (noteThumbFile) formData.append("thumbnail", noteThumbFile);
    else if (
      editingNote &&
      noteThumbUrl.trim() &&
      noteThumbUrl.trim() !== editingNote.thumbnail_path
    ) {
      formData.append("thumbnail_url", noteThumbUrl.trim());
    }
    if (notePdfFile) formData.append("file", notePdfFile);

    try {
      const url = editingNote
        ? `${API_BASE}/api/branch-notes/${editingNote.id}`
        : `${API_BASE}/api/branch-notes/upload/`;
      const res = await uploadWithProgress({
        url,
        method: editingNote ? "PUT" : "POST",
        token: adminToken,
        formData,
        onProgress: setUploadProgress,
      });
      const data = res.data;
      if (res.ok && (data?.note || data?.id || data?.title)) {
        setShowNoteModal(false);
        await loadAllAdminData(adminToken, staffRole, false);
        toast.success(editingNote ? "Note updated successfully." : "Note uploaded successfully.");
      } else {
        toast.error(data?.error || data?.detail || "Note save failed.");
      }
    } catch {
      toast.error("Server error. Please try again.");
    } finally {
      setSavingNote(false);
      setUploadProgress(null);
    }
  };

  const canEditPyq = (pyq: any) => {
    if (isSuperAdmin) return true;
    return (
      String(pyq?.uploaded_by || "").trim().toLowerCase() === adminEmail.trim().toLowerCase()
    );
  };

  const openCreatePyq = () => {
    setEditingPyq(null);
    setPyqTitle("");
    setPyqCollege("rgpv-bhopal");
    setPyqBranch("CSE");
    setPyqSemester("Sem 1");
    setPyqExamYear("");
    setPyqSubjectCode("");
    setPyqPdfFile(null);
    setShowPyqModal(true);
  };

  const openEditPyq = (pyq: any) => {
    if (!canEditPyq(pyq)) {
      toast.warning("Aap sirf apne upload kiye hue PYQ edit kar sakte hain.");
      return;
    }
    setEditingPyq(pyq);
    setPyqTitle(pyq.title || "");
    setPyqCollege(pyq.college_id || "rgpv-bhopal");
    setPyqBranch(pyq.branch || "CSE");
    setPyqSemester(pyq.semester || "Sem 1");
    setPyqExamYear(pyq.exam_year || "");
    setPyqSubjectCode(pyq.subject_code || "");
    setPyqPdfFile(null);
    setShowPyqModal(true);
  };

  const handleSavePyq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    if (!editingPyq && !pyqPdfFile) {
      toast.warning("Please select a PYQ PDF file.");
      return;
    }
    if (pyqPdfFile && !isPdfFile(pyqPdfFile)) {
      toast.warning("Sirf valid PDF file upload karein.");
      return;
    }
    if (!pyqBranch.trim()) {
      toast.warning("Please select at least one branch.");
      return;
    }

    setSavingPyq(true);
    const formData = new FormData();
    formData.append("title", pyqTitle.trim());
    formData.append("branch", pyqBranch);
    formData.append("semester", pyqSemester);
    formData.append("exam_year", pyqExamYear.trim());
    formData.append("subject_code", pyqSubjectCode.trim());
    if (!editingPyq) {
      formData.append("state_code", "MP");
      formData.append("college_id", pyqCollege);
    }
    if (pyqPdfFile) formData.append("file", pyqPdfFile);

    try {
      const url = editingPyq
        ? `${API_BASE}/api/admin/pyqs/${editingPyq.id}`
        : `${API_BASE}/api/admin/pyqs/upload/`;
      const res = await uploadWithProgress({
        url,
        method: editingPyq ? "PUT" : "POST",
        token: adminToken,
        formData,
        onProgress: setUploadProgress,
      });
      const data = res.data;
      if (res.status === 403 && !isSuperAdmin && data?.detail?.includes("disabled")) {
        clearSessionState();
        toast.error(data.detail);
        return;
      }
      if (res.ok && data?.pyq) {
        setShowPyqModal(false);
        await loadAllAdminData(adminToken, staffRole, false);
        toast.success(editingPyq ? "PYQ updated successfully." : "PYQ uploaded successfully.");
      } else {
        toast.error(data?.error || data?.detail || "PYQ save failed.");
      }
    } catch {
      toast.error("Server error. Please try again.");
    } finally {
      setSavingPyq(false);
      setUploadProgress(null);
    }
  };

  // Unified Executor for Destructive & Plan-Change Confirmations
  const handleConfirmExecute = async () => {
    if (!confirmState || !adminToken || !isSuperAdmin) return;
    setIsConfirmingAction(true);

    try {
      if (confirmState.kind === "delete_book") {
        const res = await fetch(`${API_BASE}/api/admin/delete-book/${confirmState.id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
          setConfirmState(null);
          await loadAllAdminData(adminToken, staffRole, false);
          toast.success("Book deleted permanently.");
        } else {
          const data = await res.json().catch(() => ({}));
          toast.error(data?.detail || data?.error || "Failed to delete book.");
        }
      } else if (confirmState.kind === "delete_note") {
        const res = await fetch(`${API_BASE}/api/branch-notes/${confirmState.id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
          setConfirmState(null);
          await loadAllAdminData(adminToken, staffRole, false);
          toast.success("Note deleted permanently.");
        } else {
          const data = await res.json().catch(() => ({}));
          toast.error(data?.detail || data?.error || "Failed to delete note.");
        }
      } else if (confirmState.kind === "delete_pyq") {
        const res = await fetch(`${API_BASE}/api/admin/pyqs/${confirmState.id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
          setConfirmState(null);
          await loadAllAdminData(adminToken, staffRole, false);
          toast.success("PYQ deleted permanently.");
        } else {
          const data = await res.json().catch(() => ({}));
          toast.error(data?.detail || data?.error || "Failed to delete PYQ.");
        }
      } else if (confirmState.kind === "toggle_premium") {
        setTogglingEmail(confirmState.email);
        const res = await fetch(`${API_BASE}/api/admin/users/toggle-premium`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            email: confirmState.email,
            make_premium: !confirmState.currentlyPremium,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && !data.error) {
          setConfirmState(null);
          await loadAllAdminData(adminToken, staffRole, false);
          toast.success(data.message || "Student membership updated.");
        } else {
          toast.error(data.error || data.detail || "Failed to update student plan.");
        }
      }
    } catch {
      toast.error("Server error. Please try again.");
    } finally {
      setIsConfirmingAction(false);
      setTogglingEmail(null);
    }
  };

  // Admin Profile Save (Name + Avatar with size & type guard)
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.warning("Please select a valid image file (PNG/JPG/WebP).");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.warning("Avatar photo 2 MB se chhoti honi chahiye.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string" && reader.result.startsWith("data:image/")) {
        setAdminAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAdminProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    try {
      localStorage.setItem(
        ADMIN_PROFILE_KEY,
        JSON.stringify({ name: adminName.trim() || "Admin", avatar: adminAvatar })
      );
      toast.success("Admin profile saved.");
    } catch {
      toast.error("Profile photo bahut badi hai — chhoti photo select karein.");
    }
  };

  const collegeNameById = (id: string) => MP_COLLEGES.find((c) => c.id === id)?.name || id;

  // BodhSetu Cohesive Obsidian Gray + Teal Theme Tokens
  const cardCls = isDark
    ? "bg-[#14171C] border-[#22252B] text-zinc-100"
    : "bg-white border-[#E4E4E0] text-[#141413]";
  const headingCls = isDark ? "text-zinc-50" : "text-[#141413]";
  const subTextCls = isDark ? "text-zinc-400" : "text-[#6B6B66]";
  const inputCls = isDark
    ? "bg-[#0D0F12] border-[#262A32] text-zinc-100 placeholder:text-zinc-500 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
    : "bg-[#FAFAF8] border-[#E4E4E0] text-[#141413] placeholder:text-[#9A9A93] focus:border-[#00796B] focus:bg-white focus:ring-2 focus:ring-teal-600/10";
  const modalBoxCls = isDark
    ? "bg-[#14171C] border border-[#262A32] text-zinc-100"
    : "bg-white border border-[#E4E4E0] text-[#141413]";
  const modalInputCls = isDark
    ? "bg-[#0D0F12] border-[#262A32] text-zinc-100 placeholder:text-zinc-500 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
    : "bg-white border-[#E4E4E0] text-[#141413] placeholder:text-[#9A9A93] focus:border-[#00796B] focus:ring-2 focus:ring-teal-600/10";
  const shimmerCls = isDark ? "bs-shimmer-dark" : "bs-shimmer-light";

  // ======= LOADING SCREEN =======
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#0B0C0E] flex flex-col items-center justify-center p-4 text-zinc-100">
        <div className="animate-spin rounded-full h-9 w-9 border-2 border-zinc-800 border-t-teal-500 mb-3" />
        <p className="text-xs font-semibold text-zinc-400 tracking-wide">
          Verifying staff session...
        </p>
      </div>
    );
  }

  // ======= DEDICATED ADMIN / TEAM LOGIN SCREEN =======
  if (!adminToken) {
    return (
      <div className="min-h-screen bg-[#0B0C0E] flex items-center justify-center p-4 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-44 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full bg-teal-600/10 blur-3xl" />

        <div className="bs-modal-pop w-full max-w-md bg-[#14171C] rounded-2xl shadow-2xl p-7 sm:p-8 border border-[#22252B] relative z-10">
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-3.5 overflow-hidden ring-1 ring-white/10 shadow-lg">
              <img src="/icon.png" alt="BodhSetu" className="w-full h-full object-cover" />
            </div>

            <h1 className="text-xl font-bold text-white tracking-tight">BodhSetu Staff Console</h1>
            <p className="text-xs font-medium text-zinc-400 mt-1">
              Super Admin &amp; Authorized PYQ Team Access
            </p>
          </div>

          {loginError && (
            <div className="bs-fade-up mb-4 bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-semibold p-3 rounded-xl flex items-start gap-2">
              <WarningCircle size={16} weight="duotone" className="shrink-0 mt-0.5 text-red-400" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Staff / Admin Email
              </label>
              <input
                required
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="name@bodhsetu.in"
                autoComplete="username"
                className="w-full bg-[#0D0F12] border border-[#262A32] rounded-xl px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-zinc-500 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter staff password"
                  autoComplete="current-password"
                  className="w-full bg-[#0D0F12] border border-[#262A32] rounded-xl px-3.5 py-2.5 pr-11 text-sm font-medium text-white placeholder:text-zinc-500 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="bs-press absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="bs-press w-full bg-[#00796B] hover:bg-[#00695C] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {isLoggingIn ? (
                <ArrowsClockwise size={16} weight="bold" className="animate-spin" />
              ) : (
                <LockSimple size={16} weight="bold" />
              )}
              {isLoggingIn ? "Verifying..." : "Sign in to Console"}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#22252B] text-center">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-teal-400 transition cursor-pointer"
            >
              <ArrowLeft
                size={13}
                weight="bold"
                className="transition-transform group-hover:-translate-x-0.5"
              />
              Back to Student Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ======= ROLE-SCOPED GROUPED SIDEBAR MENU ITEMS =======
  type SidebarItem = {
    id: AdminTab;
    label: string;
    Icon: IconComponent;
    badge?: number;
    badgeTone?: "amber" | "neutral";
  };

  const libraryNavItems: SidebarItem[] = isSuperAdmin
    ? [
        { id: "dashboard", label: "Dashboard", Icon: House },
        { id: "books", label: "Free Books", Icon: Books, badge: books.length },
        { id: "notes", label: "Branch Notes", Icon: FileText, badge: notes.length },
        { id: "pyqs", label: "PYQ Papers", Icon: ClipboardText, badge: pyqs.length },
        {
          id: "topics",
          label: "BodhSetu Topics",
          Icon: BookOpen,
          badge: topicsStats.pending > 0 ? topicsStats.pending : topicsStats.published,
          badgeTone: topicsStats.pending > 0 ? "amber" : "neutral",
        },
      ]
    : [{ id: "pyqs", label: "PYQ Papers", Icon: ClipboardText, badge: pyqs.length }];

  const platformNavItems: SidebarItem[] = isSuperAdmin
    ? [
        { id: "users", label: "Students & Plans", Icon: Users, badge: users.length },
        { id: "members", label: "Team Members", Icon: ShieldCheck, badge: membersCount },
        { id: "reviews", label: "Student Reviews", Icon: Star, badge: reviewsCount },
        { id: "analytics", label: "Analytics", Icon: ChartBar },
        { id: "settings", label: "Admin Profile", Icon: GearSix },
      ]
    : [];

  const selectTab = (tab: AdminTab) => {
    if (!isSuperAdmin && tab !== "pyqs") {
      setActiveTab("pyqs");
      setMobileMenuOpen(false);
      return;
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setGlobalSearch("");
  };

  const renderSidebarButton = (item: SidebarItem) => {
    const active = activeTab === item.id;
    const ItemIcon = item.Icon;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => selectTab(item.id)}
        className={`group bs-press relative w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-semibold cursor-pointer border ${
          active
            ? "bg-teal-500/15 text-teal-300 border-teal-500/30"
            : "text-zinc-300/85 hover:bg-white/[0.06] hover:text-white border-transparent"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full transition-all duration-200 ${
            active ? "bg-teal-400 opacity-100" : "bg-transparent opacity-0"
          }`}
        />
        <span className="flex items-center gap-2.5 min-w-0">
          <ItemIcon
            size={17}
            weight={active ? "fill" : "duotone"}
            className={`shrink-0 transition-transform duration-150 ${
              active
                ? "text-teal-400 scale-105"
                : "text-zinc-400 group-hover:text-zinc-200 group-hover:scale-105"
            }`}
          />
          <span className="truncate">{item.label}</span>
        </span>
        {item.badge !== undefined && (
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md tabular-nums shrink-0 transition-colors ${
              item.badgeTone === "amber"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                : active
                ? "bg-teal-500/25 text-teal-200"
                : "bg-white/10 text-zinc-300"
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className={`min-h-screen flex transition-colors duration-200 ${
        isDark
          ? "bs-admin-dark bg-[#0B0C0E] text-zinc-100"
          : "bg-[#F7F7F5] text-[#141413]"
      }`}
    >
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="bs-backdrop-fade fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ================= OBSIDIAN GRAY + TEAL SIDEBAR ================= */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 flex flex-col justify-between transition-transform duration-200 ease-out shrink-0 border-r bg-[#0E1014] border-[#1F2228] text-zinc-100 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-4 sm:p-5 overflow-y-auto">
          {/* Brand Logo */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl overflow-hidden ring-1 ring-white/15 shrink-0">
                <img src="/icon.png" alt="BodhSetu" className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold tracking-tight leading-none text-white truncate">
                  BodhSetu
                </h1>
                <p className="text-[11px] text-zinc-400 font-medium mt-1 truncate">
                  {isSuperAdmin ? "Admin Console" : "PYQ Uploader"}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileMenuOpen(false)}
              className="bs-press lg:hidden w-8 h-8 rounded-lg hover:bg-white/10 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X size={17} weight="bold" />
            </button>
          </div>

          {/* Theme Switcher Pill (Dark / Light) */}
          <div className="mb-5 p-1 rounded-xl bg-white/[0.05] border border-white/10 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setThemeMode("dark")}
              className={`bs-press py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                isDark
                  ? "bg-[#00796B] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Moon size={13} weight={isDark ? "fill" : "regular"} />
              Dark
            </button>
            <button
              type="button"
              onClick={() => setThemeMode("light")}
              className={`bs-press py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                !isDark
                  ? "bg-white text-[#141413]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Sun size={13} weight={!isDark ? "fill" : "regular"} />
              Light
            </button>
          </div>

          {/* Library Navigation Group */}
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Library
            </p>
            <nav className="space-y-1">{libraryNavItems.map(renderSidebarButton)}</nav>
          </div>

          {/* Platform Navigation Group */}
          {platformNavItems.length > 0 && (
            <div className="mt-5 space-y-1">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Platform
              </p>
              <nav className="space-y-1">{platformNavItems.map(renderSidebarButton)}</nav>
            </div>
          )}

          {/* Direct Student Website Link */}
          <div className="mt-5 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="group bs-press w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-zinc-300 hover:bg-white/[0.06] hover:text-white cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Globe size={16} weight="duotone" className="text-teal-400" />
                Student Website
              </span>
              <ArrowUpRight
                size={13}
                weight="bold"
                className="text-zinc-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-teal-300"
              />
            </button>
          </div>
        </div>

        {/* Bottom Live API Status + Staff Card + Logout */}
        <div className="p-4 border-t border-white/10 space-y-3 bg-[#090B0E]">
          {/* Real Live API Health Badge */}
          <div
            className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-colors ${
              apiStatus === "degraded"
                ? "bg-amber-500/10 border-amber-500/30"
                : "bg-emerald-500/10 border-emerald-500/20"
            }`}
          >
            <span
              className={`inline-flex items-center gap-2 text-[11px] font-semibold ${
                apiStatus === "degraded" ? "text-amber-300" : "text-emerald-300"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  apiStatus === "degraded" ? "bg-amber-400" : "bg-emerald-400 animate-pulse"
                }`}
              />
              {apiStatus === "checking"
                ? "Connecting..."
                : apiStatus === "degraded"
                ? "API Degraded"
                : "Operational"}
            </span>
            <span className="text-[10px] font-medium text-zinc-400 tabular-nums">
              {lastSyncedAt || "Live"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center overflow-hidden shrink-0">
              {isSuperAdmin && adminAvatar ? (
                <img src={adminAvatar} alt="Admin" className="w-full h-full object-cover" />
              ) : isSuperAdmin ? (
                <Crown size={17} weight="duotone" />
              ) : (
                <ClipboardText size={17} weight="duotone" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {isSuperAdmin ? adminName : staffDisplayName || adminEmail}
              </p>
              <p className="text-[10px] text-amber-300/90 font-medium">
                {isSuperAdmin ? "Super Admin" : "PYQ-Only Member"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdminLogout}
            className="bs-press w-full bg-white/[0.07] hover:bg-red-600 text-zinc-100 hover:text-white text-xs font-semibold py-2 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <SignOut size={14} weight="bold" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ================= MAIN CONTENT AREA ================= */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header
          className={`sticky top-0 z-30 backdrop-blur-md border-b px-4 md:px-7 py-3 transition-colors ${
            isDark
              ? "bg-[#0E1014]/90 border-[#22252B]"
              : "bg-white/95 border-[#E4E4E0]"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            {/* Mobile Menu + Global Search */}
            <div className="flex items-center gap-2.5 flex-1 max-w-xl relative">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className={`bs-press lg:hidden w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                  isDark ? "bg-[#181B22] text-zinc-200" : "bg-[#EFEFEC] text-[#141413]"
                }`}
              >
                <List size={19} weight="bold" />
              </button>

              <div className="relative flex-1">
                <MagnifyingGlass
                  size={15}
                  weight="bold"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder={
                    isSuperAdmin
                      ? "Search books, notes, PYQs, or students..."
                      : "Search PYQ papers..."
                  }
                  className={`w-full border rounded-xl pl-9 pr-16 py-2 text-xs sm:text-sm font-medium outline-none transition ${inputCls}`}
                />
                {globalSearch ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setGlobalSearch("")}
                    className="bs-press absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                  >
                    <X size={14} weight="bold" />
                  </button>
                ) : (
                  <kbd
                    className={`hidden sm:inline-flex items-center absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                      isDark
                        ? "bg-[#14171C] border-[#262A32] text-zinc-400"
                        : "bg-white border-[#E4E4E0] text-[#7A7A74]"
                    }`}
                  >
                    Ctrl K
                  </kbd>
                )}

                {/* Global Search Dropdown */}
                {globalResults && (
                  <div
                    className={`bs-modal-pop absolute top-12 left-0 right-0 rounded-2xl shadow-2xl border p-2.5 z-50 max-h-80 overflow-y-auto space-y-1 ${
                      isDark
                        ? "bg-[#14171C] border-[#262A32] text-zinc-100"
                        : "bg-white border-[#E4E4E0] text-[#141413]"
                    }`}
                  >
                    {globalResults.books.length === 0 &&
                      globalResults.notes.length === 0 &&
                      globalResults.pyqs.length === 0 &&
                      globalResults.users.length === 0 && (
                        <p className="text-xs text-zinc-400 font-medium text-center py-4">
                          No matching records found.
                        </p>
                      )}
                    {isSuperAdmin &&
                      globalResults.users.map((u) => (
                        <button
                          key={`u-${u.id}`}
                          type="button"
                          onClick={() => {
                            setUserSearch(u.email);
                            setSelectedStudentEmail(u.email);
                            selectTab("users");
                          }}
                          className={`bs-press w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs cursor-pointer ${
                            isDark ? "hover:bg-[#1C2028]" : "hover:bg-[#F7F7F5]"
                          }`}
                        >
                          <span className="font-semibold truncate inline-flex items-center gap-2">
                            <User size={14} weight="duotone" className="text-teal-500 shrink-0" />
                            <span className="truncate">
                              {u.name} ({u.email})
                            </span>
                          </span>
                          <span className="text-[10px] font-semibold text-teal-500 shrink-0 ml-2">
                            {u.is_premium ? "Premium" : "Free"}
                          </span>
                        </button>
                      ))}
                    {isSuperAdmin &&
                      globalResults.notes.map((n) => (
                        <button
                          key={`n-${n.id}`}
                          type="button"
                          onClick={() => {
                            setNoteSearch(n.title);
                            selectTab("notes");
                          }}
                          className={`bs-press w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs cursor-pointer ${
                            isDark ? "hover:bg-[#1C2028]" : "hover:bg-[#F7F7F5]"
                          }`}
                        >
                          <span className="font-semibold truncate inline-flex items-center gap-2">
                            <FileText
                              size={14}
                              weight="duotone"
                              className="text-amber-500 shrink-0"
                            />
                            <span className="truncate">{n.title}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-zinc-400 shrink-0 ml-2">
                            {formatBranchBadge(n.branch)}
                          </span>
                        </button>
                      ))}
                    {isSuperAdmin &&
                      globalResults.books.map((b) => (
                        <button
                          key={`b-${b.id}`}
                          type="button"
                          onClick={() => {
                            setBookSearch(b.title);
                            selectTab("books");
                          }}
                          className={`bs-press w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs cursor-pointer ${
                            isDark ? "hover:bg-[#1C2028]" : "hover:bg-[#F7F7F5]"
                          }`}
                        >
                          <span className="font-semibold truncate inline-flex items-center gap-2">
                            <Books size={14} weight="duotone" className="text-teal-500 shrink-0" />
                            <span className="truncate">{b.title}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-zinc-400 shrink-0 ml-2">
                            {b.category}
                          </span>
                        </button>
                      ))}
                    {globalResults.pyqs.map((p) => (
                      <button
                        key={`p-${p.id}`}
                        type="button"
                        onClick={() => {
                          setPyqSearch(p.title);
                          selectTab("pyqs");
                        }}
                        className={`bs-press w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs cursor-pointer ${
                          isDark ? "hover:bg-[#1C2028]" : "hover:bg-[#F7F7F5]"
                        }`}
                      >
                        <span className="font-semibold truncate inline-flex items-center gap-2">
                          <ClipboardText
                            size={14}
                            weight="duotone"
                            className="text-emerald-500 shrink-0"
                          />
                          <span className="truncate">{p.title}</span>
                        </span>
                        <span className="text-[10px] font-semibold text-emerald-500 shrink-0 ml-2">
                          {formatBranchBadge(p.branch)} · {p.semester}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setThemeMode(isDark ? "light" : "dark")}
                title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className={`bs-press w-9 h-9 rounded-xl flex items-center justify-center border cursor-pointer ${
                  isDark
                    ? "bg-[#14171C] hover:bg-[#1C2028] border-[#262A32] text-amber-400"
                    : "bg-[#FAFAF8] hover:bg-[#EFEFEC] border-[#E4E4E0] text-[#141413]"
                }`}
              >
                {isDark ? <Sun size={16} weight="duotone" /> : <Moon size={16} weight="duotone" />}
              </button>

              <button
                type="button"
                onClick={() => adminToken && loadAllAdminData(adminToken, staffRole, true)}
                title="Refresh Live Data"
                className={`bs-press w-9 h-9 rounded-xl flex items-center justify-center border cursor-pointer ${
                  justSynced
                    ? isDark
                      ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-400"
                      : "bg-emerald-50 border-emerald-300 text-emerald-700"
                    : isDark
                    ? "bg-[#14171C] hover:bg-[#1C2028] border-[#262A32] text-zinc-300"
                    : "bg-[#FAFAF8] hover:bg-[#EFEFEC] border-[#E4E4E0] text-[#141413]"
                }`}
              >
                {justSynced ? (
                  <Check size={16} weight="bold" className="bs-pop-tick" />
                ) : (
                  <ArrowsClockwise
                    size={16}
                    weight="bold"
                    className={isLoadingData ? "animate-spin" : ""}
                  />
                )}
              </button>

              {isSuperAdmin ? (
                <button
                  type="button"
                  onClick={() => selectTab("settings")}
                  className={`bs-press flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl border cursor-pointer ${
                    isDark
                      ? "bg-[#14171C] hover:bg-[#1C2028] border-[#262A32] text-zinc-100"
                      : "bg-[#FAFAF8] hover:bg-[#EFEFEC] border-[#E4E4E0] text-[#141413]"
                  }`}
                >
                  <div className="w-6 h-6 rounded-lg bg-[#00796B] text-white flex items-center justify-center text-xs font-bold overflow-hidden">
                    {adminAvatar ? (
                      <img src={adminAvatar} alt="Admin" className="w-full h-full object-cover" />
                    ) : (
                      adminName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold">Admin</span>
                </button>
              ) : (
                <div
                  className={`flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl border ${
                    isDark
                      ? "bg-teal-950/40 border-teal-500/30 text-teal-200"
                      : "bg-teal-50 border-teal-200 text-[#00796B]"
                  }`}
                >
                  <div className="w-6 h-6 rounded-lg bg-[#00796B] text-white flex items-center justify-center text-xs font-bold">
                    {(staffDisplayName || adminEmail || "M").charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold">PYQ Member</span>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="p-4 md:p-7 max-w-[1400px] w-full mx-auto space-y-6">
          {/* ================= 1. DASHBOARD VIEW (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "dashboard" && (
            <div key="tab-dashboard" className="bs-fade-up space-y-6">
              {/* Welcome Row + Live Date */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className={`text-xl md:text-2xl font-bold tracking-tight ${headingCls}`}>
                      Welcome back, {adminName.split(" ")[0]}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                        isDark
                          ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                          : "bg-emerald-50 border-emerald-200 text-emerald-700"
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live DB
                    </span>
                  </div>
                  <p className={`text-xs sm:text-sm font-medium mt-0.5 ${subTextCls}`}>
                    Overview of content, creator study guides, students, and revenue across BodhSetu.
                  </p>
                </div>

                <div
                  className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border self-start sm:self-auto ${cardCls}`}
                >
                  <CalendarBlank size={18} weight="duotone" className="text-teal-500" />
                  <div>
                    <p className={`text-xs font-bold leading-none ${headingCls}`}>
                      {todayLabel.date}
                    </p>
                    <p className={`text-[11px] font-medium mt-0.5 ${subTextCls}`}>
                      {todayLabel.day}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action-First Pending Review Alert Banner (Auto-hides when 0 pending) */}
              {topicsStats.pending > 0 && (
                <div
                  className={`bs-fade-up rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isDark
                      ? "bg-amber-500/10 border-amber-500/25 text-amber-200"
                      : "bg-amber-50 border-amber-200 text-amber-950"
                  }`}
                >
                  <div className="flex items-center gap-2.5 text-xs font-semibold">
                    <WarningCircle
                      size={18}
                      weight="duotone"
                      className="text-amber-500 shrink-0"
                    />
                    <span>
                      {topicsStats.pending} creator study{" "}
                      {topicsStats.pending === 1 ? "guide is" : "guides are"} awaiting editorial
                      review in BodhSetu Topics.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab("topics")}
                    className={`group bs-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0 self-start sm:self-auto ${
                      isDark
                        ? "bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/30"
                        : "bg-amber-600 hover:bg-amber-700 text-white"
                    }`}
                  >
                    <span>Review Queue</span>
                    <ArrowRight
                      size={13}
                      weight="bold"
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </button>
                </div>
              )}

              {/* 4 Interactive KPI Cards with Shimmer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => selectTab("notes")}
                  className={`group bs-card-interactive p-5 rounded-2xl border text-left cursor-pointer flex items-start justify-between gap-3 hover:border-teal-500/50 ${cardCls}`}
                >
                  <div>
                    <p className={`text-xs font-semibold ${subTextCls}`}>Total PDFs Live</p>
                    {isInitialLoad ? (
                      <div className={`h-8 w-16 rounded-lg mt-1.5 ${shimmerCls}`} />
                    ) : (
                      <h3 className={`text-2xl md:text-3xl font-bold tabular-nums mt-1 ${headingCls}`}>
                        {totalPdfs}
                      </h3>
                    )}
                    <p className={`text-[11px] font-medium mt-2 ${subTextCls}`}>
                      {overview.total_books} Books · {overview.total_notes} Notes ·{" "}
                      {overview.total_pyqs} PYQs
                    </p>
                  </div>
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                      isDark
                        ? "bg-teal-500/10 border-teal-500/20 text-teal-400"
                        : "bg-teal-50 border-teal-200/70 text-[#00796B]"
                    }`}
                  >
                    <FilePdf size={22} weight="duotone" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab("users")}
                  className={`group bs-card-interactive p-5 rounded-2xl border text-left cursor-pointer flex items-start justify-between gap-3 hover:border-emerald-500/50 ${cardCls}`}
                >
                  <div>
                    <p className={`text-xs font-semibold ${subTextCls}`}>Total Students</p>
                    {isInitialLoad ? (
                      <div className={`h-8 w-16 rounded-lg mt-1.5 ${shimmerCls}`} />
                    ) : (
                      <h3 className={`text-2xl md:text-3xl font-bold tabular-nums mt-1 ${headingCls}`}>
                        {overview.total_users}
                      </h3>
                    )}
                    <p
                      className={`text-[11px] font-medium mt-2 ${
                        isDark ? "text-emerald-400" : "text-emerald-700"
                      }`}
                    >
                      {freeUsersCount} Free · {overview.premium_users} Premium
                    </p>
                  </div>
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                      isDark
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                        : "bg-emerald-50 border-emerald-200/70 text-emerald-700"
                    }`}
                  >
                    <Users size={22} weight="duotone" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab("analytics")}
                  className={`group bs-card-interactive p-5 rounded-2xl border text-left cursor-pointer flex items-start justify-between gap-3 hover:border-teal-500/50 ${cardCls}`}
                >
                  <div>
                    <p className={`text-xs font-semibold ${subTextCls}`}>Total Downloads</p>
                    {isInitialLoad ? (
                      <div className={`h-8 w-16 rounded-lg mt-1.5 ${shimmerCls}`} />
                    ) : (
                      <h3 className={`text-2xl md:text-3xl font-bold tabular-nums mt-1 ${headingCls}`}>
                        {overview.total_downloads}
                      </h3>
                    )}
                    <p
                      className={`text-[11px] font-medium mt-2 ${
                        isDark ? "text-teal-300" : "text-[#00796B]"
                      }`}
                    >
                      {overview.single_note_unlocks} Single Note Unlocks (₹19)
                    </p>
                  </div>
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                      isDark
                        ? "bg-[#1B1F27] border-[#262A32] text-teal-400"
                        : "bg-[#F2F2EE] border-[#E4E4E0] text-[#141413]"
                    }`}
                  >
                    <DownloadSimple size={22} weight="duotone" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserPlanFilter("premium");
                    selectTab("users");
                  }}
                  className={`group bs-card-interactive p-5 rounded-2xl border text-left cursor-pointer flex items-start justify-between gap-3 hover:border-amber-500/50 ${cardCls}`}
                >
                  <div>
                    <p className={`text-xs font-semibold ${subTextCls}`}>Premium Users</p>
                    {isInitialLoad ? (
                      <div className={`h-8 w-16 rounded-lg mt-1.5 ${shimmerCls}`} />
                    ) : (
                      <h3 className={`text-2xl md:text-3xl font-bold tabular-nums mt-1 ${headingCls}`}>
                        {overview.premium_users}
                      </h3>
                    )}
                    <p
                      className={`text-[11px] font-semibold mt-2 tabular-nums ${
                        isDark ? "text-amber-400" : "text-amber-700"
                      }`}
                    >
                      Est. Revenue: ₹{estRevenue.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                      isDark
                        ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                        : "bg-amber-50 border-amber-200/80 text-amber-700"
                    }`}
                  >
                    <Crown size={22} weight="duotone" />
                  </div>
                </button>
              </div>

              {/* Middle Grid: Content Library (Left) + Quick Actions (Right) */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                {/* Content Library 5 Interactive Tiles (Includes BodhSetu Topics) */}
                <div className={`xl:col-span-2 p-5 sm:p-6 rounded-2xl border ${cardCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                      <h3
                        className={`text-base font-bold flex items-center gap-2 ${headingCls}`}
                      >
                        <FolderOpen size={19} weight="duotone" className="text-teal-500" />
                        Content Library
                      </h3>
                      <p className={`text-xs mt-0.5 ${subTextCls}`}>
                        Upload, organize, and maintain books, notes, PYQs, and topic guides
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openCreateNote("premium")}
                      className="bs-press bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <CloudArrowUp size={15} weight="bold" />
                      Upload PDF
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {[
                      {
                        title: "Free Books",
                        subtitle: `${books.length} books live`,
                        Icon: Books,
                        accent: isDark
                          ? "bg-teal-500/10 text-teal-400 border-teal-500/20"
                          : "bg-teal-50 text-[#00796B] border-teal-200/70",
                        onClick: () => selectTab("books"),
                      },
                      {
                        title: "Premium Notes",
                        subtitle: `${overview.premium_notes} HD notes (₹19)`,
                        Icon: Notebook,
                        accent: isDark
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          : "bg-amber-50 text-amber-700 border-amber-200/70",
                        onClick: () => {
                          setNoteTypeFilter("premium");
                          selectTab("notes");
                        },
                      },
                      {
                        title: "PYQ Papers",
                        subtitle: `${pyqs.length} MP papers`,
                        Icon: ClipboardText,
                        accent: isDark
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200/70",
                        onClick: () => selectTab("pyqs"),
                      },
                      {
                        title: "BodhSetu Topics",
                        subtitle:
                          topicsStats.pending > 0
                            ? `${topicsStats.pending} pending · ${topicsStats.published} live`
                            : `${topicsStats.published} guides live`,
                        Icon: BookOpen,
                        accent: isDark
                          ? "bg-teal-500/15 text-teal-300 border-teal-500/30"
                          : "bg-teal-50 text-[#00796B] border-teal-200",
                        onClick: () => selectTab("topics"),
                      },
                      {
                        title: "Branches",
                        subtitle: `${BRANCHES.length + EXTRA_BRANCH_LIST.length} streams live`,
                        Icon: Stack,
                        accent: isDark
                          ? "bg-[#1B1F27] text-zinc-200 border-[#262A32]"
                          : "bg-[#F2F2EE] text-[#141413] border-[#E4E4E0]",
                        onClick: () => selectTab("analytics"),
                      },
                    ].map((tile) => {
                      const TileIcon = tile.Icon;
                      return (
                        <button
                          key={tile.title}
                          type="button"
                          onClick={tile.onClick}
                          className={`bs-card-interactive p-4 rounded-xl border text-left cursor-pointer flex flex-col justify-between min-h-[124px] group ${
                            isDark
                              ? "bg-[#0D0F12] hover:bg-[#191D24] border-[#22252B] hover:border-teal-500/40"
                              : "bg-[#FAFAF8] hover:bg-white border-[#E4E4E0] hover:border-[#00796B]/50"
                          }`}
                        >
                          <div
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${tile.accent}`}
                          >
                            <TileIcon size={20} weight="duotone" />
                          </div>
                          <div className="mt-4 flex items-end justify-between gap-2">
                            <div>
                              <h4 className={`text-sm font-bold ${headingCls}`}>{tile.title}</h4>
                              <p className={`text-[11px] mt-0.5 ${subTextCls}`}>{tile.subtitle}</p>
                            </div>
                            <ArrowRight
                              size={14}
                              weight="bold"
                              className="text-zinc-400 group-hover:text-teal-500 group-hover:translate-x-1 transition-all duration-150 shrink-0 mb-0.5"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Actions Right Panel */}
                <div className={`p-5 sm:p-6 rounded-2xl border ${cardCls}`}>
                  <h3
                    className={`text-base font-bold flex items-center gap-2 mb-0.5 ${headingCls}`}
                  >
                    <Lightning size={18} weight="duotone" className="text-amber-500" />
                    Quick Actions
                  </h3>
                  <p className={`text-xs mb-4 ${subTextCls}`}>Common admin shortcuts</p>

                  <div className="space-y-2">
                    {[
                      {
                        Icon: BookOpen,
                        label:
                          topicsStats.pending > 0
                            ? `Review BodhSetu Topics (${topicsStats.pending})`
                            : "Manage BodhSetu Topics & UPI",
                        action: () => selectTab("topics"),
                      },
                      {
                        Icon: UploadSimple,
                        label: "Upload Branch Note (Free / ₹19)",
                        action: () => openCreateNote("premium"),
                      },
                      { Icon: Books, label: "Upload Free Book", action: openCreateBook },
                      { Icon: ClipboardText, label: "Upload Free PYQ Paper", action: openCreatePyq },
                      {
                        Icon: ShieldCheck,
                        label: `Manage PYQ Team (${membersCount})`,
                        action: () => selectTab("members"),
                      },
                      {
                        Icon: Users,
                        label: "Manage Students & Premium",
                        action: () => selectTab("users"),
                      },
                      {
                        Icon: Star,
                        label: "View Student Reviews",
                        action: () => selectTab("reviews"),
                      },
                      {
                        Icon: ChartBar,
                        label: "View Live Analytics",
                        action: () => selectTab("analytics"),
                      },
                    ].map((qa, idx) => {
                      const QaIcon = qa.Icon;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={qa.action}
                          className={`group bs-press w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                            isDark
                              ? "bg-[#0D0F12] hover:bg-[#191D24] border-[#22252B] hover:border-teal-500/35 text-zinc-200"
                              : "bg-[#FAFAF8] hover:bg-[#EFEFEC] border-[#E4E4E0] hover:border-[#00796B]/40 text-[#141413]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <QaIcon
                              size={16}
                              weight="duotone"
                              className="text-teal-500 transition-transform duration-150 group-hover:scale-110"
                            />
                            {qa.label}
                          </span>
                          <CaretRight
                            size={13}
                            weight="bold"
                            className="text-zinc-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal-500"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Row: Live Recent Activity */}
              <div className={`p-5 sm:p-6 rounded-2xl border ${cardCls}`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={`text-base font-bold flex items-center gap-2 ${headingCls}`}>
                    <ClockCounterClockwise size={18} weight="duotone" className="text-teal-500" />
                    Recent Activity
                  </h3>
                  <button
                    type="button"
                    onClick={() => selectTab("users")}
                    className={`group inline-flex items-center gap-1 text-xs font-semibold hover:underline cursor-pointer ${
                      isDark ? "text-teal-400" : "text-[#00796B]"
                    }`}
                  >
                    View all students
                    <ArrowRight
                      size={12}
                      weight="bold"
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </button>
                </div>

                {isInitialLoad ? (
                  <div className="space-y-2.5">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className={`h-11 rounded-xl ${shimmerCls}`} />
                    ))}
                  </div>
                ) : recentActivities.length > 0 ? (
                  <div className={`divide-y ${isDark ? "divide-[#22252B]" : "divide-[#EFEFEC]"}`}>
                    {recentActivities.map((act, i) => {
                      const ActIcon = act.Icon;
                      return (
                        <div
                          key={i}
                          className={`py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                            isDark ? "hover:bg-[#191D24]" : "hover:bg-[#FAFAF8]"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${act.badgeCls}`}
                            >
                              <ActIcon size={15} weight="duotone" />
                            </span>
                            <p
                              className={`text-xs sm:text-sm font-medium truncate ${
                                isDark ? "text-zinc-200" : "text-[#141413]"
                              }`}
                            >
                              {act.text}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md shrink-0 ${
                              isDark
                                ? "bg-[#1B1F27] text-zinc-300"
                                : "bg-[#F2F2EE] text-[#52524E]"
                            }`}
                          >
                            {act.tag}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs font-medium text-zinc-400 py-6 text-center">
                    No activity recorded yet.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ================= 2. BOOKS MANAGER (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "books" && (
            <div key="tab-books" className={`bs-fade-up rounded-2xl p-5 sm:p-6 border space-y-4 ${cardCls}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${headingCls}`}>
                    <Books size={20} weight="duotone" className="text-teal-500" />
                    Free Books Library
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                        isDark ? "bg-[#1B1F27] text-zinc-300" : "bg-[#F2F2EE] text-[#52524E]"
                      }`}
                    >
                      {books.length}
                    </span>
                  </h2>
                  <p className={`text-xs mt-0.5 ${subTextCls}`}>
                    Cover thumbnails are stored permanently in PostgreSQL.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <MagnifyingGlass
                      size={14}
                      weight="bold"
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                    />
                    <input
                      type="text"
                      value={bookSearch}
                      onChange={(e) => setBookSearch(e.target.value)}
                      placeholder="Search books..."
                      className={`border rounded-xl pl-8 pr-3.5 py-2 text-xs font-medium outline-none transition ${inputCls}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openCreateBook}
                    className="bs-press bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus size={14} weight="bold" />
                    Upload Book
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr
                      className={`border-b ${
                        isDark ? "border-[#22252B] text-zinc-400" : "border-[#E4E4E0] text-[#6B6B66]"
                      }`}
                    >
                      <th className="py-3 px-2 font-semibold">Cover</th>
                      <th className="py-3 px-2 font-semibold">Title</th>
                      <th className="py-3 px-2 font-semibold">Category</th>
                      <th className="py-3 px-2 font-semibold">Size</th>
                      <th className="py-3 px-2 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? "divide-[#22252B]" : "divide-[#EFEFEC]"}`}>
                    {filteredBooks.map((book) => (
                      <tr
                        key={book.id}
                        className={`transition-colors duration-150 ${
                          isDark ? "hover:bg-[#191D24]" : "hover:bg-[#FAFAF8]"
                        }`}
                      >
                        <td className="py-2.5 px-2">
                          <div
                            className={`w-10 h-14 rounded-lg overflow-hidden border flex items-center justify-center ${
                              isDark
                                ? "bg-[#0D0F12] border-[#262A32]"
                                : "bg-[#FAFAF8] border-[#E4E4E0]"
                            }`}
                          >
                            {isSafeImageSrc(book.thumbnail_path) ? (
                              <img
                                src={book.thumbnail_path}
                                alt={book.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Books size={16} className="text-zinc-400" />
                            )}
                          </div>
                        </td>
                        <td className={`py-2.5 px-2 font-semibold ${headingCls}`}>{book.title}</td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`font-semibold px-2.5 py-1 rounded-md text-[10px] ${
                              isDark
                                ? "bg-teal-500/15 text-teal-300"
                                : "bg-teal-50 text-[#00796B]"
                            }`}
                          >
                            {book.category}
                          </span>
                        </td>
                        <td className={`py-2.5 px-2 font-medium ${subTextCls}`}>
                          {book.file_size || "PDF"}
                        </td>
                        <td className="py-2.5 px-2 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditBook(book)}
                            className={`bs-press font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1 ${
                              isDark
                                ? "text-teal-300 bg-teal-500/15 hover:bg-[#00796B] hover:text-white"
                                : "text-[#00796B] bg-teal-50 hover:bg-[#00796B] hover:text-white"
                            }`}
                          >
                            <PencilSimple size={13} weight="bold" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                kind: "delete_book",
                                id: book.id,
                                title: book.title,
                              })
                            }
                            className={`bs-press font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1 ${
                              isDark
                                ? "text-red-300 bg-red-500/15 hover:bg-red-600 hover:text-white"
                                : "text-red-600 bg-red-50 hover:bg-red-600 hover:text-white"
                            }`}
                          >
                            <Trash size={13} weight="bold" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredBooks.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-zinc-400 font-medium">
                          <p>No books found.</p>
                          {bookSearch && (
                            <button
                              type="button"
                              onClick={() => setBookSearch("")}
                              className="mt-2 text-xs font-semibold text-teal-500 hover:underline cursor-pointer"
                            >
                              Clear search
                            </button>
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 3. BRANCH NOTES MANAGER (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "notes" && (
            <div key="tab-notes" className={`bs-fade-up rounded-2xl p-5 sm:p-6 border space-y-4 ${cardCls}`}>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${headingCls}`}>
                    <FileText size={20} weight="duotone" className="text-teal-500" />
                    Branch Notes
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                        isDark ? "bg-[#1B1F27] text-zinc-300" : "bg-[#F2F2EE] text-[#52524E]"
                      }`}
                    >
                      {notes.length}
                    </span>
                  </h2>
                  <p className={`text-xs mt-0.5 ${subTextCls}`}>
                    Free Short Notes &amp; ₹19 HD Detailed Notes across Engineering, Polytechnic,
                    Pharmacy, MBA, M.Tech &amp; Nursing
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <MagnifyingGlass
                      size={14}
                      weight="bold"
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                    />
                    <input
                      type="text"
                      value={noteSearch}
                      onChange={(e) => setNoteSearch(e.target.value)}
                      placeholder="Search notes..."
                      className={`border rounded-xl pl-8 pr-3.5 py-2 text-xs font-medium outline-none transition ${inputCls}`}
                    />
                  </div>
                  <select
                    value={noteBranchFilter}
                    onChange={(e) => setNoteBranchFilter(e.target.value)}
                    className={`border rounded-xl px-3 py-2 text-xs font-semibold outline-none transition ${inputCls}`}
                  >
                    <option value="all">All Courses &amp; Branches</option>
                    <optgroup label="B.Tech / Engineering">
                      {BRANCHES.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {b.label}
                        </option>
                      ))}
                    </optgroup>
                    {EXTRA_COURSE_GROUPS.map((g) => (
                      <optgroup key={g.group} label={g.group}>
                        {g.branches.map((b) => (
                          <option key={b.slug} value={b.slug}>
                            {b.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <select
                    value={noteTypeFilter}
                    onChange={(e) => setNoteTypeFilter(e.target.value)}
                    className={`border rounded-xl px-3 py-2 text-xs font-semibold outline-none transition ${inputCls}`}
                  >
                    <option value="all">Free + Premium</option>
                    <option value="free">Free Only</option>
                    <option value="premium">Premium (₹19)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openCreateNote("premium")}
                    className="bs-press bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus size={14} weight="bold" />
                    Upload Note
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr
                      className={`border-b ${
                        isDark ? "border-[#22252B] text-zinc-400" : "border-[#E4E4E0] text-[#6B6B66]"
                      }`}
                    >
                      <th className="py-3 px-2 font-semibold">Title</th>
                      <th className="py-3 px-2 font-semibold">Branch</th>
                      <th className="py-3 px-2 font-semibold">Type / Price</th>
                      <th className="py-3 px-2 font-semibold">Pages / Size</th>
                      <th className="py-3 px-2 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? "divide-[#22252B]" : "divide-[#EFEFEC]"}`}>
                    {filteredNotes.map((note) => (
                      <tr
                        key={note.id}
                        className={`transition-colors duration-150 ${
                          isDark ? "hover:bg-[#191D24]" : "hover:bg-[#FAFAF8]"
                        }`}
                      >
                        <td className={`py-3 px-2 font-semibold ${headingCls}`}>{note.title}</td>
                        <td className="py-3 px-2">
                          <span
                            title={String(note.branch || "").toUpperCase()}
                            className={`inline-block font-semibold px-2.5 py-0.5 rounded-md text-[10px] ${
                              isDark ? "bg-[#1B1F27] text-zinc-300" : "bg-[#F2F2EE] text-[#52524E]"
                            }`}
                          >
                            {formatBranchBadge(note.branch)}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          {note.is_premium ? (
                            <span
                              className={`font-semibold px-2.5 py-0.5 rounded-md text-[10px] ${
                                isDark
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "bg-amber-50 text-amber-800 border border-amber-200/70"
                              }`}
                            >
                              Premium · ₹{note.price || 19}
                            </span>
                          ) : (
                            <span
                              className={`font-semibold px-2.5 py-0.5 rounded-md text-[10px] ${
                                isDark
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                              }`}
                            >
                              FREE
                            </span>
                          )}
                        </td>
                        <td className={`py-3 px-2 font-medium ${subTextCls}`}>
                          {note.pages ? `${note.pages}p · ` : ""}
                          {note.file_size || "PDF"}
                        </td>
                        <td className="py-3 px-2 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditNote(note)}
                            className={`bs-press font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1 ${
                              isDark
                                ? "text-teal-300 bg-teal-500/15 hover:bg-[#00796B] hover:text-white"
                                : "text-[#00796B] bg-teal-50 hover:bg-[#00796B] hover:text-white"
                            }`}
                          >
                            <PencilSimple size={13} weight="bold" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                kind: "delete_note",
                                id: note.id,
                                title: note.title,
                              })
                            }
                            className={`bs-press font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1 ${
                              isDark
                                ? "text-red-300 bg-red-500/15 hover:bg-red-600 hover:text-white"
                                : "text-red-600 bg-red-50 hover:bg-red-600 hover:text-white"
                            }`}
                          >
                            <Trash size={13} weight="bold" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredNotes.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-zinc-400 font-medium">
                          <p>No notes found for selected filter.</p>
                          {(noteSearch || noteBranchFilter !== "all" || noteTypeFilter !== "all") && (
                            <button
                              type="button"
                              onClick={() => {
                                setNoteSearch("");
                                setNoteBranchFilter("all");
                                setNoteTypeFilter("all");
                              }}
                              className="mt-2 text-xs font-semibold text-teal-500 hover:underline cursor-pointer"
                            >
                              Clear filters
                            </button>
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 4. PYQ PAPERS MANAGER (SUPER ADMIN + PYQ MEMBERS) ================= */}
          {activeTab === "pyqs" && (
            <div key="tab-pyqs" className="bs-fade-up space-y-4">
              {!isSuperAdmin && (
                <div
                  className={`border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                    isDark
                      ? "bg-teal-950/35 border-teal-500/30 text-teal-200"
                      : "bg-teal-50 border-teal-200 text-[#004D40]"
                  }`}
                >
                  <div>
                    <p className={`font-bold text-sm flex items-center gap-2 ${headingCls}`}>
                      <ClipboardText size={17} weight="duotone" className="text-teal-500" />
                      Welcome, {staffDisplayName || adminEmail} (PYQ Uploader)
                    </p>
                    <p className="mt-1 opacity-85">
                      Aap naye PYQ upload kar sakte hain aur sirf apne upload kiye hue PYQ edit kar
                      sakte hain. Delete aur baaki admin controls restricted hain.
                    </p>
                  </div>
                  <div
                    className={`border px-3.5 py-2 rounded-xl font-semibold shrink-0 tabular-nums ${
                      isDark
                        ? "bg-[#14171C] border-teal-500/30 text-teal-300"
                        : "bg-white border-teal-200 text-[#00796B]"
                    }`}
                  >
                    Your Uploads: {myPyqCount} PDFs
                  </div>
                </div>
              )}

              <div className={`rounded-2xl p-5 sm:p-6 border space-y-4 ${cardCls}`}>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${headingCls}`}>
                      <ClipboardText size={20} weight="duotone" className="text-emerald-500" />
                      PYQ Papers
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                          isDark ? "bg-[#1B1F27] text-zinc-300" : "bg-[#F2F2EE] text-[#52524E]"
                        }`}
                      >
                        {pyqs.length}
                      </span>
                    </h2>
                    <p className={`text-xs mt-0.5 ${subTextCls}`}>
                      MP Colleges (RGPV, UIT, SOIT, MANIT, etc.) — Free &amp; Multi-Branch
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <MagnifyingGlass
                        size={14}
                        weight="bold"
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                      />
                      <input
                        type="text"
                        value={pyqSearch}
                        onChange={(e) => setPyqSearch(e.target.value)}
                        placeholder="Search PYQ..."
                        className={`border rounded-xl pl-8 pr-3.5 py-2 text-xs font-medium outline-none transition ${inputCls}`}
                      />
                    </div>
                    <select
                      value={pyqCollegeFilter}
                      onChange={(e) => setPyqCollegeFilter(e.target.value)}
                      className={`border rounded-xl px-3 py-2 text-xs font-semibold outline-none transition ${inputCls}`}
                    >
                      <option value="all">All MP Colleges</option>
                      {MP_COLLEGES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={pyqBranchFilter}
                      onChange={(e) => setPyqBranchFilter(e.target.value)}
                      className={`border rounded-xl px-3 py-2 text-xs font-semibold outline-none transition ${inputCls}`}
                    >
                      <option value="all">All Courses &amp; Branches</option>
                      <optgroup label="B.Tech / Engineering">
                        {BRANCHES.map((b) => (
                          <option key={b.slug} value={b.slug}>
                            {b.label}
                          </option>
                        ))}
                      </optgroup>
                      {EXTRA_COURSE_GROUPS.map((g) => (
                        <optgroup key={g.group} label={g.group}>
                          {g.branches.map((b) => (
                            <option key={b.slug} value={b.slug}>
                              {b.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={openCreatePyq}
                      className="bs-press bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Plus size={14} weight="bold" />
                      Upload PYQ
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr
                        className={`border-b ${
                          isDark ? "border-[#22252B] text-zinc-400" : "border-[#E4E4E0] text-[#6B6B66]"
                        }`}
                      >
                        <th className="py-3 px-2 font-semibold">Paper Title</th>
                        <th className="py-3 px-2 font-semibold">College</th>
                        <th className="py-3 px-2 font-semibold">Branch / Sem</th>
                        <th className="py-3 px-2 font-semibold">Year / Code</th>
                        <th className="py-3 px-2 font-semibold">Uploaded By</th>
                        <th className="py-3 px-2 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? "divide-[#22252B]" : "divide-[#EFEFEC]"}`}>
                      {filteredPyqs.map((pyq) => {
                        const editable = canEditPyq(pyq);
                        const isMine =
                          String(pyq.uploaded_by || "").trim().toLowerCase() ===
                          adminEmail.trim().toLowerCase();
                        return (
                          <tr
                            key={pyq.id}
                            className={`transition-colors duration-150 ${
                              isDark ? "hover:bg-[#191D24]" : "hover:bg-[#FAFAF8]"
                            }`}
                          >
                            <td className={`py-3 px-2 font-semibold ${headingCls}`}>{pyq.title}</td>
                            <td className={`py-3 px-2 font-medium ${subTextCls}`}>
                              {collegeNameById(pyq.college_id)}
                            </td>
                            <td className="py-3 px-2">
                              <span
                                title={String(pyq.branch || "").toUpperCase()}
                                className={`font-semibold px-2.5 py-0.5 rounded-md text-[10px] ${
                                  isDark
                                    ? "bg-teal-500/15 text-teal-300"
                                    : "bg-teal-50 text-[#00796B]"
                                }`}
                              >
                                {formatBranchBadge(pyq.branch)} · {pyq.semester}
                              </span>
                            </td>
                            <td className={`py-3 px-2 font-medium ${subTextCls}`}>
                              {[pyq.subject_code, pyq.exam_year].filter(Boolean).join(" · ") || "—"}
                            </td>
                            <td className="py-3 px-2">
                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                  isMine
                                    ? isDark
                                      ? "bg-emerald-500/15 text-emerald-300"
                                      : "bg-emerald-50 text-emerald-700"
                                    : isDark
                                    ? "bg-[#1B1F27] text-zinc-300"
                                    : "bg-[#F2F2EE] text-[#52524E]"
                                }`}
                              >
                                {isMine ? "You" : pyq.uploaded_by || "Admin"}
                              </span>
                            </td>
                            <td className="py-3 px-2 text-right space-x-1.5 whitespace-nowrap">
                              {editable ? (
                                <button
                                  type="button"
                                  onClick={() => openEditPyq(pyq)}
                                  className={`bs-press font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1 ${
                                    isDark
                                      ? "text-teal-300 bg-teal-500/15 hover:bg-[#00796B] hover:text-white"
                                      : "text-[#00796B] bg-teal-50 hover:bg-[#00796B] hover:text-white"
                                  }`}
                                >
                                  <PencilSimple size={13} weight="bold" />
                                  Edit
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400 px-2">
                                  <LockSimple size={12} weight="bold" />
                                  Locked
                                </span>
                              )}
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmState({
                                      kind: "delete_pyq",
                                      id: pyq.id,
                                      title: pyq.title,
                                    })
                                  }
                                  className={`bs-press font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1 ${
                                    isDark
                                      ? "text-red-300 bg-red-500/15 hover:bg-red-600 hover:text-white"
                                      : "text-red-600 bg-red-50 hover:bg-red-600 hover:text-white"
                                  }`}
                                >
                                  <Trash size={13} weight="bold" />
                                  Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredPyqs.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-zinc-400 font-medium">
                            <p>No PYQs uploaded yet for this filter.</p>
                            {(pyqSearch || pyqCollegeFilter !== "all" || pyqBranchFilter !== "all") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPyqSearch("");
                                  setPyqCollegeFilter("all");
                                  setPyqBranchFilter("all");
                                }}
                                className="mt-2 text-xs font-semibold text-teal-500 hover:underline cursor-pointer"
                              >
                                Clear filters
                              </button>
                            )}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 4.5 BODHSETU TOPICS WORKSPACE (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "topics" && adminToken && (
            <AdminTopicsPanel
              apiBase={API_BASE}
              adminToken={adminToken}
              isDark={isDark}
              onStatsChange={setTopicsStats}
            />
          )}

          {/* ================= 5. STUDENTS & SUBSCRIPTIONS (SUPER ADMIN ONLY + INSPECTOR DRAWER) ================= */}
          {isSuperAdmin && activeTab === "users" && (
            <div key="tab-users" className={`bs-fade-up rounded-2xl p-5 sm:p-6 border space-y-4 ${cardCls}`}>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${headingCls}`}>
                    <Users size={20} weight="duotone" className="text-teal-500" />
                    Students &amp; Subscriptions
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                        isDark ? "bg-[#1B1F27] text-zinc-300" : "bg-[#F2F2EE] text-[#52524E]"
                      }`}
                    >
                      {users.length}
                    </span>
                  </h2>
                  <p className={`text-xs mt-0.5 ${subTextCls}`}>
                    {overview.premium_users} Yearly Premium · {freeUsersCount} Free Users · Select
                    any row to inspect details
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <MagnifyingGlass
                      size={14}
                      weight="bold"
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                    />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search student name or email..."
                      className={`border rounded-xl pl-8 pr-3.5 py-2 text-xs font-medium outline-none transition ${inputCls}`}
                    />
                  </div>
                  <div
                    className={`flex p-1 rounded-xl border ${
                      isDark
                        ? "bg-[#0D0F12] border-[#262A32]"
                        : "bg-[#F2F2EE] border-[#E4E4E0]"
                    }`}
                  >
                    {(["all", "premium", "free"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setUserPlanFilter(f)}
                        className={`bs-press px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                          userPlanFilter === f
                            ? "bg-[#00796B] text-white"
                            : isDark
                            ? "text-zinc-400 hover:text-white"
                            : "text-[#52524E] hover:text-[#141413]"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr
                      className={`border-b ${
                        isDark ? "border-[#22252B] text-zinc-400" : "border-[#E4E4E0] text-[#6B6B66]"
                      }`}
                    >
                      <th className="py-3 px-2 font-semibold">Student</th>
                      <th className="py-3 px-2 font-semibold">Plan Status</th>
                      <th className="py-3 px-2 font-semibold">Downloads</th>
                      <th className="py-3 px-2 font-semibold">Single Unlocks (₹19)</th>
                      <th className="py-3 px-2 font-semibold text-right">Manual Control</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? "divide-[#22252B]" : "divide-[#EFEFEC]"}`}>
                    {filteredUsers.map((u) => {
                      const isInspected = selectedStudentEmail === u.email;
                      return (
                        <tr
                          key={u.id}
                          onClick={() => setSelectedStudentEmail(u.email)}
                          className={`cursor-pointer transition-colors duration-150 ${
                            isInspected
                              ? isDark
                                ? "bg-teal-500/15"
                                : "bg-teal-50/70"
                              : isDark
                              ? "hover:bg-[#191D24]"
                              : "hover:bg-[#FAFAF8]"
                          }`}
                        >
                          <td className="py-3 px-2">
                            <p className={`font-semibold ${headingCls}`}>{u.name}</p>
                            <p className={`text-[11px] ${subTextCls}`}>{u.email}</p>
                          </td>
                          <td className="py-3 px-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-semibold ${
                                u.is_premium
                                  ? isDark
                                    ? "bg-amber-500/15 text-amber-300"
                                    : "bg-amber-50 text-amber-800 border border-amber-200/80"
                                  : isDark
                                  ? "bg-[#1B1F27] text-zinc-300"
                                  : "bg-[#F2F2EE] text-[#52524E]"
                              }`}
                            >
                              {u.is_premium && <Crown size={11} weight="fill" />}
                              {u.is_premium ? u.plan : "Free User"}
                            </span>
                            {u.is_premium && u.validity !== "-" && (
                              <p className="text-[10px] text-zinc-400 mt-0.5">{u.validity}</p>
                            )}
                          </td>
                          <td className={`py-3 px-2 font-semibold tabular-nums ${headingCls}`}>
                            {u.downloads}
                          </td>
                          <td className={`py-3 px-2 ${subTextCls}`}>
                            {u.unlocked_notes?.length > 0 ? (
                              <span
                                title={u.unlocked_notes.join(", ")}
                                className={`font-semibold ${
                                  isDark ? "text-emerald-400" : "text-emerald-700"
                                }`}
                              >
                                {u.unlocked_notes.length} PDF(s)
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td
                            className="py-3 px-2 text-right whitespace-nowrap space-x-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedStudentEmail(u.email)}
                              className={`bs-press text-[11px] font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer ${
                                isDark
                                  ? "bg-[#1B1F27] text-zinc-200 hover:bg-[#252A34]"
                                  : "bg-[#F2F2EE] text-[#141413] hover:bg-[#E4E4E0]"
                              }`}
                            >
                              Inspect
                            </button>
                            <button
                              type="button"
                              disabled={togglingEmail === u.email}
                              onClick={() =>
                                setConfirmState({
                                  kind: "toggle_premium",
                                  email: u.email,
                                  currentlyPremium: Boolean(u.is_premium),
                                })
                              }
                              className={`bs-press text-[11px] font-semibold px-3 py-1.5 rounded-lg cursor-pointer disabled:opacity-50 ${
                                u.is_premium
                                  ? isDark
                                    ? "bg-red-500/15 text-red-300 hover:bg-red-600 hover:text-white border border-red-500/30"
                                    : "bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-200"
                                  : "bg-[#00796B] text-white hover:bg-[#00695C]"
                              }`}
                            >
                              {togglingEmail === u.email
                                ? "Updating..."
                                : u.is_premium
                                ? "Revoke Premium"
                                : "Activate Yearly"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-zinc-400 font-medium">
                          <p>No students found.</p>
                          {(userSearch || userPlanFilter !== "all") && (
                            <button
                              type="button"
                              onClick={() => {
                                setUserSearch("");
                                setUserPlanFilter("all");
                              }}
                              className="mt-2 text-xs font-semibold text-teal-500 hover:underline cursor-pointer"
                            >
                              Clear filters
                            </button>
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 5.2 TEAM MEMBERS (PYQ-ONLY ACCESS — SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "members" && adminToken && (
            <div key="tab-members" className="bs-fade-up">
              <AdminTeamMembersPanel apiBase={API_BASE} adminToken={adminToken} />
            </div>
          )}

          {/* ================= 5.5 STUDENT REVIEWS & RATINGS (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "reviews" && (
            <div key="tab-reviews" className="bs-fade-up space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${headingCls}`}>
                    <Star size={20} weight="duotone" className="text-amber-500" />
                    Student Reviews &amp; Ratings
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                        isDark ? "bg-[#1B1F27] text-zinc-300" : "bg-[#F2F2EE] text-[#52524E]"
                      }`}
                    >
                      {reviewsCount}
                    </span>
                  </h2>
                  <p className={`text-xs mt-0.5 ${subTextCls}`}>
                    Student feedback across Books, Handwritten Notes, and Platform Experience
                  </p>
                </div>
              </div>
              <AdminReviewsPanel adminEmail={adminEmail} />
            </div>
          )}

          {/* ================= 6. LIVE ANALYTICS TAB (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "analytics" && adminToken && (
            <div key="tab-analytics" className="bs-fade-up">
              <AdminAnalyticsView
                adminToken={adminToken}
                totalUsers={overview.total_users}
                premiumUsers={overview.premium_users}
                branchStats={branchStats}
              />
            </div>
          )}

          {/* ================= 7. ADMIN PROFILE & SECURITY SETTINGS (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "settings" && (
            <div key="tab-settings" className="bs-fade-up grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className={`p-6 rounded-2xl border ${cardCls}`}>
                <h2 className={`text-base font-bold flex items-center gap-2 mb-1 ${headingCls}`}>
                  <GearSix size={18} weight="duotone" className="text-teal-500" />
                  Admin Profile
                </h2>
                <p className={`text-xs mb-5 ${subTextCls}`}>
                  Update your Admin Console display name and avatar photo.
                </p>

                <form onSubmit={handleSaveAdminProfile} className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#0E1014] text-white flex items-center justify-center text-2xl font-bold overflow-hidden shrink-0 border border-[#262A32]">
                      {adminAvatar ? (
                        <img
                          src={adminAvatar}
                          alt="Admin"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        adminName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <label
                      className={`bs-press border px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-2 ${
                        isDark
                          ? "bg-[#0D0F12] hover:bg-[#191D24] border-[#262A32] text-teal-400"
                          : "bg-[#FAFAF8] hover:bg-[#EFEFEC] border-[#E4E4E0] text-[#141413]"
                      }`}
                    >
                      <Camera size={15} weight="duotone" />
                      Change Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAvatarChange}
                      />
                    </label>
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                      Display Name
                    </label>
                    <input
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      className={`w-full border rounded-xl p-2.5 text-sm font-medium outline-none transition ${modalInputCls}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                      Verified Admin Email
                    </label>
                    <input
                      disabled
                      value={adminEmail}
                      className={`w-full border rounded-xl p-2.5 text-sm font-medium opacity-65 ${inputCls}`}
                    />
                  </div>

                  <button
                    type="submit"
                    className="bs-press bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
                  >
                    Save Profile
                  </button>
                </form>
              </div>

              <div className={`p-6 rounded-2xl border space-y-3 ${cardCls}`}>
                <h2 className={`text-base font-bold flex items-center gap-2 ${headingCls}`}>
                  <ShieldCheck size={18} weight="duotone" className="text-emerald-500" />
                  Active Security Controls
                </h2>
                <p className={`text-xs ${subTextCls}`}>
                  Active backend guards protecting staff access, creator payouts, and uploaded study
                  files:
                </p>
                <div className="space-y-2.5 pt-1 text-xs font-medium">
                  {[
                    "Isolated Staff Auth — Separate password login from student OAuth sessions",
                    "Brute-Force Rate Limiting — 5 failed attempts trigger a 15-minute IP lock",
                    "Signed HMAC-SHA256 Staff & Admin Tokens with 7-day expiry",
                    "Role-Locked PYQ Team Access — PBKDF2 password hashing + instant kill-switch",
                    "PDF Magic-Header Verification & private storage isolation for paid notes",
                    "AES-256 Encrypted Creator UPI Payouts with 48-hour modification hold",
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                        isDark
                          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-200"
                          : "bg-emerald-50/70 border-emerald-200/80 text-emerald-900"
                      }`}
                    >
                      <CheckCircle
                        size={16}
                        weight="duotone"
                        className="text-emerald-500 shrink-0 mt-0.5"
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================= RIGHT SLIDE-OVER STUDENT INSPECTOR DRAWER (SUPER ADMIN ONLY) ================= */}
      {isSuperAdmin && selectedStudent && (
        <div
          className="bs-backdrop-fade fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-end"
          onClick={() => setSelectedStudentEmail(null)}
        >
          <div
            className={`bs-drawer-right w-full max-w-md h-full overflow-y-auto p-6 shadow-2xl border-l flex flex-col justify-between ${
              isDark
                ? "bg-[#0E1014] border-[#22252B] text-zinc-100"
                : "bg-white border-[#E4E4E0] text-[#141413]"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#00796B] text-white font-bold text-base flex items-center justify-center shrink-0">
                    {(selectedStudent.name || "S").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className={`text-base font-bold truncate ${headingCls}`}>
                      {selectedStudent.name}
                    </h3>
                    <p className={`text-xs truncate ${subTextCls}`}>{selectedStudent.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close student drawer"
                  onClick={() => setSelectedStudentEmail(null)}
                  className={`bs-press w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                    isDark
                      ? "hover:bg-[#1B1F27] text-zinc-400 hover:text-white"
                      : "hover:bg-[#EFEFEC] text-[#6B6B66] hover:text-[#141413]"
                  }`}
                >
                  <X size={16} weight="bold" />
                </button>
              </div>

              {/* Plan Status Card */}
              <div
                className={`p-4 rounded-xl border ${
                  selectedStudent.is_premium
                    ? isDark
                      ? "bg-amber-500/10 border-amber-500/25"
                      : "bg-amber-50/70 border-amber-200"
                    : isDark
                    ? "bg-[#14171C] border-[#22252B]"
                    : "bg-[#FAFAF8] border-[#E4E4E0]"
                }`}
              >
                <p className={`text-[11px] font-semibold uppercase tracking-wider ${subTextCls}`}>
                  Membership Status
                </p>
                <p className={`text-base font-bold mt-1 flex items-center gap-1.5 ${headingCls}`}>
                  {selectedStudent.is_premium ? (
                    <>
                      <Crown size={17} weight="duotone" className="text-amber-500" />
                      {selectedStudent.plan}
                    </>
                  ) : (
                    "Free Account"
                  )}
                </p>
                {selectedStudent.is_premium && selectedStudent.validity !== "-" && (
                  <p className={`text-xs font-medium mt-1 ${subTextCls}`}>
                    Validity: {selectedStudent.validity}
                  </p>
                )}
              </div>

              {/* Student Quick Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-4 rounded-xl border ${cardCls}`}>
                  <p className={`text-[11px] font-semibold ${subTextCls}`}>Total Downloads</p>
                  <p className={`text-2xl font-bold tabular-nums mt-1 ${headingCls}`}>
                    {selectedStudent.downloads}
                  </p>
                </div>
                <div className={`p-4 rounded-xl border ${cardCls}`}>
                  <p className={`text-[11px] font-semibold ${subTextCls}`}>Single Unlocks (₹19)</p>
                  <p className={`text-2xl font-bold tabular-nums mt-1 ${headingCls}`}>
                    {selectedStudent.unlocked_notes?.length || 0}
                  </p>
                </div>
              </div>

              {/* Unlocked PDFs List */}
              <div className={`p-4 rounded-xl border space-y-2.5 ${cardCls}`}>
                <h4
                  className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 ${subTextCls}`}
                >
                  <Key size={13} weight="duotone" className="text-emerald-500" />
                  Unlocked Single PDFs
                </h4>
                {selectedStudent.unlocked_notes && selectedStudent.unlocked_notes.length > 0 ? (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {selectedStudent.unlocked_notes.map((title: string, idx: number) => (
                      <div
                        key={idx}
                        className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 border ${
                          isDark
                            ? "bg-[#0D0F12] text-emerald-300 border-[#22252B]"
                            : "bg-emerald-50/70 text-emerald-800 border-emerald-200/70"
                        }`}
                      >
                        <FilePdf size={14} weight="duotone" className="shrink-0" />
                        <span className="truncate">{title}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400 font-medium py-2">
                    No individual ₹19 PDF unlocks yet.
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Control Action */}
            <div className="pt-5 mt-5 border-t border-zinc-700/25">
              <button
                type="button"
                disabled={togglingEmail === selectedStudent.email}
                onClick={() =>
                  setConfirmState({
                    kind: "toggle_premium",
                    email: selectedStudent.email,
                    currentlyPremium: Boolean(selectedStudent.is_premium),
                  })
                }
                className={`bs-press w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5 ${
                  selectedStudent.is_premium
                    ? "bg-red-600 hover:bg-red-700 text-white"
                    : "bg-[#00796B] hover:bg-[#00695C] text-white"
                }`}
              >
                {!selectedStudent.is_premium && <Crown size={14} weight="fill" />}
                {togglingEmail === selectedStudent.email
                  ? "Updating..."
                  : selectedStudent.is_premium
                  ? "Revoke Yearly Premium"
                  : "Activate Yearly Premium"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= BOOK MODAL (SUPER ADMIN ONLY) ================= */}
      {isSuperAdmin && showBookModal && (
        <div
          className="bs-backdrop-fade fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => !savingBook && setShowBookModal(false)}
        >
          <div
            className={`bs-modal-pop p-6 rounded-2xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto ${modalBoxCls}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={savingBook}
              aria-label="Close modal"
              onClick={() => setShowBookModal(false)}
              className="bs-press absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-zinc-500/15 text-zinc-400 hover:text-zinc-200 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <X size={16} weight="bold" />
            </button>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Books size={19} weight="duotone" className="text-teal-500" />
              {editingBook ? "Edit Book" : "Upload Free Book"}
            </h2>
            <form onSubmit={handleSaveBook} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                  Book Title
                </label>
                <input
                  required
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  className={`w-full border rounded-xl p-2.5 text-sm font-medium outline-none transition ${modalInputCls}`}
                />
              </div>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>Category</label>
                <select
                  value={bookCategory}
                  onChange={(e) => setBookCategory(e.target.value)}
                  className={`w-full border rounded-xl p-2.5 text-sm font-semibold outline-none transition ${modalInputCls}`}
                >
                  {BOOK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                  Author Name
                </label>
                <input
                  type="text"
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  placeholder="e.g. Divya Prakash Dubey"
                  className={`w-full border rounded-xl p-2.5 text-sm font-medium outline-none transition ${modalInputCls}`}
                />
              </div>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                  Book Description
                </label>
                <textarea
                  rows={3}
                  value={bookDescription}
                  onChange={(e) => setBookDescription(e.target.value)}
                  placeholder="Is book mein kya hai, kiske liye useful hai..."
                  className={`w-full border rounded-xl p-2.5 text-sm font-medium outline-none transition ${modalInputCls}`}
                />
              </div>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                  Cover Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={bookThumbUrl}
                  onChange={(e) => setBookThumbUrl(e.target.value)}
                  placeholder="https://..."
                  className={`w-full border rounded-xl p-2.5 text-xs font-medium outline-none transition ${modalInputCls}`}
                />
              </div>
              <div className="flex gap-3">
                <label
                  className={`bs-press flex-1 border-2 border-dashed rounded-xl p-3.5 text-center cursor-pointer flex flex-col items-center gap-1.5 ${
                    isDark
                      ? "border-[#262A32] hover:border-teal-500/60 hover:bg-[#191D24]"
                      : "border-[#D6D6CF] hover:border-[#00796B] hover:bg-teal-50/30"
                  }`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setBookThumbFile(e.target.files?.[0] || null)}
                  />
                  <ImageIcon size={20} weight="duotone" className="text-teal-500" />
                  <span className="text-[11px] font-semibold text-teal-500 line-clamp-1">
                    {bookThumbFile ? bookThumbFile.name : "Cover Photo"}
                  </span>
                </label>
                <label
                  className={`bs-press flex-1 border-2 border-dashed rounded-xl p-3.5 text-center cursor-pointer flex flex-col items-center gap-1.5 ${
                    isDark
                      ? "border-[#262A32] hover:border-teal-500/60 hover:bg-[#191D24]"
                      : "border-[#D6D6CF] hover:border-[#00796B] hover:bg-teal-50/30"
                  }`}
                >
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => setBookPdfFile(e.target.files?.[0] || null)}
                  />
                  <UploadSimple size={20} weight="duotone" className="text-teal-500" />
                  <span className="text-[11px] font-semibold text-teal-500 line-clamp-1">
                    {bookPdfFile
                      ? bookPdfFile.name
                      : editingBook
                      ? "Replace PDF (Opt)"
                      : "Book PDF"}
                  </span>
                </label>
              </div>
              {savingBook && uploadProgress && (
                <UploadProgressBar progress={uploadProgress} color="blue" />
              )}
              <button
                type="submit"
                disabled={savingBook}
                className="bs-press w-full bg-[#00796B] hover:bg-[#00695C] disabled:opacity-70 text-white font-semibold p-2.5 rounded-xl text-sm cursor-pointer"
              >
                {savingBook
                  ? uploadProgress?.phase === "processing"
                    ? "Saving on server..."
                    : `Uploading ${uploadProgress?.percent ?? 0}%...`
                  : editingBook
                  ? "Save Book Changes"
                  : "Upload Free Book"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= BRANCH NOTE MODAL (SUPER ADMIN ONLY) ================= */}
      {isSuperAdmin && showNoteModal && (
        <div
          className="bs-backdrop-fade fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => !savingNote && setShowNoteModal(false)}
        >
          <div
            className={`bs-modal-pop p-6 rounded-2xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto ${modalBoxCls}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={savingNote}
              aria-label="Close modal"
              onClick={() => setShowNoteModal(false)}
              className="bs-press absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-zinc-500/15 text-zinc-400 hover:text-zinc-200 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <X size={16} weight="bold" />
            </button>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <FileText size={19} weight="duotone" className="text-teal-500" />
              {editingNote ? "Edit Branch Note" : "Upload Branch Note"}
            </h2>
            <form onSubmit={handleSaveNote} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                  Note Title
                </label>
                <input
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="e.g. DBMS Full HD Unit 1-5"
                  className={`w-full border rounded-xl p-2.5 text-sm font-medium outline-none transition ${modalInputCls}`}
                />
              </div>

              <div>
                <BranchMultiSelect value={noteBranch} onChange={setNoteBranch} />
              </div>

              {!editingNote && (
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>Type</label>
                  <select
                    value={noteType}
                    onChange={(e) => setNoteType(e.target.value as "free" | "premium")}
                    className={`w-full border rounded-xl p-2.5 text-sm font-semibold outline-none transition ${modalInputCls}`}
                  >
                    <option value="free">Free Short Notes</option>
                    <option value="premium">Premium HD (₹19)</option>
                  </select>
                </div>
              )}

              <div className="flex gap-3">
                <div className="flex-1">
                  <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                    Total Pages
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={notePages}
                    onChange={(e) => setNotePages(e.target.value)}
                    className={`w-full border rounded-xl p-2.5 text-sm font-semibold outline-none transition ${modalInputCls}`}
                  />
                </div>
                {noteType === "premium" && (
                  <div className="flex-1">
                    <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                      Price (₹)
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      value={notePrice}
                      onChange={(e) => setNotePrice(e.target.value)}
                      className={`w-full border rounded-xl p-2.5 text-sm font-semibold outline-none transition ${modalInputCls}`}
                    />
                  </div>
                )}
              </div>

              {editingNote && (
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                    Cover Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={noteThumbUrl}
                    onChange={(e) => setNoteThumbUrl(e.target.value)}
                    placeholder="https://..."
                    className={`w-full border rounded-xl p-2.5 text-xs font-medium outline-none transition ${modalInputCls}`}
                  />
                </div>
              )}

              <div className="flex gap-3">
                <label
                  className={`bs-press flex-1 border-2 border-dashed rounded-xl p-3.5 text-center cursor-pointer flex flex-col items-center gap-1.5 ${
                    isDark
                      ? "border-[#262A32] hover:border-teal-500/60 hover:bg-[#191D24]"
                      : "border-[#D6D6CF] hover:border-[#00796B] hover:bg-teal-50/30"
                  }`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setNoteThumbFile(e.target.files?.[0] || null)}
                  />
                  <ImageIcon size={20} weight="duotone" className="text-teal-500" />
                  <span className="text-[11px] font-semibold text-teal-500 line-clamp-1">
                    {noteThumbFile ? noteThumbFile.name : "Cover Photo (Opt)"}
                  </span>
                </label>
                <label
                  className={`bs-press flex-1 border-2 border-dashed rounded-xl p-3.5 text-center cursor-pointer flex flex-col items-center gap-1.5 ${
                    isDark
                      ? "border-[#262A32] hover:border-teal-500/60 hover:bg-[#191D24]"
                      : "border-[#D6D6CF] hover:border-[#00796B] hover:bg-teal-50/30"
                  }`}
                >
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => setNotePdfFile(e.target.files?.[0] || null)}
                  />
                  <UploadSimple size={20} weight="duotone" className="text-teal-500" />
                  <span className="text-[11px] font-semibold text-teal-500 line-clamp-1">
                    {notePdfFile
                      ? notePdfFile.name
                      : editingNote
                      ? "Replace PDF (Opt)"
                      : "Select PDF"}
                  </span>
                </label>
              </div>

              {savingNote && uploadProgress && (
                <UploadProgressBar progress={uploadProgress} color="blue" />
              )}
              <button
                type="submit"
                disabled={savingNote}
                className="bs-press w-full bg-[#00796B] hover:bg-[#00695C] disabled:opacity-70 text-white font-semibold p-2.5 rounded-xl text-sm cursor-pointer"
              >
                {savingNote
                  ? uploadProgress?.phase === "processing"
                    ? "Saving on server..."
                    : `Uploading ${uploadProgress?.percent ?? 0}%...`
                  : editingNote
                  ? "Save Note Changes"
                  : "Upload Branch Note"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= PYQ MODAL (SUPER ADMIN + PYQ MEMBERS) ================= */}
      {showPyqModal && (
        <div
          className="bs-backdrop-fade fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => !savingPyq && setShowPyqModal(false)}
        >
          <div
            className={`bs-modal-pop p-6 rounded-2xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto ${modalBoxCls}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={savingPyq}
              aria-label="Close modal"
              onClick={() => setShowPyqModal(false)}
              className="bs-press absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-zinc-500/15 text-zinc-400 hover:text-zinc-200 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <X size={16} weight="bold" />
            </button>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <ClipboardText size={19} weight="duotone" className="text-emerald-500" />
              {editingPyq ? "Edit PYQ Paper" : "Upload Free PYQ"}
            </h2>
            <form onSubmit={handleSavePyq} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                  Paper Title
                </label>
                <input
                  required
                  value={pyqTitle}
                  onChange={(e) => setPyqTitle(e.target.value)}
                  placeholder="e.g. Data Structures Dec 2024"
                  className={`w-full border rounded-xl p-2.5 text-sm font-medium outline-none transition ${modalInputCls}`}
                />
              </div>

              {!editingPyq && (
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                    College / University (MP)
                  </label>
                  <select
                    value={pyqCollege}
                    onChange={(e) => setPyqCollege(e.target.value)}
                    className={`w-full border rounded-xl p-2.5 text-sm font-semibold outline-none transition ${modalInputCls}`}
                  >
                    {MP_COLLEGES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <BranchMultiSelect value={pyqBranch} onChange={setPyqBranch} uppercase />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>Semester</label>
                <select
                  value={pyqSemester}
                  onChange={(e) => setPyqSemester(e.target.value)}
                  className={`w-full border rounded-xl p-2.5 text-sm font-semibold outline-none transition ${modalInputCls}`}
                >
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3">
                <div className="flex-1">
                  <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                    Subject Code (Opt)
                  </label>
                  <input
                    value={pyqSubjectCode}
                    onChange={(e) => setPyqSubjectCode(e.target.value)}
                    placeholder="CS-303"
                    className={`w-full border rounded-xl p-2.5 text-sm font-medium outline-none transition ${modalInputCls}`}
                  />
                </div>
                <div className="flex-1">
                  <label className={`block text-xs font-semibold mb-1 ${subTextCls}`}>
                    Exam Year (Opt)
                  </label>
                  <input
                    value={pyqExamYear}
                    onChange={(e) => setPyqExamYear(e.target.value)}
                    placeholder="Dec 2024"
                    className={`w-full border rounded-xl p-2.5 text-sm font-medium outline-none transition ${modalInputCls}`}
                  />
                </div>
              </div>

              <label
                className={`bs-press flex flex-col items-center gap-1.5 border-2 border-dashed rounded-xl p-4 text-center cursor-pointer ${
                  isDark
                    ? "border-emerald-600/40 hover:border-emerald-500/70 hover:bg-emerald-950/25"
                    : "border-emerald-300 hover:bg-emerald-50/40"
                }`}
              >
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => setPyqPdfFile(e.target.files?.[0] || null)}
                />
                <UploadSimple size={22} weight="duotone" className="text-emerald-500" />
                <span className="text-xs font-semibold text-emerald-500 line-clamp-1">
                  {pyqPdfFile
                    ? pyqPdfFile.name
                    : editingPyq
                    ? "Replace PYQ PDF (Optional)"
                    : "Select PYQ PDF (Required)"}
                </span>
              </label>

              {savingPyq && uploadProgress && (
                <UploadProgressBar progress={uploadProgress} color="green" />
              )}
              <button
                type="submit"
                disabled={savingPyq}
                className="bs-press w-full bg-[#00796B] hover:bg-[#00695C] disabled:opacity-70 text-white font-semibold p-2.5 rounded-xl text-sm cursor-pointer"
              >
                {savingPyq
                  ? uploadProgress?.phase === "processing"
                    ? "Saving on server..."
                    : `Uploading ${uploadProgress?.percent ?? 0}%...`
                  : editingPyq
                  ? "Save PYQ Changes"
                  : "Upload Free PYQ"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= UNIFIED IN-APP CONFIRMATION MODAL ================= */}
      {isSuperAdmin && confirmState && (
        <div
          className="bs-backdrop-fade fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => !isConfirmingAction && setConfirmState(null)}
        >
          <div
            className={`bs-modal-pop p-6 rounded-2xl shadow-2xl max-w-sm w-full space-y-4 ${modalBoxCls}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center ${
                confirmState.kind === "toggle_premium" && !confirmState.currentlyPremium
                  ? isDark
                    ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
                    : "bg-amber-50 border-amber-200 text-amber-600"
                  : isDark
                  ? "bg-red-500/15 border-red-500/30 text-red-400"
                  : "bg-red-50 border-red-200 text-red-600"
              }`}
            >
              {confirmState.kind === "toggle_premium" ? (
                <Crown size={20} weight="duotone" />
              ) : (
                <Trash size={20} weight="duotone" />
              )}
            </div>

            <div>
              <h3 className={`text-base font-bold ${headingCls}`}>
                {confirmState.kind === "delete_book" && "Delete book permanently?"}
                {confirmState.kind === "delete_note" && "Delete branch note permanently?"}
                {confirmState.kind === "delete_pyq" && "Delete PYQ paper permanently?"}
                {confirmState.kind === "toggle_premium" &&
                  (confirmState.currentlyPremium
                    ? "Revoke Yearly Premium?"
                    : "Activate Yearly Premium?")}
              </h3>
              <p className={`text-xs mt-1 leading-relaxed ${subTextCls}`}>
                {confirmState.kind === "toggle_premium" ? (
                  <>
                    {confirmState.currentlyPremium
                      ? "Yearly Premium access will be revoked for "
                      : "1-Year Premium access will be activated for "}
                    <span className={`font-semibold ${headingCls}`}>{confirmState.email}</span>.
                  </>
                ) : (
                  <>
                    <span className={`font-semibold ${headingCls}`}>{confirmState.title}</span>{" "}
                    will be permanently removed and hidden from all students.
                  </>
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isConfirmingAction}
                onClick={() => setConfirmState(null)}
                className={`bs-press py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? "bg-[#1B1F27] hover:bg-[#252A34] text-zinc-200"
                    : "bg-[#F2F2EE] hover:bg-[#E4E4E0] text-[#141413]"
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConfirmingAction}
                onClick={handleConfirmExecute}
                className={`bs-press py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 ${
                  confirmState.kind === "toggle_premium" && !confirmState.currentlyPremium
                    ? "bg-[#00796B] hover:bg-[#00695C]"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {isConfirmingAction
                  ? "Processing..."
                  : confirmState.kind === "toggle_premium"
                  ? confirmState.currentlyPremium
                    ? "Revoke"
                    : "Activate"
                  : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}