"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";

const API_BASE = "https://bodhsetu-backend.onrender.com";
const ADMIN_TOKEN_KEY = "bodhsetu_admin_token";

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

const BOOK_CATEGORIES = [
    "Psychology",
    "Self Growth",
    "Finance",
    "Love & Relationships",
    "Life Philosophy",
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

type AdminTab = "overview" | "books" | "notes" | "pyqs" | "users";

export default function AdminDashboardPage() {
  const router = useRouter();

  // Dedicated Admin Auth State (completely separate from student login)
const [authChecking, setAuthChecking] = useState(true);
const [adminToken, setAdminToken] = useState<string | null>(null);
const [adminEmail, setAdminEmail] = useState<string>("");

  // Admin Login Form State
const [loginEmail, setLoginEmail] = useState("");
const [loginPassword, setLoginPassword] = useState("");
const [showPassword, setShowPassword] = useState(false);
const [loginError, setLoginError] = useState("");
const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Navigation & Global Data
const [activeTab, setActiveTab] = useState<AdminTab>("overview");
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
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Filters
  const [bookSearch, setBookSearch] = useState("");
  const [noteBranchFilter, setNoteBranchFilter] = useState("all");
  const [noteTypeFilter, setNoteTypeFilter] = useState("all");
  const [noteSearch, setNoteSearch] = useState("");
  const [pyqCollegeFilter, setPyqCollegeFilter] = useState("all");
  const [pyqBranchFilter, setPyqBranchFilter] = useState("all");
  const [pyqSearch, setPyqSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [togglingEmail, setTogglingEmail] = useState<string | null>(null);

  // Book Upload / Edit Modal States
  const [showBookModal, setShowBookModal] = useState(false);
  const [editingBook, setEditingBook] = useState<any | null>(null);
    const [bookTitle, setBookTitle] = useState("");
    const [bookCategory, setBookCategory] = useState(BOOK_CATEGORIES[0]);
    const [bookThumbUrl, setBookThumbUrl] = useState("");
    const [bookThumbFile, setBookThumbFile] = useState<File | null>(null);
    const [bookPdfFile, setBookPdfFile] = useState<File | null>(null);
    const [savingBook, setSavingBook] = useState(false);

    // Branch Note Upload / Edit Modal States
    const [showNoteModal, setShowNoteModal] = useState(false);
    const [editingNote, setEditingNote] = useState<any | null>(null);
    const [noteTitle, setNoteTitle] = useState("");
    const [noteBranch, setNoteBranch] = useState("cse");
    const [noteType, setNoteType] = useState<"free" | "premium">("free");
    const [notePages, setNotePages] = useState("25");
    const [notePrice, setNotePrice] = useState("19");
    const [noteThumbUrl, setNoteThumbUrl] = useState("");
    const [noteThumbFile, setNoteThumbFile] = useState<File | null>(null);
    const [notePdfFile, setNotePdfFile] = useState<File | null>(null);
    const [savingNote, setSavingNote] = useState(false);

    // PYQ Upload / Edit Modal States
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

    // 1. Verify Dedicated Admin Session Token on Load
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
            setAdminToken(savedAdminToken);
            setAdminEmail(data.email);
            } else {
            localStorage.removeItem(ADMIN_TOKEN_KEY);
            }
        })
        .catch(() => {
            localStorage.removeItem(ADMIN_TOKEN_KEY);
        })
        .finally(() => setAuthChecking(false));
    }, []);

    // Dedicated Admin Login Handler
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
            localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
            setAdminToken(data.token);
            setAdminEmail(data.email || loginEmail.trim());
            setLoginPassword("");
        } else {
            setLoginError(data?.detail || data?.error || "Galat Admin Email ya Password!");
        }
        } catch {
        setLoginError("Server se connect nahi ho paya. Render backend wake-up ho raha hoga, 10 sec baad try karein.");
        } finally {
        setIsLoggingIn(false);
        }
    };

    const handleAdminLogout = () => {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        setAdminToken(null);
        setAdminEmail("");
        setLoginPassword("");
        setLoginError("");
    };

    // 2. Fetch All Admin Data
    const loadAllAdminData = useCallback(async (token: string) => {
        setIsLoadingData(true);
        try {
        const headers = { Authorization: `Bearer ${token}` };
        const [ovRes, booksRes, notesRes, pyqsRes, usersRes] = await Promise.all([
            fetch(`${API_BASE}/api/admin/overview`, { headers }),
            fetch(`${API_BASE}/api/books/all`),
            fetch(`${API_BASE}/api/admin/branch-notes/all`, { headers }),
            fetch(`${API_BASE}/api/pyqs/`),
            fetch(`${API_BASE}/api/admin/users`, { headers }),
        ]);

        if (ovRes.status === 401 || ovRes.status === 403) {
            localStorage.removeItem(ADMIN_TOKEN_KEY);
            setAdminToken(null);
            return;
        }

        const [ovData, booksData, notesData, pyqsData, usersData] = await Promise.all([
            ovRes.json().catch(() => ({})),
            booksRes.json().catch(() => []),
            notesRes.json().catch(() => []),
            pyqsRes.json().catch(() => []),
            usersRes.json().catch(() => []),
        ]);

        if (ovData && !ovData.error) setOverview(ovData);
        if (Array.isArray(booksData)) setBooks(booksData);
        if (Array.isArray(notesData)) setNotes(notesData);
        if (Array.isArray(pyqsData)) setPyqs(pyqsData);
        if (Array.isArray(usersData)) setUsers(usersData);
        } catch (err) {
        console.error("Failed loading admin data", err);
        } finally {
        setIsLoadingData(false);
        }
    }, []);

    useEffect(() => {
        if (!authChecking && adminToken) {
        loadAllAdminData(adminToken);
        }
    }, [authChecking, adminToken, loadAllAdminData]);

    // Filtered Lists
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
        const branchOk = noteBranchFilter === "all" || String(n.branch || "").toLowerCase() === noteBranchFilter;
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
    const branchOk = pyqBranchFilter === "all" || String(p.branch || "").toUpperCase() === pyqBranchFilter;
    const textOk =
        !q ||
        String(p.title || "").toLowerCase().includes(q) ||
        String(p.subject_code || "").toLowerCase().includes(q) ||
        String(p.exam_year || "").toLowerCase().includes(q);
        return collegeOk && branchOk && textOk;
    });
}, [pyqs, pyqCollegeFilter, pyqBranchFilter, pyqSearch]);

