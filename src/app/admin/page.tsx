"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import AdminAnalyticsView from "../../components/AdminAnalyticsView";
import AdminReviewsPanel from "../../components/AdminReviewsPanel";
import AdminTeamMembersPanel from "../../components/AdminTeamMembersPanel";
import BranchMultiSelect from "../../components/BranchMultiSelect";
import UploadProgressBar from "../../components/UploadProgressBar";
import { uploadWithProgress, UploadProgressState } from "../../utils/uploadWithProgress";


const API_BASE = "https://api.bodhsetu.in";
const ADMIN_TOKEN_KEY = "bodhsetu_admin_token";
const ADMIN_PROFILE_KEY = "bodhsetu_admin_profile";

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

const ALL_BRANCH_SLUGS = BRANCHES.map((b) => b.slug);
const BRANCH_LABEL_MAP: Record<string, string> = Object.fromEntries(
  BRANCHES.map((b) => [b.slug, b.label])
);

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
  | "users"
  | "members"
  | "reviews"
  | "analytics"
  | "settings";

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
  if (stored === "all" || stored === "all-branches" || stored === "all_branches") return true;
  return parseBranchTokens(stored).includes(target);
}

function formatBranchBadge(raw?: string | null): string {
  const cleaned = String(raw || "").trim().toLowerCase();
  if (!cleaned) return "-";
  if (cleaned === "all" || cleaned === "all-branches" || cleaned === "all_branches") {
    return "All Branches (1st Year)";
  }
  const tokens = parseBranchTokens(cleaned);
  if (tokens.length >= ALL_BRANCH_SLUGS.length) return "All Branches (1st Year)";
  if (tokens.length === 1) return BRANCH_LABEL_MAP[tokens[0]] || tokens[0].toUpperCase();
  if (tokens.length === 2) {
    return `${BRANCH_LABEL_MAP[tokens[0]] || tokens[0].toUpperCase()} & ${
      BRANCH_LABEL_MAP[tokens[1]] || tokens[1].toUpperCase()
    }`;
  }
  return `${BRANCH_LABEL_MAP[tokens[0]] || tokens[0].toUpperCase()} + ${tokens.length - 1} more`;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Dedicated Staff Auth State (Super Admin or PYQ Uploader Member)
  const [authChecking, setAuthChecking] = useState(true);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [staffRole, setStaffRole] = useState<StaffRole>("admin");
  const [staffDisplayName, setStaffDisplayName] = useState<string>("");

  const isSuperAdmin = staffRole === "admin";

  // Admin Profile State (Customizable Name & Photo for Super Admin)
  const [adminName, setAdminName] = useState("Gulshan Kumar Nageshwar");
  const [adminAvatar, setAdminAvatar] = useState<string>("");
  const [profileSavedMsg, setProfileSavedMsg] = useState("");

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
    setShowBookModal(false);
    setShowNoteModal(false);
    setShowPyqModal(false);
  }, []);

  // Ctrl+K Global Search Shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Load saved Admin Profile (Name + Photo)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(ADMIN_PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name) setAdminName(parsed.name);
        if (parsed.avatar) setAdminAvatar(parsed.avatar);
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
  };

  // 2. Role-Aware Live Data Fetcher
  const loadAllAdminData = useCallback(
    async (token: string, role: StaffRole) => {
      setIsLoadingData(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };

        // Restricted PYQ Uploader: ONLY load staff PYQ list (never touch admin-only APIs)
        if (role !== "admin") {
          const pyqsRes = await fetch(`${API_BASE}/api/admin/pyqs/all`, { headers });
          if (pyqsRes.status === 401 || pyqsRes.status === 403) {
            clearSessionState();
            setLoginError("Aapka session expire ho gaya ya Admin ne access band kar diya hai.");
            return;
          }
          const pyqsData = await pyqsRes.json().catch(() => []);
          if (Array.isArray(pyqsData)) setPyqs(pyqsData);
          return;
        }

        // Super Admin: load full console data
        const [ovRes, booksRes, notesRes, pyqsRes, usersRes, reviewsRes, membersRes] =
          await Promise.all([
            fetch(`${API_BASE}/api/admin/overview`, { headers }),
            fetch(`${API_BASE}/api/books/all`),
            fetch(`${API_BASE}/api/admin/branch-notes/all`, { headers }),
            fetch(`${API_BASE}/api/admin/pyqs/all`, { headers }),
            fetch(`${API_BASE}/api/admin/users`, { headers }),
            fetch(`${API_BASE}/api/admin/reviews`).catch(() => null),
            fetch(`${API_BASE}/api/admin/members`, { headers }).catch(() => null),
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
      } catch (err) {
        console.error("Failed loading staff data", err);
      } finally {
        setIsLoadingData(false);
      }
    },
    [clearSessionState]
  );

  useEffect(() => {
    if (!authChecking && adminToken) {
      loadAllAdminData(adminToken, staffRole);
    }
  }, [authChecking, adminToken, staffRole, loadAllAdminData]);

  // Enforce PYQ-only tab guard for restricted members
  useEffect(() => {
    if (!isSuperAdmin && activeTab !== "pyqs") {
      setActiveTab("pyqs");
    }
  }, [isSuperAdmin, activeTab]);

  // Derived Real-Time Metrics
  const totalPdfs = overview.total_books + overview.total_notes + overview.total_pyqs;
  const freeUsersCount = Math.max(0, overview.total_users - overview.premium_users);
  const estRevenue = overview.premium_users * 499 + overview.single_note_unlocks * 19;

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
    const feed: { icon: string; bg: string; text: string; tag: string }[] = [];
    users.slice(0, 3).forEach((u) => {
      feed.push({
        icon: u.is_premium ? "👑" : "👤",
        bg: u.is_premium ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700",
        text: u.is_premium
          ? `Premium Student: ${u.name} (${u.downloads} downloads)`
          : `Registered Student: ${u.name} (${u.downloads} downloads)`,
        tag: u.is_premium ? "Yearly ₹499" : "Free User",
      });
    });
    notes.slice(0, 2).forEach((n) => {
      feed.push({
        icon: n.is_premium ? "💎" : "📄",
        bg: n.is_premium ? "bg-purple-100 text-purple-700" : "bg-green-100 text-green-700",
        text: `${n.is_premium ? "Premium HD Note" : "Free Note"}: ${n.title}`,
        tag: formatBranchBadge(n.branch),
      });
    });
    books.slice(0, 2).forEach((b) => {
      feed.push({
        icon: "📚",
        bg: "bg-indigo-100 text-indigo-700",
        text: `Free Book: ${b.title}`,
        tag: b.category || "Book",
      });
    });
    return feed.slice(0, 6);
  }, [users, notes, books]);

  // Filtered Lists for Tabs (Exact Multi-Branch Token Matching)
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

  // Branch-wise Analytics (Multi-Branch & All-Branches Aware)
  const branchStats = useMemo(() => {
    return BRANCHES.map((b) => {
      const bNotes = notes.filter((n) => matchesBranchFilter(n.branch, b.slug));
      const bPyqs = pyqs.filter((p) => matchesBranchFilter(p.branch, b.slug));
      return {
        label: b.label,
        totalNotes: bNotes.length,
        premiumNotes: bNotes.filter((n) => n.is_premium).length,
        pyqs: bPyqs.length,
      };
    });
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
    if (!editingBook && !bookPdfFile) return alert("Please select a Book PDF.");
    if (!editingBook && !bookThumbFile && !bookThumbUrl.trim()) {
      return alert("Please select a Cover Photo or paste a Cover Image URL.");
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
              await loadAllAdminData(adminToken, staffRole);
              alert(editingBook ? "Book updated! ✅" : "Book uploaded! ✅");
            } else {
              alert(data?.error || data?.detail || "Action failed");
            }
          } catch {
            alert("Server error. Please try again.");
          } finally {
            setSavingBook(false);
            setUploadProgress(null);
          }
        };

  const handleDeleteBook = async (id: number) => {
    if (!adminToken || !isSuperAdmin || !confirm("Delete this Book permanently?")) return;
    const res = await fetch(`${API_BASE}/api/admin/delete-book/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) await loadAllAdminData(adminToken, staffRole);
    else alert("Delete failed");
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
    if (!editingNote && !notePdfFile) return alert("Please select a PDF file.");
    if (!noteBranch.trim()) return alert("Please select at least one branch.");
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
        await loadAllAdminData(adminToken, staffRole);
        alert(editingNote ? "Note updated! ✅" : "Note uploaded! ✅");
      } else {
        alert(data?.error || data?.detail || "Action failed");
      }
    } catch {
      alert("Server error. Please try again.");
    } finally {
      setSavingNote(false);
      setUploadProgress(null);
    }

  };

  const handleDeleteNote = async (id: number) => {
    if (!adminToken || !isSuperAdmin || !confirm("Delete this Note PDF permanently?")) return;
    const res = await fetch(`${API_BASE}/api/branch-notes/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) await loadAllAdminData(adminToken, staffRole);
    else alert("Delete failed");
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
      alert("Aap sirf apne upload kiye hue PYQ edit kar sakte hain.");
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
    if (!editingPyq && !pyqPdfFile) return alert("Please select a PYQ PDF file.");
    if (!pyqBranch.trim()) return alert("Please select at least one branch.");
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
        alert(data.detail);
        return;
      }
      if (res.ok && data?.pyq) {
        setShowPyqModal(false);
        await loadAllAdminData(adminToken, staffRole);
        alert(editingPyq ? "PYQ updated! ✅" : "PYQ uploaded! ✅");
      } else {
        alert(data?.error || data?.detail || "Action failed");
      }
    } catch {
      alert("Server error. Please try again.");
    } finally {
      setSavingPyq(false);
      setUploadProgress(null);
    }

  };

  const handleDeletePyq = async (id: number) => {
    if (!adminToken || !isSuperAdmin || !confirm("Delete this PYQ PDF permanently?")) return;
    const res = await fetch(`${API_BASE}/api/admin/pyqs/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) await loadAllAdminData(adminToken, staffRole);
    else alert("Delete failed");
  };

  const handleTogglePremium = async (email: string, currentlyPremium: boolean) => {
    if (!adminToken || !isSuperAdmin) return;
    const actionLabel = currentlyPremium
      ? "REVOKE Yearly Premium from"
      : "ACTIVATE Yearly Premium (1 Year) for";
    if (!confirm(`Are you sure you want to ${actionLabel} ${email}?`)) return;
    setTogglingEmail(email);
    try {
      const res = await fetch(`${API_BASE}/api/admin/users/toggle-premium`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ email, make_premium: !currentlyPremium }),
      });
      const data = await res.json();
      if (res.ok && !data.error) {
        await loadAllAdminData(adminToken, staffRole);
        alert(data.message || "Updated!");
      } else {
        alert(data.error || data.detail || "Failed to update user");
      }
    } catch {
      alert("Server error");
    } finally {
      setTogglingEmail(null);
    }
  };

  // Admin Profile Save (Name + Avatar)
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAdminAvatar(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAdminProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    localStorage.setItem(
      ADMIN_PROFILE_KEY,
      JSON.stringify({ name: adminName.trim() || "Admin", avatar: adminAvatar })
    );
    setProfileSavedMsg("Admin profile saved! ✅");
    setTimeout(() => setProfileSavedMsg(""), 3000);
  };

  const collegeNameById = (id: string) => MP_COLLEGES.find((c) => c.id === id)?.name || id;

  // ======= LOADING SCREEN =======
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#0A1944] flex flex-col items-center justify-center p-4 text-white">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-400 mb-3"></div>
        <p className="text-sm font-bold text-blue-200">Verifying Staff Session...</p>
      </div>
    );
  }

  // ======= DEDICATED ADMIN / TEAM LOGIN SCREEN =======
  if (!adminToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#061133] via-[#0D2159] to-[#08153B] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-7 sm:p-8 border border-blue-100">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-[#0B1B4D] to-blue-600 text-white rounded-2xl flex items-center justify-center text-3xl mx-auto mb-3 shadow-lg">
              🛡️
            </div>
            <h1 className="text-2xl font-extrabold text-[#0B1B4D]">BodhSetu Staff Console</h1>
            <p className="text-xs font-semibold text-gray-500 mt-1">
              Super Admin &amp; Authorized PYQ Team — Password Protected
            </p>
          </div>

          {loginError && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-xs font-bold p-3 rounded-xl">
              ⚠️ {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-gray-700 mb-1.5">
                Staff / Admin Email
              </label>
              <input
                required
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="username"
                className="w-full border border-gray-200 rounded-xl px-3.5 py-3 text-sm font-semibold text-gray-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-gray-700 mb-1.5">
                Secret Password
              </label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-3 pr-12 text-sm font-semibold text-gray-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500 hover:text-blue-700 cursor-pointer"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-sm shadow-md transition cursor-pointer"
            >
              {isLoggingIn ? "Verifying..." : "🔐 Sign In to Console"}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-100 text-center">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="text-xs font-bold text-gray-500 hover:text-blue-700 transition cursor-pointer"
            >
              ← Back to BodhSetu Student Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ======= ROLE-SCOPED SIDEBAR MENU ITEMS =======
  const navItems: { id: AdminTab; label: string; icon: string; badge?: number }[] = isSuperAdmin
    ? [
        { id: "dashboard", label: "Dashboard", icon: "🏠" },
        { id: "books", label: "Free Books", icon: "📚", badge: books.length },
        { id: "notes", label: "Branch Notes", icon: "📄", badge: notes.length },
        { id: "pyqs", label: "PYQ Papers", icon: "📝", badge: pyqs.length },
        { id: "users", label: "Students & Plans", icon: "👥", badge: users.length },
        { id: "members", label: "Team Members", icon: "🛡️", badge: membersCount },
        { id: "reviews", label: "Student Reviews", icon: "⭐", badge: reviewsCount },
        { id: "analytics", label: "Analytics", icon: "📊" },
        { id: "settings", label: "Admin Profile", icon: "⚙️" },
      ]
    : [{ id: "pyqs", label: "PYQ Papers", icon: "📝", badge: pyqs.length }];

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

  return (
    <div className="min-h-screen bg-[#F3F6FD] font-sans text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ================= DEEP NAVY SIDEBAR ================= */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0A1944] text-white flex flex-col justify-between transition-transform duration-200 shrink-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 overflow-y-auto">
          {/* Brand Logo */}
          <div className="flex items-center justify-between mb-7">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-xl shadow-md">
                📖
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight leading-none">BodhSetu</h1>
                <p className="text-[11px] text-blue-200/80 font-semibold mt-0.5">
                  {isSuperAdmin ? "Admin Panel" : "PYQ Uploader"}
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-blue-200 hover:text-white text-lg font-bold"
            >
              ✕
            </button>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                    active
                      ? "bg-[#1A65F1] text-white shadow-md shadow-blue-900/40"
                      : "text-blue-100/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="text-base">{item.icon}</span>
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        active ? "bg-white/20 text-white" : "bg-white/10 text-blue-200"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Direct Student Website Link */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <button
              onClick={() => router.push("/")}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-blue-200 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <span>🌐</span> Open Student Website ↗
            </button>
          </div>
        </div>

        {/* Bottom Staff Card + Logout */}
        <div className="p-4 border-t border-white/10 bg-[#071336]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-amber-400/20 border border-amber-400/50 flex items-center justify-center overflow-hidden shrink-0">
              {isSuperAdmin && adminAvatar ? (
                <img src={adminAvatar} alt="Admin" className="w-full h-full object-cover" />
              ) : (
                <span className="text-lg">{isSuperAdmin ? "👑" : "📝"}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-white truncate">
                {isSuperAdmin ? adminName : staffDisplayName || adminEmail}
              </p>
              <p className="text-[10px] text-amber-300 font-bold">
                {isSuperAdmin ? "Super Admin" : "PYQ-Only Member"}
              </p>
            </div>
          </div>
          <button
            onClick={handleAdminLogout}
            className="w-full bg-white/10 hover:bg-red-600 text-white text-xs font-bold py-2 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* ================= MAIN CONTENT AREA ================= */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top White Header Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 md:px-7 py-3.5">
          <div className="flex items-center justify-between gap-3">
            {/* Mobile Menu + Global Search */}
            <div className="flex items-center gap-3 flex-1 max-w-xl relative">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 font-bold"
              >
                ☰
              </button>
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                  🔍
                </span>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder={
                    isSuperAdmin
                      ? "Search anything... (PDF, Student, PYQ)  Ctrl + K"
                      : "Search PYQ papers...  Ctrl + K"
                  }
                  className="w-full bg-[#F3F6FD] border border-slate-200 rounded-full pl-10 pr-4 py-2 text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition"
                />

                {/* Global Search Dropdown */}
                {globalResults && (
                  <div className="absolute top-12 left-0 right-0 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 z-50 max-h-80 overflow-y-auto space-y-2">
                    {globalResults.books.length === 0 &&
                      globalResults.notes.length === 0 &&
                      globalResults.pyqs.length === 0 &&
                      globalResults.users.length === 0 && (
                        <p className="text-xs text-slate-400 font-bold text-center py-4">
                          No matching records found.
                        </p>
                      )}
                    {isSuperAdmin &&
                      globalResults.users.map((u) => (
                        <button
                          key={`u-${u.id}`}
                          onClick={() => {
                            setUserSearch(u.email);
                            selectTab("users");
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50 flex items-center justify-between text-xs cursor-pointer"
                        >
                          <span className="font-bold text-slate-800">
                            👤 {u.name} ({u.email})
                          </span>
                          <span className="text-[10px] font-extrabold text-blue-600">
                            {u.is_premium ? "Premium" : "Free"}
                          </span>
                        </button>
                      ))}
                    {isSuperAdmin &&
                      globalResults.notes.map((n) => (
                        <button
                          key={`n-${n.id}`}
                          onClick={() => {
                            setNoteSearch(n.title);
                            selectTab("notes");
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-purple-50 flex items-center justify-between text-xs cursor-pointer"
                        >
                          <span className="font-bold text-slate-800">📄 {n.title}</span>
                          <span className="text-[10px] font-extrabold text-purple-600">
                            {formatBranchBadge(n.branch)}
                          </span>
                        </button>
                      ))}
                    {isSuperAdmin &&
                      globalResults.books.map((b) => (
                        <button
                          key={`b-${b.id}`}
                          onClick={() => {
                            setBookSearch(b.title);
                            selectTab("books");
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50 flex items-center justify-between text-xs cursor-pointer"
                        >
                          <span className="font-bold text-slate-800">📚 {b.title}</span>
                          <span className="text-[10px] font-extrabold text-indigo-600">
                            {b.category}
                          </span>
                        </button>
                      ))}
                    {globalResults.pyqs.map((p) => (
                      <button
                        key={`p-${p.id}`}
                        onClick={() => {
                          setPyqSearch(p.title);
                          selectTab("pyqs");
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-green-50 flex items-center justify-between text-xs cursor-pointer"
                      >
                        <span className="font-bold text-slate-800">📝 {p.title}</span>
                        <span className="text-[10px] font-extrabold text-green-600">
                          {formatBranchBadge(p.branch)} • {p.semester}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => adminToken && loadAllAdminData(adminToken, staffRole)}
                title="Refresh Live Data"
                className="w-9 h-9 rounded-full bg-[#F3F6FD] hover:bg-blue-100 text-slate-700 flex items-center justify-center text-sm transition cursor-pointer"
              >
                🔄
              </button>
              {isSuperAdmin ? (
                <button
                  onClick={() => selectTab("settings")}
                  className="flex items-center gap-2 bg-[#F3F6FD] hover:bg-blue-50 pl-1.5 pr-3 py-1.5 rounded-full border border-slate-200 transition cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-[#0A1944] text-white flex items-center justify-center text-xs font-extrabold overflow-hidden">
                    {adminAvatar ? (
                      <img src={adminAvatar} alt="Admin" className="w-full h-full object-cover" />
                    ) : (
                      adminName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="hidden sm:inline text-xs font-extrabold text-slate-800">
                    Admin
                  </span>
                </button>
              ) : (
                <div className="flex items-center gap-2 bg-indigo-50 pl-1.5 pr-3 py-1.5 rounded-full border border-indigo-200">
                  <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-extrabold">
                    {(staffDisplayName || adminEmail || "M").charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline text-xs font-extrabold text-indigo-800">
                    PYQ Member
                  </span>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="p-4 md:p-7 max-w-[1400px] w-full mx-auto space-y-6">
          {/* ================= 1. DASHBOARD VIEW (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "dashboard" && (
            <>
              {/* Welcome Row + Live Date */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl md:text-3xl font-extrabold text-[#0A1944]">
                    Welcome Back, {adminName.split(" ")[0]}! 👋
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                    Real-time live stats from your BodhSetu PostgreSQL database.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2.5 bg-white px-4 py-2.5 rounded-2xl border border-slate-200/80 shadow-sm self-start sm:self-auto">
                  <span className="text-lg">📅</span>
                  <div>
                    <p className="text-xs font-extrabold text-slate-800 leading-none">
                      {todayLabel.date}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                      {todayLabel.day}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4 Pastel KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div
                  onClick={() => selectTab("notes")}
                  className="bg-gradient-to-br from-[#EEF5FF] to-[#E2EEFF] p-5 rounded-3xl border border-blue-200/60 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-4"
                >
                  <div className="w-13 h-13 rounded-2xl bg-blue-600/15 text-blue-600 flex items-center justify-center text-2xl shrink-0 p-3">
                    📄
                  </div>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-extrabold text-[#0A1944]">
                      {isLoadingData ? "..." : totalPdfs}
                    </h3>
                    <p className="text-xs font-bold text-slate-600">Total PDFs Live</p>
                    <p className="text-[11px] font-bold text-blue-700 mt-1">
                      {overview.total_books} Books • {overview.total_notes} Notes •{" "}
                      {overview.total_pyqs} PYQs
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => selectTab("users")}
                  className="bg-gradient-to-br from-[#EDFCF2] to-[#DCF7E6] p-5 rounded-3xl border border-green-200/60 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-4"
                >
                  <div className="w-13 h-13 rounded-2xl bg-green-600/15 text-green-600 flex items-center justify-center text-2xl shrink-0 p-3">
                    👥
                  </div>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-extrabold text-[#0A1944]">
                      {isLoadingData ? "..." : overview.total_users}
                    </h3>
                    <p className="text-xs font-bold text-slate-600">Total Students</p>
                    <p className="text-[11px] font-bold text-green-700 mt-1">
                      {freeUsersCount} Free • {overview.premium_users} Premium
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => selectTab("analytics")}
                  className="bg-gradient-to-br from-[#F4F0FF] to-[#EAE2FF] p-5 rounded-3xl border border-purple-200/60 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-4"
                >
                  <div className="w-13 h-13 rounded-2xl bg-purple-600/15 text-purple-600 flex items-center justify-center text-2xl shrink-0 p-3">
                    ⬇️
                  </div>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-extrabold text-[#0A1944]">
                      {isLoadingData ? "..." : overview.total_downloads}
                    </h3>
                    <p className="text-xs font-bold text-slate-600">Total Downloads</p>
                    <p className="text-[11px] font-bold text-purple-700 mt-1">
                      🔓 {overview.single_note_unlocks} Single Note Unlocks (₹19)
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => {
                    setUserPlanFilter("premium");
                    selectTab("users");
                  }}
                  className="bg-gradient-to-br from-[#FFF8E7] to-[#FEF0CE] p-5 rounded-3xl border border-amber-200/70 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-4"
                >
                  <div className="w-13 h-13 rounded-2xl bg-amber-500/20 text-amber-600 flex items-center justify-center text-2xl shrink-0 p-3">
                    👑
                  </div>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-extrabold text-[#0A1944]">
                      {isLoadingData ? "..." : overview.premium_users}
                    </h3>
                    <p className="text-xs font-bold text-slate-600">Premium Users</p>
                    <p className="text-[11px] font-bold text-amber-700 mt-1">
                      Est. Revenue: ₹{estRevenue.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Middle Grid: PDF Management Hub (Left) + Quick Actions (Right) */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                {/* PDF Management 4 Colored Cards */}
                <div className="xl:col-span-2 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#0A1944] flex items-center gap-2">
                        <span>📁</span> PDF Management
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">
                        Upload, edit, aur organize karein apna poora study material
                      </p>
                    </div>
                    <button
                      onClick={() => openCreateNote("premium")}
                      className="bg-[#1A65F1] hover:bg-blue-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer flex items-center gap-1.5"
                    >
                      <span>☁️</span> Upload PDF
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <button
                      onClick={() => selectTab("books")}
                      className="p-4 rounded-2xl bg-[#EEF5FF] hover:bg-[#E1EEFF] border border-blue-200/60 text-center transition cursor-pointer flex flex-col items-center justify-between"
                    >
                      <span className="text-3xl mb-2">📚</span>
                      <div>
                        <h4 className="text-sm font-extrabold text-[#0A1944]">Free Books</h4>
                        <p className="text-[11px] text-slate-600 mt-1">
                          {books.length} Books uploaded
                        </p>
                      </div>
                      <span className="mt-3 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                        →
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setNoteTypeFilter("premium");
                        selectTab("notes");
                      }}
                      className="p-4 rounded-2xl bg-[#EDFCF2] hover:bg-[#DDF7E7] border border-green-200/60 text-center transition cursor-pointer flex flex-col items-center justify-between"
                    >
                      <span className="text-3xl mb-2">✒️</span>
                      <div>
                        <h4 className="text-sm font-extrabold text-[#0A1944]">Premium Notes</h4>
                        <p className="text-[11px] text-slate-600 mt-1">
                          {overview.premium_notes} HD Notes (₹19)
                        </p>
                      </div>
                      <span className="mt-3 w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center text-xs font-bold">
                        →
                      </span>
                    </button>

                    <button
                      onClick={() => selectTab("pyqs")}
                      className="p-4 rounded-2xl bg-[#F4F0FF] hover:bg-[#E8E0FF] border border-purple-200/60 text-center transition cursor-pointer flex flex-col items-center justify-between"
                    >
                      <span className="text-3xl mb-2">📝</span>
                      <div>
                        <h4 className="text-sm font-extrabold text-[#0A1944]">PYQ Papers</h4>
                        <p className="text-[11px] text-slate-600 mt-1">
                          {pyqs.length} MP College PYQs
                        </p>
                      </div>
                      <span className="mt-3 w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-bold">
                        →
                      </span>
                    </button>

                    <button
                      onClick={() => selectTab("analytics")}
                      className="p-4 rounded-2xl bg-[#FFF8E7] hover:bg-[#FEEFC9] border border-amber-200/70 text-center transition cursor-pointer flex flex-col items-center justify-between"
                    >
                      <span className="text-3xl mb-2">🗂️</span>
                      <div>
                        <h4 className="text-sm font-extrabold text-[#0A1944]">Branches</h4>
                        <p className="text-[11px] text-slate-600 mt-1">
                          {BRANCHES.length} Engg. Branches
                        </p>
                      </div>
                      <span className="mt-3 w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold">
                        →
                      </span>
                    </button>
                  </div>
                </div>

                {/* Quick Actions Right Panel */}
                <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0A1944] flex items-center gap-2 mb-1">
                    <span>⚡</span> Quick Actions
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mb-4">
                    Manage your platform quickly
                  </p>

                  <div className="space-y-2.5">
                    {[
                      {
                        icon: "📤",
                        label: "Upload Branch Note (Free / ₹19)",
                        action: () => openCreateNote("premium"),
                      },
                      { icon: "📚", label: "Upload Free Book", action: openCreateBook },
                      { icon: "📝", label: "Upload Free PYQ Paper", action: openCreatePyq },
                      {
                        icon: "🛡️",
                        label: `Add / Manage PYQ Team (${membersCount})`,
                        action: () => selectTab("members"),
                      },
                      {
                        icon: "👥",
                        label: "Manage Students & Premium",
                        action: () => selectTab("users"),
                      },
                      {
                        icon: "⭐",
                        label: "View Student Reviews & Ratings",
                        action: () => selectTab("reviews"),
                      },
                      {
                        icon: "📊",
                        label: "View Live Analytics",
                        action: () => selectTab("analytics"),
                      },
                    ].map((qa, idx) => (
                      <button
                        key={idx}
                        onClick={qa.action}
                        className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-[#F6F9FF] hover:bg-blue-50 border border-slate-200/70 text-xs font-extrabold text-slate-800 transition cursor-pointer"
                      >
                        <span className="flex items-center gap-3">
                          <span className="text-base">{qa.icon}</span>
                          {qa.label}
                        </span>
                        <span className="text-slate-400">›</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Row: Live Recent Activity */}
              <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0A1944] flex items-center gap-2">
                    <span>🕒</span> Live Platform Activity
                  </h3>
                  <button
                    onClick={() => selectTab("users")}
                    className="text-xs font-extrabold text-blue-600 hover:underline cursor-pointer"
                  >
                    View All Students →
                  </button>
                </div>

                {recentActivities.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {recentActivities.map((act, i) => (
                      <div key={i} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-sm shrink-0 ${act.bg}`}
                          >
                            {act.icon}
                          </span>
                          <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                            {act.text}
                          </p>
                        </div>
                        <span className="text-[10px] font-extrabold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full shrink-0">
                          {act.tag}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs font-bold text-slate-400 py-6 text-center">
                    No activity recorded yet.
                  </p>
                )}
              </div>
            </>
          )}

          {/* ================= 2. BOOKS MANAGER (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "books" && (
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-[#0A1944]">
                    📚 Free Books Library ({books.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Permanent cover thumbnails database mein save hoti hain.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    placeholder="🔍 Search books..."
                    className="bg-[#F3F6FD] border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={openCreateBook}
                    className="bg-[#1A65F1] hover:bg-blue-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow-sm cursor-pointer"
                  >
                    + Upload Book
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-3 px-2">Cover</th>
                      <th className="py-3 px-2">Title</th>
                      <th className="py-3 px-2">Category</th>
                      <th className="py-3 px-2">Size</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBooks.map((book) => (
                      <tr key={book.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-2">
                          <div className="w-10 h-14 rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                            {book.thumbnail_path ? (
                              <img
                                src={book.thumbnail_path}
                                alt={book.title}
                                className="w-full h-full object-cover"
                              />
                            ) : null}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 font-extrabold text-slate-900">{book.title}</td>
                        <td className="py-2.5 px-2">
                          <span className="bg-blue-50 text-blue-700 font-bold px-2.5 py-1 rounded-full text-[10px]">
                            {book.category}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-slate-500 font-semibold">
                          {book.file_size || "PDF"}
                        </td>
                        <td className="py-2.5 px-2 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => openEditBook(book)}
                            className="text-blue-700 bg-blue-50 hover:bg-blue-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDeleteBook(book.id)}
                            className="text-red-600 bg-red-50 hover:bg-red-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            🗑️ Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredBooks.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-slate-400 font-bold">
                          No books found.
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
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-[#0A1944]">
                    📄 Branch Notes ({notes.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Free Short Notes + ₹19 Private HD Detailed Notes (Multi-Branch Supported)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="🔍 Search notes..."
                    className="bg-[#F3F6FD] border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-blue-500"
                  />
                  <select
                    value={noteBranchFilter}
                    onChange={(e) => setNoteBranchFilter(e.target.value)}
                    className="bg-[#F3F6FD] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  >
                    <option value="all">All Branches</option>
                    {BRANCHES.map((b) => (
                      <option key={b.slug} value={b.slug}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={noteTypeFilter}
                    onChange={(e) => setNoteTypeFilter(e.target.value)}
                    className="bg-[#F3F6FD] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  >
                    <option value="all">Free + Premium</option>
                    <option value="free">Free Only</option>
                    <option value="premium">Premium (₹19)</option>
                  </select>
                  <button
                    onClick={() => openCreateNote("premium")}
                    className="bg-[#1A65F1] hover:bg-blue-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow-sm cursor-pointer"
                  >
                    + Upload Note
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-3 px-2">Title</th>
                      <th className="py-3 px-2">Branch</th>
                      <th className="py-3 px-2">Type / Price</th>
                      <th className="py-3 px-2">Pages / Size</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredNotes.map((note) => (
                      <tr key={note.id} className="hover:bg-slate-50">
                        <td className="py-3 px-2 font-extrabold text-slate-900">{note.title}</td>
                        <td className="py-3 px-2">
                          <span
                            title={String(note.branch || "").toUpperCase()}
                            className="inline-block bg-slate-100 text-slate-700 font-bold px-2.5 py-1 rounded-full text-[10px]"
                          >
                            {formatBranchBadge(note.branch)}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          {note.is_premium ? (
                            <span className="bg-purple-100 text-purple-700 font-extrabold px-2.5 py-1 rounded-full text-[10px]">
                              Premium • ₹{note.price || 19}
                            </span>
                          ) : (
                            <span className="bg-green-100 text-green-700 font-extrabold px-2.5 py-1 rounded-full text-[10px]">
                              FREE
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2 text-slate-500 font-semibold">
                          {note.pages ? `${note.pages}p • ` : ""}
                          {note.file_size || "PDF"}
                        </td>
                        <td className="py-3 px-2 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => openEditNote(note)}
                            className="text-blue-700 bg-blue-50 hover:bg-blue-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDeleteNote(note.id)}
                            className="text-red-600 bg-red-50 hover:bg-red-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            🗑️ Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredNotes.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-slate-400 font-bold">
                          No notes found for selected filter.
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
            <div className="space-y-4">
              {!isSuperAdmin && (
                <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-indigo-900">
                  <div>
                    <p className="font-extrabold text-sm text-[#0A1944]">
                      📝 Welcome, {staffDisplayName || adminEmail} (PYQ Uploader)
                    </p>
                    <p className="mt-0.5 text-indigo-800/90">
                      Aap naye PYQ upload kar sakte hain aur sirf apne upload kiye hue PYQ edit kar
                      sakte hain. Delete aur baaki admin controls restricted hain.
                    </p>
                  </div>
                  <div className="bg-white border border-indigo-200 px-3.5 py-2 rounded-xl font-extrabold text-indigo-700 shrink-0">
                    Your Uploads: {myPyqCount} PDFs
                  </div>
                </div>
              )}

              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#0A1944]">
                      📝 PYQ Papers ({pyqs.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      MP Colleges (RGPV, UIT, SOIT, MANIT, etc.) — 100% Free &amp; Multi-Branch
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={pyqSearch}
                      onChange={(e) => setPyqSearch(e.target.value)}
                      placeholder="🔍 Search PYQ..."
                      className="bg-[#F3F6FD] border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-blue-500"
                    />
                    <select
                      value={pyqCollegeFilter}
                      onChange={(e) => setPyqCollegeFilter(e.target.value)}
                      className="bg-[#F3F6FD] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none"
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
                      className="bg-[#F3F6FD] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                    >
                      <option value="all">All Branches</option>
                      {BRANCHES.map((b) => (
                        <option key={b.label} value={b.label}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={openCreatePyq}
                      className="bg-green-600 hover:bg-green-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow-sm cursor-pointer"
                    >
                      + Upload PYQ
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 px-2">Paper Title</th>
                        <th className="py-3 px-2">College</th>
                        <th className="py-3 px-2">Branch / Sem</th>
                        <th className="py-3 px-2">Year / Code</th>
                        <th className="py-3 px-2">Uploaded By</th>
                        <th className="py-3 px-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPyqs.map((pyq) => {
                        const editable = canEditPyq(pyq);
                        const isMine =
                          String(pyq.uploaded_by || "").trim().toLowerCase() ===
                          adminEmail.trim().toLowerCase();
                        return (
                          <tr key={pyq.id} className="hover:bg-slate-50">
                            <td className="py-3 px-2 font-extrabold text-slate-900">{pyq.title}</td>
                            <td className="py-3 px-2 font-semibold text-slate-700">
                              {collegeNameById(pyq.college_id)}
                            </td>
                            <td className="py-3 px-2">
                              <span
                                title={String(pyq.branch || "").toUpperCase()}
                                className="bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded-full text-[10px]"
                              >
                                {formatBranchBadge(pyq.branch)} • {pyq.semester}
                              </span>
                            </td>
                            <td className="py-3 px-2 text-slate-500 font-semibold">
                              {[pyq.subject_code, pyq.exam_year].filter(Boolean).join(" • ") || "-"}
                            </td>
                            <td className="py-3 px-2">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isMine
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {isMine ? "You" : pyq.uploaded_by || "Admin"}
                              </span>
                            </td>
                            <td className="py-3 px-2 text-right space-x-1.5 whitespace-nowrap">
                              {editable ? (
                                <button
                                  onClick={() => openEditPyq(pyq)}
                                  className="text-blue-700 bg-blue-50 hover:bg-blue-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                                >
                                  ✏️ Edit
                                </button>
                              ) : (
                                <span className="text-[10px] font-bold text-slate-400 px-2">
                                  🔒 Locked
                                </span>
                              )}
                              {isSuperAdmin && (
                                <button
                                  onClick={() => handleDeletePyq(pyq.id)}
                                  className="text-red-600 bg-red-50 hover:bg-red-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                                >
                                  🗑️ Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredPyqs.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400 font-bold">
                            No PYQs uploaded yet for this filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 5. STUDENTS & SUBSCRIPTIONS (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "users" && (
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-[#0A1944]">
                    👥 Students &amp; Subscriptions ({users.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    👑 {overview.premium_users} Yearly Premium • 🆓 {freeUsersCount} Free Users
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="🔍 Search student name or email..."
                    className="bg-[#F3F6FD] border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-blue-500"
                  />
                  <div className="flex bg-[#F3F6FD] p-1 rounded-xl border border-slate-200">
                    {(["all", "premium", "free"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setUserPlanFilter(f)}
                        className={`px-3 py-1 rounded-lg text-xs font-extrabold capitalize transition cursor-pointer ${
                          userPlanFilter === f
                            ? "bg-[#0A1944] text-white"
                            : "text-slate-600 hover:text-slate-900"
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
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-3 px-2">Student</th>
                      <th className="py-3 px-2">Plan Status</th>
                      <th className="py-3 px-2">Downloads</th>
                      <th className="py-3 px-2">Single Unlocks (₹19)</th>
                      <th className="py-3 px-2 text-right">Manual Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="py-3 px-2">
                          <p className="font-extrabold text-slate-900">{u.name}</p>
                          <p className="text-[11px] text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3 px-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                              u.is_premium
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {u.is_premium ? `👑 ${u.plan}` : "Free User"}
                          </span>
                          {u.is_premium && u.validity !== "-" && (
                            <p className="text-[10px] text-slate-400 mt-0.5">{u.validity}</p>
                          )}
                        </td>
                        <td className="py-3 px-2 font-extrabold text-slate-800">{u.downloads}</td>
                        <td className="py-3 px-2 text-slate-600">
                          {u.unlocked_notes?.length > 0 ? (
                            <span
                              title={u.unlocked_notes.join(", ")}
                              className="font-bold text-green-700"
                            >
                              {u.unlocked_notes.length} PDF(s)
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="py-3 px-2 text-right whitespace-nowrap">
                          <button
                            disabled={togglingEmail === u.email}
                            onClick={() => handleTogglePremium(u.email, u.is_premium)}
                            className={`text-[11px] font-extrabold px-3 py-1.5 rounded-lg transition cursor-pointer disabled:opacity-50 ${
                              u.is_premium
                                ? "bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-200"
                                : "bg-[#1A65F1] text-white hover:bg-blue-700 shadow-sm"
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
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-slate-400 font-bold">
                          No students found.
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
            <AdminTeamMembersPanel apiBase={API_BASE} adminToken={adminToken} />
          )}

          {/* ================= 5.5 STUDENT REVIEWS & RATINGS (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "reviews" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-[#0A1944]">
                    ⭐ Student Reviews &amp; Ratings ({reviewsCount})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Live PostgreSQL ratings across Books, Handwritten Notes &amp; Website UI
                  </p>
                </div>
              </div>
              <AdminReviewsPanel adminEmail={adminEmail} />
            </div>
          )}

          {/* ================= 6. LIVE ANALYTICS TAB (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "analytics" && adminToken && (
            <AdminAnalyticsView
              adminToken={adminToken}
              totalUsers={overview.total_users}
              premiumUsers={overview.premium_users}
              branchStats={branchStats}
            />
          )}

          {/* ================= 7. ADMIN PROFILE & SECURITY SETTINGS (SUPER ADMIN ONLY) ================= */}
          {isSuperAdmin && activeTab === "settings" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm">
                <h2 className="text-lg font-extrabold text-[#0A1944] mb-1">⚙️ Admin Profile</h2>
                <p className="text-xs text-slate-500 mb-5">
                  Apna Admin Panel display name aur avatar photo update karein.
                </p>

                <form onSubmit={handleSaveAdminProfile} className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#0A1944] text-white flex items-center justify-center text-2xl font-extrabold overflow-hidden shrink-0">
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
                    <label className="bg-[#F3F6FD] hover:bg-blue-50 border border-slate-200 px-4 py-2 rounded-xl text-xs font-extrabold text-blue-700 cursor-pointer">
                      📷 Change Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAvatarChange}
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Display Name
                    </label>
                    <input
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-bold outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Verified Admin Email
                    </label>
                    <input
                      disabled
                      value={adminEmail}
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl p-2.5 text-sm font-semibold text-slate-500"
                    />
                  </div>

                  {profileSavedMsg && (
                    <p className="text-xs font-extrabold text-green-600">{profileSavedMsg}</p>
                  )}

                  <button className="bg-[#1A65F1] hover:bg-blue-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-sm cursor-pointer">
                    Save Profile
                  </button>
                </form>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
                <h2 className="text-lg font-extrabold text-[#0A1944]">🛡️ Security Status</h2>
                <p className="text-xs text-slate-500">
                  Tumhara Admin Console enterprise-grade protection par chal raha hai:
                </p>
                <div className="space-y-2.5 pt-2 text-xs font-bold text-slate-700">
                  <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-green-800">
                    ✅ Dedicated Password Auth (Student login se 100% alag)
                  </div>
                  <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-green-800">
                    ✅ Brute-Force Rate Limiting (5 failed attempts = 15 min lock)
                  </div>
                  <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-green-800">
                    ✅ Signed HMAC-SHA256 Staff &amp; Admin Tokens (7-day expiry)
                  </div>
                  <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-green-800">
                    ✅ Role-Locked PYQ Team Access (PBKDF2 Password Hash + Instant Kill-Switch)
                  </div>
                  <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-green-800">
                    ✅ PDF Magic-Header Verification &amp; Private Premium Folder
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================= BOOK MODAL (SUPER ADMIN ONLY) ================= */}
      {isSuperAdmin && showBookModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowBookModal(false)}
        >
          <div
            className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowBookModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl"
            >
              ✕
            </button>
            <h2 className="text-xl font-extrabold mb-4">
              {editingBook ? "✏️ Edit Book" : "📚 Upload Free Book"}
            </h2>
            <form onSubmit={handleSaveBook} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Book Title</label>
                <input
                  required
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Category</label>
                <select
                  value={bookCategory}
                  onChange={(e) => setBookCategory(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white"
                >
                  {BOOK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Author Name
                </label>
                <input
                  type="text"
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  placeholder="e.g. Divya Prakash Dubey"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Book Description
                </label>
                <textarea
                  rows={4}
                  value={bookDescription}
                  onChange={(e) => setBookDescription(e.target.value)}
                  placeholder="Is book mein kya hai, kiske liye useful hai..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Cover Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={bookThumbUrl}
                  onChange={(e) => setBookThumbUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex gap-3">
                <label className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-3.5 text-center cursor-pointer hover:bg-gray-50">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setBookThumbFile(e.target.files?.[0] || null)}
                  />
                  <span className="text-xl block">🖼️</span>
                  <span className="text-[10px] font-bold text-blue-600 line-clamp-1">
                    {bookThumbFile ? bookThumbFile.name : "Cover Photo"}
                  </span>
                </label>
                <label className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-3.5 text-center cursor-pointer hover:bg-gray-50">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => setBookPdfFile(e.target.files?.[0] || null)}
                  />
                  <span className="text-xl block">📄</span>
                  <span className="text-[10px] font-bold text-red-600 line-clamp-1">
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
                disabled={savingBook}
                className="w-full bg-[#1A65F1] hover:bg-blue-700 disabled:opacity-70 text-white font-extrabold p-3 rounded-xl text-sm cursor-pointer"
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
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowNoteModal(false)}
        >
          <div
            className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowNoteModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl"
            >
              ✕
            </button>
            <h2 className="text-xl font-extrabold mb-4">
              {editingNote ? "✏️ Edit Branch Note" : "📄 Upload Branch Note"}
            </h2>
            <form onSubmit={handleSaveNote} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Note Title</label>
                <input
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="e.g. DBMS Full HD Unit 1-5"
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <BranchMultiSelect value={noteBranch} onChange={setNoteBranch} />
              </div>

              {!editingNote && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Type</label>
                  <select
                    value={noteType}
                    onChange={(e) => setNoteType(e.target.value as "free" | "premium")}
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white"
                  >
                    <option value="free">Free Short Notes</option>
                    <option value="premium">Premium HD (₹19)</option>
                  </select>
                </div>
              )}

              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Total Pages
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={notePages}
                    onChange={(e) => setNotePages(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold outline-none focus:border-blue-500"
                  />
                </div>
                {noteType === "premium" && (
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Price (₹)</label>
                    <input
                      required
                      type="number"
                      min="1"
                      value={notePrice}
                      onChange={(e) => setNotePrice(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </div>

              {editingNote && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Cover Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={noteThumbUrl}
                    onChange={(e) => setNoteThumbUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div className="flex gap-3">
                <label className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-3.5 text-center cursor-pointer hover:bg-gray-50">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setNoteThumbFile(e.target.files?.[0] || null)}
                  />
                  <span className="text-xl block">🖼️</span>
                  <span className="text-[10px] font-bold text-blue-600 line-clamp-1">
                    {noteThumbFile ? noteThumbFile.name : "Cover Photo (Opt)"}
                  </span>
                </label>
                <label className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-3.5 text-center cursor-pointer hover:bg-gray-50">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => setNotePdfFile(e.target.files?.[0] || null)}
                  />
                  <span className="text-xl block">📄</span>
                  <span className="text-[10px] font-bold text-purple-600 line-clamp-1">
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
                disabled={savingNote}
                className="w-full bg-[#1A65F1] hover:bg-blue-700 disabled:opacity-70 text-white font-extrabold p-3 rounded-xl text-sm cursor-pointer"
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
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowPyqModal(false)}
        >
          <div
            className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowPyqModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl"
            >
              ✕
            </button>
            <h2 className="text-xl font-extrabold mb-4">
              {editingPyq ? "✏️ Edit PYQ Paper" : "📝 Upload Free PYQ"}
            </h2>
            <form onSubmit={handleSavePyq} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Paper Title</label>
                <input
                  required
                  value={pyqTitle}
                  onChange={(e) => setPyqTitle(e.target.value)}
                  placeholder="e.g. Data Structures Dec 2024"
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-green-500"
                />
              </div>

              {!editingPyq && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    College / University (MP)
                  </label>
                  <select
                    value={pyqCollege}
                    onChange={(e) => setPyqCollege(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white"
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
                <label className="block text-xs font-bold text-gray-700 mb-1">Semester</label>
                <select
                  value={pyqSemester}
                  onChange={(e) => setPyqSemester(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white"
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
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Subject Code (Opt)
                  </label>
                  <input
                    value={pyqSubjectCode}
                    onChange={(e) => setPyqSubjectCode(e.target.value)}
                    placeholder="CS-303"
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Exam Year (Opt)
                  </label>
                  <input
                    value={pyqExamYear}
                    onChange={(e) => setPyqExamYear(e.target.value)}
                    placeholder="Dec 2024"
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none"
                  />
                </div>
              </div>

              <label className="block border-2 border-dashed border-green-300 rounded-xl p-4 text-center cursor-pointer hover:bg-green-50/40">
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => setPyqPdfFile(e.target.files?.[0] || null)}
                />
                <span className="text-2xl block">📄</span>
                <span className="text-xs font-bold text-green-700 line-clamp-1">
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
                disabled={savingPyq}
                className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-70 text-white font-extrabold p-3 rounded-xl text-sm cursor-pointer"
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
    </div>
  );
}