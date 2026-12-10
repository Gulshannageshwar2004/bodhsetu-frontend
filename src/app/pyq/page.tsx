"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

const API_BASE = "https://bodhsetu-backend.onrender.com";

    interface CollegeItem {
    id: string;
    name: string;
    shortName: string;
    city: string;
    university: string;
    type: "University" | "RGPV Campus" | "Govt / NIT / IIT" | "Private Univ";
    }

    interface StateItem {
    code: string;
    name: string;
    active: boolean;
    colleges: CollegeItem[];
    }

    interface PyqItem {
    id: number;
    title: string;
    state_code: string;
    college_id: string;
    branch: string;
    semester: string;
    exam_year?: string;
    subject_code?: string;
    file_path: string;
    file_size?: string;
    }

    const STATES_DATA: StateItem[] = [
    {
        code: "MP",
        name: "Madhya Pradesh",
        active: true,
        colleges: [
        {
            id: "rgpv-bhopal",
            name: "Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV)",
            shortName: "RGPV Bhopal",
            city: "Bhopal",
            university: "RGPV (All Affiliated Pvt. & Govt. Colleges)",
            type: "University",
        },
        {
            id: "uit-rgpv",
            name: "University Institute of Technology, RGPV",
            shortName: "UIT RGPV",
            city: "Bhopal",
            university: "RGPV Campus (Autonomous)",
            type: "RGPV Campus",
        },
        {
            id: "soit-rgpv",
            name: "School of Information Technology, RGPV",
            shortName: "SOIT RGPV",
            city: "Bhopal",
            university: "RGPV Campus (UTD)",
            type: "RGPV Campus",
        },
        {
            id: "manit-bhopal",
            name: "Maulana Azad National Institute of Technology",
            shortName: "MANIT Bhopal",
            city: "Bhopal",
            university: "NIT Bhopal",
            type: "Govt / NIT / IIT",
        },
        {
            id: "iit-indore",
            name: "Indian Institute of Technology Indore",
            shortName: "IIT Indore",
            city: "Indore",
            university: "IIT Indore",
            type: "Govt / NIT / IIT",
        },
        {
            id: "sgsits-indore",
            name: "Shri G. S. Institute of Technology and Science",
            shortName: "SGSITS Indore",
            city: "Indore",
            university: "RGPV / Autonomous",
            type: "Govt / NIT / IIT",
        },
        {
            id: "iet-davv",
            name: "Institute of Engineering & Technology, DAVV",
            shortName: "IET DAVV",
            city: "Indore",
            university: "DAVV Indore",
            type: "Govt / NIT / IIT",
        },
        {
            id: "mits-gwalior",
            name: "Madhav Institute of Technology & Science",
            shortName: "MITS Gwalior",
            city: "Gwalior",
            university: "Deemed / Autonomous",
            type: "Govt / NIT / IIT",
        },
        {
            id: "jec-jabalpur",
            name: "Jabalpur Engineering College",
            shortName: "JEC Jabalpur",
            city: "Jabalpur",
            university: "RGPV / Autonomous",
            type: "Govt / NIT / IIT",
        },
        {
            id: "medicaps-indore",
            name: "Medi-Caps University",
            shortName: "Medi-Caps Indore",
            city: "Indore",
            university: "Medi-Caps University",
            type: "Private Univ",
        },
        {
            id: "bu-bhopal",
            name: "Barkatullah University",
            shortName: "BU Bhopal",
            city: "Bhopal",
            university: "Barkatullah University",
            type: "University",
        },
        {
            id: "davv-indore",
            name: "Devi Ahilya Vishwavidyalaya",
            shortName: "DAVV Indore",
            city: "Indore",
            university: "DAVV",
            type: "University",
        },
        ],
    },
    { code: "UP", name: "Uttar Pradesh", active: false, colleges: [] },
    { code: "MH", name: "Maharashtra", active: false, colleges: [] },
    { code: "RJ", name: "Rajasthan", active: false, colleges: [] },
    { code: "DL", name: "Delhi NCR", active: false, colleges: [] },
    { code: "CG", name: "Chhattisgarh", active: false, colleges: [] },
    { code: "BR", name: "Bihar", active: false, colleges: [] },
    { code: "GJ", name: "Gujarat", active: false, colleges: [] },
    { code: "HR", name: "Haryana", active: false, colleges: [] },
    { code: "KA", name: "Karnataka", active: false, colleges: [] },
    { code: "TN", name: "Tamil Nadu", active: false, colleges: [] },
    { code: "WB", name: "West Bengal", active: false, colleges: [] },
    ];

    const BRANCHES = ["CSE", "CSE-DS", "CSE-AIML", "IT", "ECE", "ME", "CE", "EE"];
    const SEMESTERS = ["All Sem", "Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5", "Sem 6", "Sem 7", "Sem 8"];
    const UPLOAD_SEMESTERS = ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5", "Sem 6", "Sem 7", "Sem 8"];

    export default function PyqPage() {
    const router = useRouter();

    // Auth & Admin security state (verified via backend Bearer token)
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [authToken, setAuthToken] = useState<string | null>(null);
    const [isAdmin, setIsAdmin] = useState(false);

    // Navigation & filter states
    const [selectedStateCode, setSelectedStateCode] = useState<string>("");
    const [selectedCity, setSelectedCity] = useState<string>("All");
    const [collegeSearch, setCollegeSearch] = useState<string>("");
    const [selectedCollege, setSelectedCollege] = useState<CollegeItem | null>(null);
    const [selectedBranch, setSelectedBranch] = useState<string>("CSE");
    const [selectedSem, setSelectedSem] = useState<string>("All Sem");

    // PYQ list states
    const [pyqs, setPyqs] = useState<PyqItem[]>([]);
    const [isLoadingPyqs, setIsLoadingPyqs] = useState(false);

    // Admin Upload Modal states
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [uploadTitle, setUploadTitle] = useState("");
    const [uploadSubjectCode, setUploadSubjectCode] = useState("");
    const [uploadExamYear, setUploadExamYear] = useState("");
    const [uploadBranch, setUploadBranch] = useState("CSE");
    const [uploadSemester, setUploadSemester] = useState("Sem 1");
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);

    // Admin Edit Modal states
    const [editingPyq, setEditingPyq] = useState<PyqItem | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [editSubjectCode, setEditSubjectCode] = useState("");
    const [editExamYear, setEditExamYear] = useState("");
    const [editBranch, setEditBranch] = useState("CSE");
    const [editSemester, setEditSemester] = useState("Sem 1");
    const [editFile, setEditFile] = useState<File | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);

    // Verify admin via backend token on load
    useEffect(() => {
        const savedEmail = localStorage.getItem("bodhsetu_user_email");
        const savedToken = localStorage.getItem("bodhsetu_auth_token");

        if (savedEmail) setUserEmail(savedEmail);
        if (!savedToken) {
        setIsAdmin(false);
        return;
        }

        setAuthToken(savedToken);
        fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${savedToken}` },
        })
        .then((res) => res.json())
        .then((data) => {
            setIsAdmin(Boolean(data?.authenticated && data?.is_admin));
            if (data?.authenticated && data?.email) {
            setUserEmail(data.email);
            }
        })
        .catch(() => setIsAdmin(false));
    }, []);

    const selectedState = useMemo(
        () => STATES_DATA.find((s) => s.code === selectedStateCode) || null,
        [selectedStateCode]
    );

    const cities = useMemo(() => {
        if (!selectedState) return ["All"];
        const unique = Array.from(new Set(selectedState.colleges.map((c) => c.city)));
        return ["All", ...unique];
    }, [selectedState]);

    const filteredColleges = useMemo(() => {
        if (!selectedState) return [];
        const q = collegeSearch.trim().toLowerCase();
        return selectedState.colleges.filter((c) => {
        const cityMatch = selectedCity === "All" || c.city === selectedCity;
        const textMatch =
            !q ||
            c.name.toLowerCase().includes(q) ||
            c.shortName.toLowerCase().includes(q) ||
            c.city.toLowerCase().includes(q) ||
            c.university.toLowerCase().includes(q);
        return cityMatch && textMatch;
        });
    }, [selectedState, selectedCity, collegeSearch]);

    const fetchPyqs = useCallback(async () => {
        if (!selectedState || !selectedCollege) {
        setPyqs([]);
        return;
        }
        setIsLoadingPyqs(true);
        try {
        const qs = new URLSearchParams({
            state_code: selectedState.code,
            college_id: selectedCollege.id,
            branch: selectedBranch,
            semester: selectedSem,
        });
        const res = await fetch(`${API_BASE}/api/pyqs/?${qs.toString()}`);
        const data = await res.json();
        if (Array.isArray(data)) {
            setPyqs(data);
        } else {
            setPyqs([]);
        }
        } catch {
        setPyqs([]);
        } finally {
        setIsLoadingPyqs(false);
        }
    }, [selectedState, selectedCollege, selectedBranch, selectedSem]);

    useEffect(() => {
        fetchPyqs();
    }, [fetchPyqs]);

    const handleStateSelect = (code: string) => {
        setSelectedStateCode(code);
        setSelectedCity("All");
        setCollegeSearch("");
        setSelectedCollege(null);
        setPyqs([]);
    };

    const openUploadModal = () => {
        setUploadTitle("");
        setUploadSubjectCode("");
        setUploadExamYear("");
        setUploadBranch(selectedBranch);
        setUploadSemester(selectedSem === "All Sem" ? "Sem 1" : selectedSem);
        setUploadFile(null);
        setShowUploadModal(true);
    };

    const handleAdminUploadPyq = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!selectedState || !selectedCollege) return;
        if (!uploadFile) return alert("Please select a PYQ PDF file.");

        const token = authToken || localStorage.getItem("bodhsetu_auth_token");
        if (!token) return alert("Session expired. Please Logout and Login again from Dashboard.");

        setIsUploading(true);
        const formData = new FormData();
        formData.append("title", uploadTitle.trim());
        formData.append("state_code", selectedState.code);
        formData.append("college_id", selectedCollege.id);
        formData.append("branch", uploadBranch);
        formData.append("semester", uploadSemester);
        formData.append("exam_year", uploadExamYear.trim());
        formData.append("subject_code", uploadSubjectCode.trim());
        formData.append("file", uploadFile);

        try {
        const res = await fetch(`${API_BASE}/api/admin/pyqs/upload/`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        });
        const data = await res.json();
        if (res.ok && data.pyq) {
            setShowUploadModal(false);
            setUploadFile(null);
            setSelectedBranch(uploadBranch);
            if (selectedSem !== "All Sem" && selectedSem !== uploadSemester) {
            setSelectedSem(uploadSemester);
            } else {
            fetchPyqs();
            }
            alert("PYQ Uploaded Successfully! ✅");
        } else {
            alert(data.error || data.detail || "Upload failed");
        }
        } catch {
        alert("Error connecting to server. Render backend wake-up ho raha hoga, 10 sec baad try karein.");
        } finally {
        setIsUploading(false);
        }
    };

    const openEditModal = (pyq: PyqItem) => {
        setEditingPyq(pyq);
        setEditTitle(pyq.title || "");
        setEditSubjectCode(pyq.subject_code || "");
        setEditExamYear(pyq.exam_year || "");
        setEditBranch(pyq.branch || selectedBranch);
        setEditSemester(pyq.semester || "Sem 1");
        setEditFile(null);
    };

    const handleAdminUpdatePyq = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!editingPyq) return;

        const token = authToken || localStorage.getItem("bodhsetu_auth_token");
        if (!token) return alert("Session expired. Please Logout and Login again from Dashboard.");

        setIsUpdating(true);
        const formData = new FormData();
        formData.append("title", editTitle.trim());
        formData.append("subject_code", editSubjectCode.trim());
        formData.append("exam_year", editExamYear.trim());
        formData.append("branch", editBranch);
        formData.append("semester", editSemester);
        if (editFile) {
        formData.append("file", editFile);
        }

        try {
        const res = await fetch(`${API_BASE}/api/admin/pyqs/${editingPyq.id}`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        });
        const data = await res.json();
        if (res.ok && data.pyq) {
            setEditingPyq(null);
            setEditFile(null);
            fetchPyqs();
            alert("PYQ Updated Successfully! ✅");
        } else {
            alert(data.error || data.detail || "Update failed");
        }
        } catch {
        alert("Error connecting to server.");
        } finally {
        setIsUpdating(false);
        }
    };

    const handleAdminDeletePyq = async (pyqId: number) => {
        if (!confirm("Are you sure you want to delete this PYQ PDF?")) return;

        const token = authToken || localStorage.getItem("bodhsetu_auth_token");
        if (!token) return alert("Session expired. Please Logout and Login again from Dashboard.");

        try {
        const res = await fetch(`${API_BASE}/api/admin/pyqs/${pyqId}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (res.ok && !data.error) {
            setPyqs((prev) => prev.filter((item) => item.id !== pyqId));
            alert("PYQ deleted successfully!");
        } else {
            alert(data.error || data.detail || "Delete failed");
        }
        } catch {
        alert("Failed to delete PYQ.");
        }
    };

    const handleDownloadPyq = async (pyq: PyqItem) => {
        if (!pyq.file_path) {
        alert("PDF link available nahi hai.");
        return;
        }

        try {
        const check = await fetch(pyq.file_path, { method: "HEAD" });
        if (check.status === 404) {
            alert("⚠️ Admin ne ye PYQ PDF update ya remove kar diya hai. Kripya thodi der baad check karein.");
            return;
        }
        } catch {
        // Allow direct open if HEAD check is skipped
        }

        if (userEmail) {
        const fileTitle = pyq.title.endsWith(".pdf") ? pyq.title : `${pyq.title}.pdf`;
        fetch(`${API_BASE}/api/user/record-download/`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
            email: userEmail,
            title: fileTitle,
            size: pyq.file_size || "PYQ PDF",
            type: "Free PYQ",
            url: pyq.file_path,
            }),
        }).catch(() => {});
        }

        window.open(pyq.file_path, "_blank", "noopener,noreferrer");
    };

    return (
        <div className="min-h-screen bg-[#F4F7FE] p-4 md:p-8 font-sans text-gray-900">
        <div className="max-w-6xl mx-auto">
            {/* Top Header */}
            <div className="flex items-center justify-between bg-white p-4 md:p-5 rounded-2xl shadow-sm border border-gray-100 mb-6 gap-3">
            <div className="flex items-center gap-3">
                <button
                onClick={() => {
                    if (selectedCollege) {
                    setSelectedCollege(null);
                    } else if (selectedState) {
                    setSelectedStateCode("");
                    } else {
                    router.push("/");
                    }
                }}
                className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-700 hover:bg-purple-100 hover:text-purple-700 transition cursor-pointer shrink-0"
                >
                ←
                </button>
                <div>
                <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 leading-none">
                    📝 PYQ Papers
                    </h1>
                    <span className="text-[10px] bg-green-100 text-green-700 font-extrabold px-2.5 py-0.5 rounded-full">
                    100% Free
                    </span>
                    <span className="text-[10px] bg-purple-100 text-purple-700 font-extrabold px-2.5 py-0.5 rounded-full">
                    Madhya Pradesh Focus
                    </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                    Apna State aur College/University chunein — Previous Year Question Papers (Free)
                </p>
                </div>
            </div>

            <button
                onClick={() => router.push("/")}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-purple-700 bg-gray-50 hover:bg-purple-50 px-3.5 py-2 rounded-xl border border-gray-200 transition cursor-pointer"
            >
                🏠 Dashboard
            </button>
            </div>

            {/* Step Indicator */}
            <div className="flex items-center gap-2 text-xs font-bold mb-6 flex-wrap">
            <button
                onClick={() => {
                setSelectedStateCode("");
                setSelectedCollege(null);
                }}
                className={`px-3 py-1.5 rounded-full transition cursor-pointer ${
                !selectedState
                    ? "bg-purple-700 text-white shadow-sm"
                    : "bg-white text-purple-700 border border-purple-200"
                }`}
            >
                1. State {selectedState ? `(${selectedState.name})` : ""}
            </button>
            <span className="text-gray-400">→</span>
            <button
                disabled={!selectedState}
                onClick={() => setSelectedCollege(null)}
                className={`px-3 py-1.5 rounded-full transition ${
                selectedState && !selectedCollege
                    ? "bg-purple-700 text-white shadow-sm cursor-pointer"
                    : selectedCollege
                    ? "bg-white text-purple-700 border border-purple-200 cursor-pointer"
                    : "bg-gray-200/70 text-gray-400 cursor-not-allowed"
                }`}
            >
                2. College {selectedCollege ? `(${selectedCollege.shortName})` : ""}
            </button>
            <span className="text-gray-400">→</span>
            <span
                className={`px-3 py-1.5 rounded-full ${
                selectedCollege
                    ? "bg-purple-700 text-white shadow-sm"
                    : "bg-gray-200/70 text-gray-400"
                }`}
            >
                3. Question Papers
            </span>
            </div>

            {/* STEP 1: STATE SELECTION */}
            {!selectedState && (
            <div className="bg-white rounded-3xl p-5 md:p-6 border border-gray-100 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                    <h2 className="text-lg font-extrabold text-gray-900">Step 1: Apna State Chunein</h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                    Filhaal Madhya Pradesh (MP) colleges live hain; baaki states jald add honge.
                    </p>
                </div>

                <select
                    value={selectedStateCode}
                    onChange={(e) => handleStateSelect(e.target.value)}
                    className="border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-bold text-gray-800 bg-gray-50 outline-none focus:border-purple-500 cursor-pointer"
                >
                    <option value="">-- State Select Karein --</option>
                    {STATES_DATA.map((st) => (
                    <option key={st.code} value={st.code}>
                        {st.name} {st.active ? "(Active)" : "(Coming Soon)"}
                    </option>
                    ))}
                </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {STATES_DATA.map((st) => (
                    <button
                    key={st.code}
                    type="button"
                    onClick={() => handleStateSelect(st.code)}
                    className={`p-4 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-between min-h-[96px] ${
                        st.active
                        ? "bg-gradient-to-br from-purple-600 to-indigo-700 text-white border-purple-600 shadow-md hover:shadow-lg hover:-translate-y-0.5"
                        : "bg-white text-gray-800 border-gray-200 hover:border-purple-300 hover:bg-purple-50/40"
                    }`}
                    >
                    <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-extrabold opacity-80">{st.code}</span>
                        <span
                        className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                            st.active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"
                        }`}
                        >
                        {st.active ? "ACTIVE" : "SOON"}
                        </span>
                    </div>
                    <div className="mt-2">
                        <h3 className="text-sm font-extrabold leading-tight">{st.name}</h3>
                        {st.active && (
                        <p className="text-[10px] text-purple-100 mt-0.5">
                            {st.colleges.length} Colleges / Universities
                        </p>
                        )}
                    </div>
                    </button>
                ))}
                </div>
            </div>
            )}

            {/* STEP 2: COLLEGE SELECTION */}
            {selectedState && !selectedCollege && (
            <div className="bg-white rounded-3xl p-5 md:p-6 border border-gray-100 shadow-sm">
                {selectedState.active ? (
                <>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div>
                        <h2 className="text-lg font-extrabold text-gray-900">
                        Step 2: {selectedState.name} College / University Chunein
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5">
                        RGPV se affiliated sabhi private colleges ke papers RGPV Bhopal card mein cover honge.
                        </p>
                    </div>

                    <div className="relative w-full md:w-72">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">🔍</span>
                        <input
                        type="text"
                        value={collegeSearch}
                        onChange={(e) => setCollegeSearch(e.target.value)}
                        placeholder="Search college, city, RGPV, SOIT..."
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-xs font-semibold outline-none focus:border-purple-500 focus:bg-white"
                        />
                    </div>
                    </div>

                    {/* City Filter Pills */}
                    <div className="flex gap-2 overflow-x-auto pb-3 mb-4">
                    {cities.map((city) => (
                        <button
                        key={city}
                        type="button"
                        onClick={() => setSelectedCity(city)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition cursor-pointer ${
                            selectedCity === city
                            ? "bg-purple-700 text-white shadow-sm"
                            : "bg-gray-100 text-gray-600 hover:bg-purple-50 hover:text-purple-700"
                        }`}
                        >
                        {city}
                        </button>
                    ))}
                    </div>

                    {filteredColleges.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredColleges.map((college) => (
                        <button
                            key={college.id}
                            type="button"
                            onClick={() => setSelectedCollege(college)}
                            className="p-4 rounded-2xl border border-gray-200 hover:border-purple-400 hover:shadow-md bg-white text-left transition-all cursor-pointer group flex flex-col justify-between"
                        >
                            <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-[10px] font-extrabold bg-purple-50 text-purple-700 px-2.5 py-0.5 rounded-full">
                                {college.city}
                                </span>
                                <span className="text-[10px] font-bold text-gray-400">
                                {college.type}
                                </span>
                            </div>
                            <h3 className="text-sm font-extrabold text-gray-900 group-hover:text-purple-700 transition-colors">
                                {college.shortName}
                            </h3>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                {college.name}
                            </p>
                            </div>
                            <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-indigo-600">
                            <span className="truncate pr-2">{college.university}</span>
                            <span className="shrink-0">Open PYQs →</span>
                            </div>
                        </button>
                        ))}
                    </div>
                    ) : (
                    <div className="text-center py-12 border border-dashed border-gray-200 rounded-2xl">
                        <p className="text-sm font-bold text-gray-600">Koi college nahi mila.</p>
                        <p className="text-xs text-gray-400 mt-1">
                        Agar aapka college RGPV affiliated hai toh RGPV Bhopal select karein.
                        </p>
                    </div>
                    )}
                </>
                ) : (
                <div className="text-center py-12">
                    <span className="text-4xl block mb-3">🚀</span>
                    <h2 className="text-lg font-extrabold text-gray-900">
                    {selectedState.name} PYQs Coming Soon!
                    </h2>
                    <p className="text-xs text-gray-500 max-w-md mx-auto mt-1.5">
                    Abhi hamara focus Madhya Pradesh (RGPV aur MP colleges) par hai. Jald hi {selectedState.name} ke colleges bhi add kar diye jayenge.
                    </p>
                    <div className="flex items-center justify-center gap-3 mt-5">
                    <button
                        onClick={() => handleStateSelect("MP")}
                        className="bg-purple-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-purple-800 transition cursor-pointer"
                    >
                        Madhya Pradesh Dekhein →
                    </button>
                    <button
                        onClick={() => setSelectedStateCode("")}
                        className="bg-gray-100 text-gray-700 text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-gray-200 transition cursor-pointer"
                    >
                        Change State
                    </button>
                    </div>
                </div>
                )}
            </div>
            )}

            {/* STEP 3: SELECTED COLLEGE PYQ VIEW (100% FREE + SECURED ADMIN CONTROLS) */}
            {selectedState && selectedCollege && (
            <div className="bg-white rounded-3xl p-5 md:p-6 border border-gray-100 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 mb-5">
                <div>
                    <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold bg-green-100 text-green-700 px-2.5 py-0.5 rounded-full">
                        {selectedState.name} • {selectedCollege.city}
                    </span>
                    <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full">
                        FREE PYQs
                    </span>
                    </div>
                    <h2 className="text-lg md:text-xl font-extrabold text-gray-900 mt-1.5">
                    {selectedCollege.name}
                    </h2>
                    <p className="text-xs text-gray-500">{selectedCollege.university}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {isAdmin && (
                    <button
                        type="button"
                        onClick={openUploadModal}
                        className="bg-purple-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-purple-700 transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                    >
                        <span className="text-base leading-none">+</span> Upload PYQ
                    </button>
                    )}
                    <button
                    type="button"
                    onClick={() => setSelectedCollege(null)}
                    className="text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-3.5 py-2.5 rounded-xl transition cursor-pointer"
                    >
                    Change College
                    </button>
                </div>
                </div>

                {/* Branch Filter */}
                <div className="mb-4">
                <p className="text-xs font-extrabold text-gray-700 mb-2">Branch Chunein:</p>
                <div className="flex flex-wrap gap-2">
                    {BRANCHES.map((br) => (
                    <button
                        key={br}
                        type="button"
                        onClick={() => setSelectedBranch(br)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        selectedBranch === br
                            ? "bg-purple-700 text-white shadow-sm"
                            : "bg-gray-100 text-gray-700 hover:bg-purple-50"
                        }`}
                    >
                        {br}
                    </button>
                    ))}
                </div>
                </div>

                {/* Semester Filter */}
                <div className="mb-6">
                <p className="text-xs font-extrabold text-gray-700 mb-2">Semester:</p>
                <div className="flex flex-wrap gap-2">
                    {SEMESTERS.map((sem) => (
                    <button
                        key={sem}
                        type="button"
                        onClick={() => setSelectedSem(sem)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        selectedSem === sem
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-indigo-50"
                        }`}
                    >
                        {sem}
                    </button>
                    ))}
                </div>
                </div>

                {/* PYQ Papers List Area */}
                {isLoadingPyqs ? (
                <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-purple-700"></div>
                </div>
                ) : pyqs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pyqs.map((pyq) => (
                    <div
                        key={pyq.id}
                        className="bg-[#F9FAFF] rounded-2xl p-4 border border-gray-200 hover:border-purple-300 hover:shadow-md transition flex flex-col justify-between relative"
                    >
                        <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-extrabold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                                FREE
                            </span>
                            <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                                {pyq.semester}
                            </span>
                            {pyq.exam_year && (
                                <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                                {pyq.exam_year}
                                </span>
                            )}
                            </div>
                            <span className="text-[10px] font-extrabold bg-red-500 text-white px-2 py-0.5 rounded">
                            PDF
                            </span>
                        </div>

                        <h3 className="text-sm font-extrabold text-gray-900 leading-snug line-clamp-2">
                            {pyq.title}
                        </h3>

                        <p className="text-[11px] font-semibold text-gray-500 mt-1.5">
                            {pyq.subject_code ? `${pyq.subject_code} • ` : ""}
                            {pyq.branch} • {pyq.file_size || "PDF"}
                        </p>
                        </div>

                        <div className="mt-4 space-y-2">
                        <button
                            type="button"
                            onClick={() => handleDownloadPyq(pyq)}
                            className="w-full bg-blue-600 text-white py-2.5 rounded-xl text-xs font-extrabold hover:bg-blue-700 transition shadow-sm cursor-pointer"
                        >
                            ⬇️ Open / Download PYQ (Free)
                        </button>

                        {isAdmin && (
                            <div className="flex gap-1.5">
                            <button
                                type="button"
                                onClick={() => openEditModal(pyq)}
                                className="flex-1 text-purple-600 hover:text-white hover:bg-purple-600 text-[10px] font-bold py-2 border border-purple-200 rounded-lg transition cursor-pointer flex items-center justify-center gap-1"
                            >
                                ✏️ Edit
                            </button>
                            <button
                                type="button"
                                onClick={() => handleAdminDeletePyq(pyq.id)}
                                className="flex-1 text-red-500 hover:text-white hover:bg-red-500 text-[10px] font-bold py-2 border border-red-100 rounded-lg transition cursor-pointer flex items-center justify-center gap-1"
                            >
                                🗑️ Delete
                            </button>
                            </div>
                        )}
                        </div>
                    </div>
                    ))}
                </div>
                ) : (
                <div className="text-center py-12 bg-[#F4F7FE] rounded-2xl border border-dashed border-purple-200">
                    <span className="text-4xl block mb-2">📄</span>
                    <h3 className="text-sm md:text-base font-extrabold text-gray-800">
                    {selectedCollege.shortName} — {selectedBranch} ({selectedSem}) PYQs
                    </h3>
                    <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                    {isAdmin
                        ? "Upar + Upload PYQ button dabakar is selection ke free question papers upload karein."
                        : "Is selection ke Previous Year Question Papers jald hi Admin dwara upload kiye jayenge."}
                    </p>
                </div>
                )}
            </div>
            )}

            {/* ======= ADMIN UPLOAD PYQ MODAL ======= */}
            {showUploadModal && selectedCollege && (
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                onClick={() => setShowUploadModal(false)}
            >
                <div
                className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative"
                onClick={(e) => e.stopPropagation()}
                >
                <button
                    onClick={() => setShowUploadModal(false)}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl"
                >
                    ✕
                </button>
                <h2 className="text-xl font-extrabold text-gray-900 mb-1">Upload Free PYQ PDF</h2>
                <p className="text-xs text-purple-700 font-bold mb-4">
                    {selectedCollege.shortName} ({selectedState?.name})
                </p>

                <form onSubmit={handleAdminUploadPyq} className="space-y-3.5">
                    <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Paper Title</label>
                    <input
                        required
                        type="text"
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        placeholder="e.g. Data Structures Dec 2024"
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                    />
                    </div>

                    <div className="flex gap-3">
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                        Subject Code (Opt.)
                        </label>
                        <input
                        type="text"
                        value={uploadSubjectCode}
                        onChange={(e) => setUploadSubjectCode(e.target.value)}
                        placeholder="e.g. CS-303"
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                        />
                    </div>
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                        Exam Year / Session
                        </label>
                        <input
                        type="text"
                        value={uploadExamYear}
                        onChange={(e) => setUploadExamYear(e.target.value)}
                        placeholder="e.g. Dec 2024"
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                        />
                    </div>
                    </div>

                    <div className="flex gap-3">
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Branch</label>
                        <select
                        value={uploadBranch}
                        onChange={(e) => setUploadBranch(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white outline-none focus:border-purple-500"
                        >
                        {BRANCHES.map((br) => (
                            <option key={br} value={br}>
                            {br}
                            </option>
                        ))}
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Semester</label>
                        <select
                        value={uploadSemester}
                        onChange={(e) => setUploadSemester(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white outline-none focus:border-purple-500"
                        >
                        {UPLOAD_SEMESTERS.map((sem) => (
                            <option key={sem} value={sem}>
                            {sem}
                            </option>
                        ))}
                        </select>
                    </div>
                    </div>

                    <div className="border-2 border-dashed border-purple-200 rounded-xl p-4 text-center hover:bg-purple-50/40 transition">
                    <input
                        type="file"
                        accept=".pdf,application/pdf"
                        required
                        onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                        className="hidden"
                        id="pyqPdfUpload"
                    />
                    <label htmlFor="pyqPdfUpload" className="cursor-pointer flex flex-col items-center">
                        <span className="text-2xl mb-1">📄</span>
                        <span className="text-xs font-extrabold text-purple-700 line-clamp-1">
                        {uploadFile ? uploadFile.name : "Select PYQ PDF File (Required)"}
                        </span>
                    </label>
                    </div>

                    <button
                    type="submit"
                    disabled={isUploading}
                    className="w-full bg-purple-600 text-white font-bold p-3 rounded-xl text-sm hover:bg-purple-700 transition shadow-md cursor-pointer"
                    >
                    {isUploading ? "Uploading..." : "Upload Free PYQ"}
                    </button>
                </form>
                </div>
            </div>
            )}

            {/* ======= ADMIN EDIT PYQ MODAL (✏️ PENCIL) ======= */}
            {editingPyq && (
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                onClick={() => setEditingPyq(null)}
            >
                <div
                className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative"
                onClick={(e) => e.stopPropagation()}
                >
                <button
                    onClick={() => setEditingPyq(null)}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl"
                >
                    ✕
                </button>
                <h2 className="text-xl font-extrabold text-gray-900 mb-1 flex items-center gap-2">
                    ✏️ Edit PYQ
                </h2>
                <p className="text-xs text-gray-500 font-medium mb-4">
                    Title, Subject Code, Year, Semester ya PDF update karein.
                </p>

                <form onSubmit={handleAdminUpdatePyq} className="space-y-3.5">
                    <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Paper Title</label>
                    <input
                        required
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold outline-none focus:border-purple-500"
                    />
                    </div>

                    <div className="flex gap-3">
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                        Subject Code
                        </label>
                        <input
                        type="text"
                        value={editSubjectCode}
                        onChange={(e) => setEditSubjectCode(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                        />
                    </div>
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                        Exam Year
                        </label>
                        <input
                        type="text"
                        value={editExamYear}
                        onChange={(e) => setEditExamYear(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                        />
                    </div>
                    </div>

                    <div className="flex gap-3">
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Branch</label>
                        <select
                        value={editBranch}
                        onChange={(e) => setEditBranch(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white outline-none focus:border-purple-500"
                        >
                        {BRANCHES.map((br) => (
                            <option key={br} value={br}>
                            {br}
                            </option>
                        ))}
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Semester</label>
                        <select
                        value={editSemester}
                        onChange={(e) => setEditSemester(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white outline-none focus:border-purple-500"
                        >
                        {UPLOAD_SEMESTERS.map((sem) => (
                            <option key={sem} value={sem}>
                            {sem}
                            </option>
                        ))}
                        </select>
                    </div>
                    </div>

                    <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                    <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                        className="hidden"
                        id="editPyqPdfUpload"
                    />
                    <label htmlFor="editPyqPdfUpload" className="cursor-pointer flex flex-col items-center">
                        <span className="text-2xl mb-1">📄</span>
                        <span className="text-xs font-extrabold text-gray-600 line-clamp-1">
                        {editFile ? editFile.name : "Replace PDF File (Optional)"}
                        </span>
                    </label>
                    </div>

                    <div className="flex gap-2 pt-1">
                    <button
                        type="button"
                        onClick={() => setEditingPyq(null)}
                        className="flex-1 bg-gray-100 text-gray-700 font-bold p-3 rounded-xl text-sm hover:bg-gray-200 transition cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isUpdating}
                        className="flex-1 bg-purple-600 text-white font-bold p-3 rounded-xl text-sm hover:bg-purple-700 transition shadow-md cursor-pointer"
                    >
                        {isUpdating ? "Updating..." : "Save Changes"}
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