const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
    (u) =>
        String(u.name || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q) ||
        String(u.plan || "").toLowerCase().includes(q)
    );
}, [users, userSearch]);

  // ======= BOOK HANDLERS =======
const openCreateBook = () => {
    setEditingBook(null);
    setBookTitle("");
    setBookCategory(BOOK_CATEGORIES[0]);
    setBookThumbUrl("");
    setBookThumbFile(null);
    setBookPdfFile(null);
        setShowBookModal(true);
    };

    const openEditBook = (book: any) => {
        setEditingBook(book);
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
        if (!adminToken) return;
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

        if (bookThumbFile) {
        formData.append("thumbnail", bookThumbFile);
        } else if (bookThumbUrl.trim() && (!editingBook || bookThumbUrl.trim() !== editingBook.thumbnail_path)) {
        formData.append("thumbnail_url", bookThumbUrl.trim());
        }
        if (bookPdfFile) formData.append("file", bookPdfFile);

        try {
        const url = editingBook
            ? `${API_BASE}/api/admin/update-book/${editingBook.id}`
            : `${API_BASE}/api/admin/upload-book/`;
        const res = await fetch(url, {
            method: editingBook ? "PUT" : "POST",
            headers: { Authorization: `Bearer ${adminToken}` },
            body: formData,
        });
        const data = await res.json();
        if (res.ok && data.book) {
            setShowBookModal(false);
            await loadAllAdminData(adminToken);
            alert(editingBook ? "Book updated! ✅" : "Book uploaded! ✅");
        } else {
            alert(data.error || data.detail || "Action failed");
        }
        } catch {
        alert("Server error. Please try again.");
        } finally {
        setSavingBook(false);
        }
    };

    const handleDeleteBook = async (id: number) => {
        if (!adminToken || !confirm("Delete this Book permanently?")) return;
        const res = await fetch(`${API_BASE}/api/admin/delete-book/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
        await loadAllAdminData(adminToken);
        } else {
        alert("Delete failed");
        }
    };

    // ======= BRANCH NOTE HANDLERS =======
    const openCreateNote = () => {
        setEditingNote(null);
        setNoteTitle("");
        setNoteBranch("cse");
        setNoteType("premium");
        setNotePages("150");
        setNotePrice("19");
        setNoteThumbUrl("");
        setNoteThumbFile(null);
        setNotePdfFile(null);
        setShowNoteModal(true);
    };

    const openEditNote = (note: any) => {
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
        if (!adminToken) return;
        if (!editingNote && !notePdfFile) return alert("Please select a PDF file.");

        setSavingNote(true);
        const formData = new FormData();
        formData.append("title", noteTitle.trim());
        formData.append("pages", notePages || "0");
        formData.append("price", noteType === "premium" ? notePrice || "19" : "0");
        formData.append("admin_email", adminEmail);

        if (!editingNote) {
        formData.append("branch", noteBranch);
        formData.append("note_type", noteType);
        }

        if (noteThumbFile) {
        formData.append("thumbnail", noteThumbFile);
        } else if (editingNote && noteThumbUrl.trim() && noteThumbUrl.trim() !== editingNote.thumbnail_path) {
        formData.append("thumbnail_url", noteThumbUrl.trim());
        }

        if (notePdfFile) formData.append("file", notePdfFile);

        try {
        const url = editingNote
        ? `${API_BASE}/api/branch-notes/${editingNote.id}`
        : `${API_BASE}/api/branch-notes/upload/`;
        const res = await fetch(url, {
            method: editingNote ? "PUT" : "POST",
            headers: { Authorization: `Bearer ${adminToken}` },
            body: formData,
        });
        const data = await res.json();
        if (res.ok && (data.note || data.id || data.title)) {
            setShowNoteModal(false);
            await loadAllAdminData(adminToken);
            alert(editingNote ? "Note updated! ✅" : "Note uploaded! ✅");
        } else {
            alert(data.error || data.detail || "Action failed");
        }
        } catch {
        alert("Server error. Please try again.");
        } finally {
        setSavingNote(false);
        }
    };

    const handleDeleteNote = async (id: number) => {
        if (!adminToken || !confirm("Delete this Note PDF permanently?")) return;
        const res = await fetch(`${API_BASE}/api/branch-notes/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
        await loadAllAdminData(adminToken);
        } else {
        alert("Delete failed");
        }
    };

    // ======= PYQ HANDLERS =======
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
        const res = await fetch(url, {
            method: editingPyq ? "PUT" : "POST",
            headers: { Authorization: `Bearer ${adminToken}` },
            body: formData,
        });
        const data = await res.json();
        if (res.ok && data.pyq) {
            setShowPyqModal(false);
            await loadAllAdminData(adminToken);
            alert(editingPyq ? "PYQ updated! ✅" : "PYQ uploaded! ✅");
        } else {
            alert(data.error || data.detail || "Action failed");
        }
        } catch {
        alert("Server error. Please try again.");
        } finally {
        setSavingPyq(false);
        }
    };

    const handleDeletePyq = async (id: number) => {
        if (!adminToken || !confirm("Delete this PYQ PDF permanently?")) return;
        const res = await fetch(`${API_BASE}/api/admin/pyqs/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
        await loadAllAdminData(adminToken);
        } else {
        alert("Delete failed");
        }
    };

    // ======= USER PREMIUM TOGGLE =======
    const handleTogglePremium = async (email: string, currentlyPremium: boolean) => {
        if (!adminToken) return;
        const actionLabel = currentlyPremium ? "REVOKE Yearly Premium from" : "ACTIVATE Yearly Premium (1 Year) for";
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
            await loadAllAdminData(adminToken);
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

    const collegeNameById = (id: string) =>
        MP_COLLEGES.find((c) => c.id === id)?.name || id;

    // Loading state while verifying existing admin session
    if (authChecking) {
        return (
        <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center p-4 text-white">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-400 mb-3"></div>
            <p className="text-sm font-bold text-slate-300">Checking Admin Session...</p>
        </div>
        );
    }

    // Dedicated Admin Login Screen (completely separate from Student Login)
    if (!adminToken) {
        return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4 font-sans">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-slate-200">
            <div className="text-center mb-6">
                <div className="w-14 h-14 bg-gradient-to-br from-purple-700 to-indigo-800 text-white rounded-2xl flex items-center justify-center text-2xl mx-auto mb-3 shadow-lg">
                🛡️
                </div>
                <h1 className="text-2xl font-extrabold text-gray-900">BodhSetu Admin</h1>
                <p className="text-xs font-semibold text-gray-500 mt-1">
                Restricted Console — Sirf Authorized Admin ke liye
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
                    Admin Email
                </label>
                <input
                    required
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@email.com"
                    autoComplete="username"
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-3 text-sm font-semibold text-gray-900 outline-none focus:border-purple-600 focus:ring-4 focus:ring-purple-50"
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
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-3 pr-12 text-sm font-semibold text-gray-900 outline-none focus:border-purple-600 focus:ring-4 focus:ring-purple-50"
                    />
                    <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500 hover:text-purple-700 cursor-pointer"
                    >
                    {showPassword ? "Hide" : "Show"}
                    </button>
                </div>
                </div>

                <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full bg-purple-700 hover:bg-purple-800 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-sm shadow-md transition cursor-pointer"
                >
                {isLoggingIn ? "Verifying..." : "🔐 Sign In to Admin Console"}
                </button>
            </form>

            <div className="mt-6 pt-4 border-t border-gray-100 text-center">
                <button
                type="button"
                onClick={() => router.push("/")}
                className="text-xs font-bold text-gray-500 hover:text-purple-700 transition cursor-pointer"
                >
                ← Back to BodhSetu Student Website
                </button>
            </div>
            </div>
        </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F4F7FE] font-sans text-gray-900 pb-16">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200 px-4 md:px-8 py-3.5 shadow-sm">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-700 to-indigo-800 text-white rounded-xl flex items-center justify-center text-xl font-bold shadow">
                🛡️
                </div>
                <div>
                <div className="flex items-center gap-2">
                    <h1 className="text-lg md:text-xl font-extrabold text-gray-900 leading-none">
                    BodhSetu Admin Console
                    </h1>
                    <span className="text-[10px] bg-green-100 text-green-700 font-extrabold px-2 py-0.5 rounded-full">
                    SECURED
                    </span>
                </div>
                <p className="text-[11px] text-gray-500 font-semibold mt-0.5 truncate max-w-[180px] sm:max-w-none">
                    {adminEmail}
                </p>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <button
                onClick={() => adminToken && loadAllAdminData(adminToken)}
                className="text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-xl transition cursor-pointer"
                >
                🔄 <span className="hidden sm:inline">Refresh</span>
                </button>
                <button
                onClick={() => router.push("/")}
                className="text-xs font-bold bg-purple-50 hover:bg-purple-100 text-purple-700 px-3 py-2 rounded-xl border border-purple-200 transition cursor-pointer"
                >
                🌐 <span className="hidden sm:inline">Website</span>
                </button>
                <button
                onClick={handleAdminLogout}
                className="text-xs font-bold bg-red-50 hover:bg-red-600 text-red-600 hover:text-white px-3 py-2 rounded-xl border border-red-200 transition cursor-pointer"
                >
                🚪 Logout
                </button>
            </div>
            </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 md:px-8 pt-5">
            {/* Navigation Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-3 mb-5">
            {[
                { id: "overview", label: "📊 Overview" },
                { id: "books", label: `📚 Books (${books.length})` },
                { id: "notes", label: `📄 Branch Notes (${notes.length})` },
                { id: "pyqs", label: `📝 PYQ Papers (${pyqs.length})` },
                { id: "users", label: `👥 Students (${users.length})` },
            ].map((tab) => (
                <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`px-4 py-2.5 rounded-xl text-xs md:text-sm font-extrabold transition shrink-0 cursor-pointer ${
                    activeTab === tab.id
                    ? "bg-purple-700 text-white shadow-md"
                    : "bg-white text-gray-600 border border-gray-200 hover:border-purple-300 hover:text-purple-700"
                }`}
                >
                {tab.label}
                </button>
            ))}
            </div>

            {isLoadingData && activeTab === "overview" ? (
            <div className="flex justify-center py-16">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-700"></div>
            </div>
            ) : null}

        {/* ================= 1. OVERVIEW TAB ================= */}
            {activeTab === "overview" && (
            <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                    <p className="text-xs font-bold text-gray-500">Total Students</p>
                    <h2 className="text-3xl font-extrabold text-gray-900 mt-1">{overview.total_users}</h2>
                    <p className="text-[11px] font-bold text-purple-600 mt-1">
                    👑 {overview.premium_users} Yearly Premium (₹499)
                    </p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                    <p className="text-xs font-bold text-gray-500">Total Downloads</p>
                    <h2 className="text-3xl font-extrabold text-gray-900 mt-1">{overview.total_downloads}</h2>
                    <p className="text-[11px] font-bold text-green-600 mt-1">
                    🔓 {overview.single_note_unlocks} Single Note Unlocks (₹19)
                    </p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                    <p className="text-xs font-bold text-gray-500">Branch Notes</p>
                    <h2 className="text-3xl font-extrabold text-gray-900 mt-1">{overview.total_notes}</h2>
                    <p className="text-[11px] font-bold text-indigo-600 mt-1">
                    {overview.free_notes} Free • {overview.premium_notes} Premium HD
                    </p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                    <p className="text-xs font-bold text-gray-500">Free Library & PYQs</p>
                    <h2 className="text-3xl font-extrabold text-gray-900 mt-1">
                    {overview.total_books + overview.total_pyqs}
                    </h2>
                    <p className="text-[11px] font-bold text-blue-600 mt-1">
                    📚 {overview.total_books} Books • 📝 {overview.total_pyqs} PYQs
                    </p>
                </div>
                </div>

                {/* Quick Upload Actions */}
                <div className="bg-white p-5 md:p-6 rounded-3xl border border-gray-100 shadow-sm">
                <h3 className="text-base font-extrabold text-gray-900 mb-4">Quick Upload Actions</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <button
                    onClick={openCreateNote}
                    className="p-4 rounded-2xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-left transition cursor-pointer"
                    >
                    <span className="text-2xl block mb-1">📄</span>
                    <h4 className="text-sm font-extrabold text-purple-900">+ Upload Branch Note</h4>
                    <p className="text-xs text-purple-700 mt-0.5">Free revision or ₹19 HD Detailed PDF</p>
                    </button>
                    <button
                    onClick={openCreateBook}
                    className="p-4 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-left transition cursor-pointer"
                    >
                    <span className="text-2xl block mb-1">📚</span>
                    <h4 className="text-sm font-extrabold text-blue-900">+ Upload Free Book</h4>
                    <p className="text-xs text-blue-700 mt-0.5">With permanent cover image in DB</p>
                    </button>
                    <button
                    onClick={openCreatePyq}
                    className="p-4 rounded-2xl bg-green-50 hover:bg-green-100 border border-green-200 text-left transition cursor-pointer"
                    >
                    <span className="text-2xl block mb-1">📝</span>
                    <h4 className="text-sm font-extrabold text-green-900">+ Upload Free PYQ</h4>
                    <p className="text-xs text-green-700 mt-0.5">RGPV, UIT, SOIT & MP Colleges</p>
                    </button>
                </div>
                </div>
            </div>
            )}

            {/* ================= 2. BOOKS MANAGER TAB ================= */}
            {activeTab === "books" && (
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <input
                    type="text"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    placeholder="🔍 Search books by title or category..."
                    className="w-full sm:w-80 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold outline-none focus:border-purple-500"
                />
                <button
                    onClick={openCreateBook}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer shrink-0"
                >
                    + Upload New Book
                </button>
                </div>

                <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                    <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                        <th className="py-3 px-2">Cover</th>
                        <th className="py-3 px-2">Title</th>
                        <th className="py-3 px-2">Category</th>
                        <th className="py-3 px-2">Size</th>
                        <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                    {filteredBooks.map((book) => (
                        <tr key={book.id} className="hover:bg-gray-50">
                        <td className="py-2.5 px-2">
                            <div className="w-10 h-14 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                            {book.thumbnail_path ? (
                                <img src={book.thumbnail_path} alt={book.title} className="w-full h-full object-cover" />
                            ) : null}
                            </div>
                        </td>
                        <td className="py-2.5 px-2 font-extrabold text-gray-900">{book.title}</td>
                        <td className="py-2.5 px-2">
                            <span className="bg-blue-50 text-blue-700 font-bold px-2.5 py-1 rounded-full text-[10px]">
                            {book.category}
                            </span>
                        </td>
                        <td className="py-2.5 px-2 text-gray-500 font-semibold">{book.file_size || "PDF"}</td>
                        <td className="py-2.5 px-2 text-right space-x-1.5 whitespace-nowrap">
                            <button
                            onClick={() => openEditBook(book)}
                            className="text-purple-700 bg-purple-50 hover:bg-purple-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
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
                        <td colSpan={5} className="py-10 text-center text-gray-400 font-bold">
                            No books found.
                        </td>
                        </tr>
                    )}
                    </tbody>
                </table>
                </div>
            </div>
            )}

            {/* ================= 3. BRANCH NOTES MANAGER TAB ================= */}
            {activeTab === "notes" && (
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2 flex-1">
                    <input
                    type="text"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="🔍 Search notes..."
                    className="w-full sm:w-56 bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-purple-500"
                    />
                    <select
                    value={noteBranchFilter}
                    onChange={(e) => setNoteBranchFilter(e.target.value)}
                    className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold outline-none"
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
                    className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                    >
                    <option value="all">Free + Premium</option>
                    <option value="free">Free Only</option>
                    <option value="premium">Premium Only (₹19)</option>
                    </select>
                </div>
                <button
                    onClick={openCreateNote}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer shrink-0"
                >
                    + Upload Branch Note
                </button>
                </div>

                <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                    <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                        <th className="py-3 px-2">Title</th>
                        <th className="py-3 px-2">Branch</th>
                        <th className="py-3 px-2">Type / Price</th>
                        <th className="py-3 px-2">Pages / Size</th>
                        <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                    {filteredNotes.map((note) => (
                        <tr key={note.id} className="hover:bg-gray-50">
                        <td className="py-3 px-2 font-extrabold text-gray-900">{note.title}</td>
                        <td className="py-3 px-2 uppercase font-bold text-gray-700">{note.branch}</td>
                        <td className="py-3 px-2">
                            {note.is_premium ? (
                            <span className="bg-indigo-100 text-indigo-700 font-extrabold px-2.5 py-1 rounded-full text-[10px]">
                                Premium • ₹{note.price || 19}
                            </span>
                            ) : (
                            <span className="bg-green-100 text-green-700 font-extrabold px-2.5 py-1 rounded-full text-[10px]">
                                FREE
                            </span>
                            )}
                        </td>
                        <td className="py-3 px-2 text-gray-500 font-semibold">
                            {note.pages ? `${note.pages}p • ` : ""}
                            {note.file_size || "PDF"}
                        </td>
                        <td className="py-3 px-2 text-right space-x-1.5 whitespace-nowrap">
                            <button
                            onClick={() => openEditNote(note)}
                            className="text-purple-700 bg-purple-50 hover:bg-purple-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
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
                        <td colSpan={5} className="py-10 text-center text-gray-400 font-bold">
                            No notes found for selected filter.
                        </td>
                        </tr>
                    )}
                    </tbody>
                </table>
                </div>
            </div>
            )}

            {/* ================= 4. PYQ PAPERS MANAGER TAB ================= */}
            {activeTab === "pyqs" && (
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2 flex-1">
                    <input
                    type="text"
                    value={pyqSearch}
                    onChange={(e) => setPyqSearch(e.target.value)}
                    placeholder="🔍 Search PYQ title, code, year..."
                    className="w-full sm:w-56 bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-purple-500"
                    />
                    <select
                    value={pyqCollegeFilter}
                    onChange={(e) => setPyqCollegeFilter(e.target.value)}
                    className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold outline-none"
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
                    className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                    >
                    <option value="all">All Branches</option>
                    {BRANCHES.map((b) => (
                        <option key={b.label} value={b.label}>
                        {b.label}
                        </option>
                    ))}
                    </select>
                </div>
                <button
                    onClick={openCreatePyq}
                    className="bg-green-600 hover:bg-green-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer shrink-0"
                >
                    + Upload Free PYQ
                </button>
                </div>

                <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                    <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                        <th className="py-3 px-2">Paper Title</th>
                        <th className="py-3 px-2">College</th>
                        <th className="py-3 px-2">Branch / Sem</th>
                        <th className="py-3 px-2">Year / Code</th>
                        <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                    {filteredPyqs.map((pyq) => (
                        <tr key={pyq.id} className="hover:bg-gray-50">
                        <td className="py-3 px-2 font-extrabold text-gray-900">{pyq.title}</td>
                        <td className="py-3 px-2 font-semibold text-gray-700">
                            {collegeNameById(pyq.college_id)}
                        </td>
                        <td className="py-3 px-2">
                            <span className="bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded-full text-[10px]">
                            {pyq.branch} • {pyq.semester}
                            </span>
                        </td>
                        <td className="py-3 px-2 text-gray-500 font-semibold">
                            {[pyq.subject_code, pyq.exam_year].filter(Boolean).join(" • ") || "-"}
                        </td>
                        <td className="py-3 px-2 text-right space-x-1.5 whitespace-nowrap">
                            <button
                            onClick={() => openEditPyq(pyq)}
                            className="text-purple-700 bg-purple-50 hover:bg-purple-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                            >
                            ✏️ Edit
                            </button>
                            <button
                            onClick={() => handleDeletePyq(pyq.id)}
                            className="text-red-600 bg-red-50 hover:bg-red-600 hover:text-white font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                            >
                            🗑️ Delete
                            </button>
                        </td>
                        </tr>
                    ))}
                    {filteredPyqs.length === 0 && (
                        <tr>
                        <td colSpan={5} className="py-10 text-center text-gray-400 font-bold">
                            No PYQs uploaded yet for this filter.
                        </td>
                        </tr>
                    )}
                    </tbody>
                </table>
                </div>
            </div>
            )}

            {/* ================= 5. STUDENTS / USERS TAB ================= */}
            {activeTab === "users" && (
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="🔍 Search student by name, email or plan..."
                    className="w-full sm:w-80 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold outline-none focus:border-purple-500"
                />
                <span className="text-xs font-bold text-gray-500">
                    Showing {filteredUsers.length} of {users.length} students
                </span>
                </div>

                <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                    <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                        <th className="py-3 px-2">Student</th>
                        <th className="py-3 px-2">Plan</th>
                        <th className="py-3 px-2">Downloads</th>
                        <th className="py-3 px-2">Single Unlocks</th>
                        <th className="py-3 px-2 text-right">Premium Control</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                    {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-gray-50">
                        <td className="py-3 px-2">
                            <p className="font-extrabold text-gray-900">{u.name}</p>
                            <p className="text-[11px] text-gray-500">{u.email}</p>
                        </td>
                        <td className="py-3 px-2">
                            <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                                u.is_premium
                                ? "bg-purple-100 text-purple-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                            >
                            {u.is_premium ? `👑 ${u.plan}` : "Free User"}
                            </span>
                            {u.is_premium && u.validity !== "-" && (
                            <p className="text-[10px] text-gray-400 mt-0.5">{u.validity}</p>
                            )}
                        </td>
                        <td className="py-3 px-2 font-bold text-gray-700">{u.downloads}</td>
                        <td className="py-3 px-2 text-gray-600">
                            {u.unlocked_notes?.length > 0 ? (
                            <span title={u.unlocked_notes.join(", ")} className="font-bold text-green-700">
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
                                : "bg-purple-600 text-white hover:bg-purple-700 shadow-sm"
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
                        <td colSpan={5} className="py-10 text-center text-gray-400 font-bold">
                            No students found.
                        </td>
                        </tr>
                    )}
                    </tbody>
                </table>
                </div>
            </div>
            )}
        </div>

        {/* ================= BOOK MODAL (UPLOAD / EDIT) ================= */}
        {showBookModal && (
            <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowBookModal(false)}
            >
            <div
                className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                <button onClick={() => setShowBookModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl">✕</button>
                <h2 className="text-xl font-extrabold mb-4">{editingBook ? "✏️ Edit Book" : "📚 Upload Free Book"}</h2>
                <form onSubmit={handleSaveBook} className="space-y-3.5">
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Book Title</label>
                    <input required value={bookTitle} onChange={(e) => setBookTitle(e.target.value)} className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-blue-500" />
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Category</label>
                    <select value={bookCategory} onChange={(e) => setBookCategory(e.target.value)} className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white">
                    {BOOK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Cover Image URL (Optional)</label>
                    <input type="url" value={bookThumbUrl} onChange={(e) => setBookThumbUrl(e.target.value)} placeholder="https://..." className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-blue-500" />
                </div>
                <div className="flex gap-3">
                    <label className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-3.5 text-center cursor-pointer hover:bg-gray-50">
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => setBookThumbFile(e.target.files?.[0] || null)} />
                    <span className="text-xl block">🖼️</span>
                    <span className="text-[10px] font-bold text-blue-600 line-clamp-1">{bookThumbFile ? bookThumbFile.name : "Cover Photo"}</span>
                    </label>
                    <label className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-3.5 text-center cursor-pointer hover:bg-gray-50">
                    <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => setBookPdfFile(e.target.files?.[0] || null)} />
                    <span className="text-xl block">📄</span>
                    <span className="text-[10px] font-bold text-red-600 line-clamp-1">{bookPdfFile ? bookPdfFile.name : editingBook ? "Replace PDF (Opt)" : "Book PDF"}</span>
                    </label>
                </div>
                <button disabled={savingBook} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold p-3 rounded-xl text-sm cursor-pointer">
                {savingBook ? "Saving..." : editingBook ? "Save Book Changes" : "Upload Free Book"}
                </button>
                </form>
            </div>
            </div>
        )}

        {/* ================= BRANCH NOTE MODAL (UPLOAD / EDIT) ================= */}
        {showNoteModal && (
            <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowNoteModal(false)}
            >
            <div
                className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                <button onClick={() => setShowNoteModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl">✕</button>
                <h2 className="text-xl font-extrabold mb-4">{editingNote ? "✏️ Edit Branch Note" : "📄 Upload Branch Note"}</h2>
                <form onSubmit={handleSaveNote} className="space-y-3.5">
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Note Title</label>
                    <input required value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="e.g. DBMS Full HD Unit 1-5" className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500" />
                </div>

                {!editingNote && (
                    <div className="flex gap-3">
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Branch</label>
                        <select value={noteBranch} onChange={(e) => setNoteBranch(e.target.value)} className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white">
                        {BRANCHES.map((b) => <option key={b.slug} value={b.slug}>{b.label}</option>)}
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Type</label>
                        <select value={noteType} onChange={(e) => setNoteType(e.target.value as "free" | "premium")} className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white">
                        <option value="free">Free Short Notes</option>
                        <option value="premium">Premium HD (₹19)</option>
                        </select>
                    </div>
                    </div>
                )}

                <div className="flex gap-3">
                    <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Total Pages</label>
                    <input type="number" min="0" value={notePages} onChange={(e) => setNotePages(e.target.value)} className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold outline-none focus:border-purple-500" />
                    </div>
                    {noteType === "premium" && (
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Price (₹)</label>
                        <input required type="number" min="1" value={notePrice} onChange={(e) => setNotePrice(e.target.value)} className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold outline-none focus:border-purple-500" />
                    </div>
                    )}
                </div>

                {editingNote && (
                    <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Cover Image URL (Optional)</label>
                    <input type="url" value={noteThumbUrl} onChange={(e) => setNoteThumbUrl(e.target.value)} placeholder="https://..." className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-semibold outline-none focus:border-purple-500" />
                    </div>
                )}

                <div className="flex gap-3">
                    <label className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-3.5 text-center cursor-pointer hover:bg-gray-50">
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => setNoteThumbFile(e.target.files?.[0] || null)} />
                    <span className="text-xl block">🖼️</span>
                    <span className="text-[10px] font-bold text-blue-600 line-clamp-1">{noteThumbFile ? noteThumbFile.name : "Cover Photo (Opt)"}</span>
                    </label>
                    <label className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-3.5 text-center cursor-pointer hover:bg-gray-50">
                    <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => setNotePdfFile(e.target.files?.[0] || null)} />
                    <span className="text-xl block">📄</span>
                    <span className="text-[10px] font-bold text-purple-600 line-clamp-1">{notePdfFile ? notePdfFile.name : editingNote ? "Replace PDF (Opt)" : "Select PDF"}</span>
                    </label>
                </div>
                <button disabled={savingNote} className="w-full bg-purple-600 hover:bg-purple-700 text-white font-extrabold p-3 rounded-xl text-sm cursor-pointer">
                    {savingNote ? "Saving..." : editingNote ? "Save Note Changes" : "Upload Branch Note"}
                </button>
                </form>
            </div>
            </div>
        )}

        {/* ================= PYQ MODAL (UPLOAD / EDIT) ================= */}
        {showPyqModal && (
            <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowPyqModal(false)}
            >
            <div
                className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                <button onClick={() => setShowPyqModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl">✕</button>
                <h2 className="text-xl font-extrabold mb-4">{editingPyq ? "✏️ Edit PYQ Paper" : "📝 Upload Free PYQ"}</h2>
                <form onSubmit={handleSavePyq} className="space-y-3.5">
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Paper Title</label>
                    <input required value={pyqTitle} onChange={(e) => setPyqTitle(e.target.value)} placeholder="e.g. Data Structures Dec 2024" className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-green-500" />
                </div>

                {!editingPyq && (
                    <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">College / University (MP)</label>
                    <select value={pyqCollege} onChange={(e) => setPyqCollege(e.target.value)} className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white">
                        {MP_COLLEGES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    </div>
                )}

                <div className="flex gap-3">
                    <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Branch</label>
                    <select value={pyqBranch} onChange={(e) => setPyqBranch(e.target.value)} className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white">
                        {BRANCHES.map((b) => <option key={b.label} value={b.label}>{b.label}</option>)}
                    </select>
                    </div>
                    <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Semester</label>
                    <select value={pyqSemester} onChange={(e) => setPyqSemester(e.target.value)} className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white">
                        {SEMESTERS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    </div>
                </div>

                <div className="flex gap-3">
                    <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Subject Code (Opt)</label>
                    <input value={pyqSubjectCode} onChange={(e) => setPyqSubjectCode(e.target.value)} placeholder="CS-303" className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none" />
                    </div>
                    <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Exam Year (Opt)</label>
                    <input value={pyqExamYear} onChange={(e) => setPyqExamYear(e.target.value)} placeholder="Dec 2024" className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none" />
                    </div>
                </div>

                <label className="block border-2 border-dashed border-green-300 rounded-xl p-4 text-center cursor-pointer hover:bg-green-50/40">
                    <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => setPyqPdfFile(e.target.files?.[0] || null)} />
                    <span className="text-2xl block">📄</span>
                    <span className="text-xs font-bold text-green-700 line-clamp-1">{pyqPdfFile ? pyqPdfFile.name : editingPyq ? "Replace PYQ PDF (Optional)" : "Select PYQ PDF (Required)"}</span>
                </label>

                <button disabled={savingPyq} className="w-full bg-green-600 hover:bg-green-700 text-white font-extrabold p-3 rounded-xl text-sm cursor-pointer">
                    {savingPyq ? "Saving..." : editingPyq ? "Save PYQ Changes" : "Upload Free PYQ"}
                </button>
                </form>
            </div>
            </div>
        )}
        </div>
    );
}