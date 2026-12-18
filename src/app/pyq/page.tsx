"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import BranchMultiSelect from "../../components/BranchMultiSelect";

const API_BASE = "https://api.bodhsetu.in";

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

interface CourseBranchOption {
  value: string; // Sent to backend API (matches Admin BranchMultiSelect uppercase slugs)
  label: string;
}

interface CourseTabGroup {
  id: string;
  shortName: string;
  allToken: string;
  allLabel: string;
  branches: CourseBranchOption[];
}

const COURSE_GROUPS: CourseTabGroup[] = [
  {
    id: "btech",
    shortName: "B.Tech",
    allToken: "ALL",
    allLabel: "All B.Tech",
    branches: [
      { value: "CSE", label: "CSE" },
      { value: "CSE-DS", label: "CSE-DS" },
      { value: "CSE-AIML", label: "CSE-AIML" },
      { value: "IT", label: "IT" },
      { value: "ECE", label: "ECE" },
      { value: "ME", label: "ME" },
      { value: "CE", label: "CE" },
      { value: "EE", label: "EE" },
    ],
  },
  {
    id: "polytechnic",
    shortName: "Polytechnic",
    allToken: "POLY-ALL",
    allLabel: "All Polytechnic",
    branches: [
      { value: "POLY-CSE", label: "Diploma CSE" },
      { value: "POLY-ME", label: "Diploma ME" },
      { value: "POLY-CE", label: "Diploma CE" },
      { value: "POLY-EE", label: "Diploma EE" },
      { value: "POLY-ECE", label: "Diploma ECE" },
      { value: "POLY-IT", label: "Diploma IT" },
    ],
  },
  {
    id: "pharmacy",
    shortName: "Pharmacy",
    allToken: "PHARMACY-ALL",
    allLabel: "All Pharmacy",
    branches: [
      { value: "B-PHARM", label: "B.Pharm" },
      { value: "D-PHARM", label: "D.Pharm" },
      { value: "M-PHARM", label: "M.Pharm" },
      { value: "PHARMACEUTICS", label: "Pharmaceutics" },
      { value: "PHARMACOLOGY", label: "Pharmacology" },
      { value: "PHARM-CHEM", label: "Pharm. Chem" },
    ],
  },
  {
    id: "mba",
    shortName: "MBA",
    allToken: "MBA-ALL",
    allLabel: "All MBA",
    branches: [
      { value: "MBA-CORE", label: "MBA Core" },
      { value: "MBA-MARKETING", label: "Marketing" },
      { value: "MBA-FINANCE", label: "Finance" },
      { value: "MBA-HR", label: "HR" },
      { value: "MBA-OPERATIONS", label: "Operations" },
      { value: "MBA-ANALYTICS", label: "Analytics / IT" },
    ],
  },
  {
    id: "mtech",
    shortName: "M.Tech",
    allToken: "MTECH-ALL",
    allLabel: "All M.Tech",
    branches: [
      { value: "MTECH-CSE", label: "M.Tech CSE" },
      { value: "MTECH-DS-AI", label: "M.Tech DS & AI" },
      { value: "MTECH-VLSI", label: "M.Tech VLSI" },
      { value: "MTECH-ME", label: "M.Tech ME" },
      { value: "MTECH-CE", label: "M.Tech CE" },
      { value: "MTECH-EE", label: "M.Tech EE" },
    ],
  },
  {
    id: "nursing",
    shortName: "Nursing",
    allToken: "NURSING-ALL",
    allLabel: "All Nursing",
    branches: [
      { value: "BSC-NURSING", label: "B.Sc Nursing" },
      { value: "GNM-NURSING", label: "GNM Nursing" },
      { value: "ANM-NURSING", label: "ANM Nursing" },
      { value: "PB-BSC-NURSING", label: "Post Basic B.Sc" },
      { value: "MSC-NURSING", label: "M.Sc Nursing" },
    ],
  },
];

const BRANCH_LABEL_MAP: Record<string, string> = Object.fromEntries(
  COURSE_GROUPS.flatMap((g) => [
    [g.allToken, g.allLabel],
    ["ALL-BRANCHES", "All B.Tech"],
    ["ALL_BRANCHES", "All B.Tech"],
    ...g.branches.map((b) => [b.value, b.label]),
  ])
);

function formatBranchLabel(raw?: string | null): string {
  const cleaned = String(raw || "").trim().toUpperCase();
  if (!cleaned) return "-";
  if (BRANCH_LABEL_MAP[cleaned]) return BRANCH_LABEL_MAP[cleaned];
  const tokens = cleaned
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) return "-";
  if (tokens.length === 1) return BRANCH_LABEL_MAP[tokens[0]] || tokens[0];
  if (tokens.length === 2) {
    return `${BRANCH_LABEL_MAP[tokens[0]] || tokens[0]} & ${BRANCH_LABEL_MAP[tokens[1]] || tokens[1]}`;
  }
  return `${BRANCH_LABEL_MAP[tokens[0]] || tokens[0]} +${tokens.length - 1}`;
}

function findCourseForBranchToken(rawBranch: string): { courseId: string; branchValue: string } | null {
  const tokens = String(rawBranch || "")
    .trim()
    .toUpperCase()
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  for (const tok of tokens) {
    for (const group of COURSE_GROUPS) {
      if (tok === group.allToken || (group.id === "btech" && (tok === "ALL-BRANCHES" || tok === "ALL_BRANCHES"))) {
        return { courseId: group.id, branchValue: group.branches[0].value };
      }
      const match = group.branches.find((b) => b.value === tok);
      if (match) {
        return { courseId: group.id, branchValue: match.value };
      }
    }
  }
  return null;
}

function isSafePdfUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  );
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
  const [selectedCourseId, setSelectedCourseId] = useState<string>("btech");
  const [selectedBranch, setSelectedBranch] = useState<string>("CSE");
  const [selectedSem, setSelectedSem] = useState<string>("All Sem");
  const [pyqSearch, setPyqSearch] = useState<string>("");

  // PYQ list & viewer states
  const [pyqs, setPyqs] = useState<PyqItem[]>([]);
  const [isLoadingPyqs, setIsLoadingPyqs] = useState(false);
  const [viewingPyq, setViewingPyq] = useState<PyqItem | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [isMobileView, setIsMobileView] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const AUTH_API = process.env.NEXT_PUBLIC_API_URL || "https://api.bodhsetu.in";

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

  const activeCourse = useMemo(
    () => COURSE_GROUPS.find((c) => c.id === selectedCourseId) || COURSE_GROUPS[0],
    [selectedCourseId]
  );

  // Escape key closes modals/viewer safely
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setViewingPyq(null);
        setShowLoginModal(false);
        if (!isUploading) setShowUploadModal(false);
        if (!isUpdating) setEditingPyq(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isUploading, isUpdating]);

  // Detect screen size for optimal PDF preview rendering
  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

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
      cache: "no-store",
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

  const visiblePyqs = useMemo(() => {
    const q = pyqSearch.trim().toLowerCase();
    if (!q) return pyqs;
    return pyqs.filter(
      (p) =>
        (p.title || "").toLowerCase().includes(q) ||
        (p.subject_code || "").toLowerCase().includes(q) ||
        (p.exam_year || "").toLowerCase().includes(q) ||
        (p.semester || "").toLowerCase().includes(q)
    );
  }, [pyqs, pyqSearch]);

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
      const res = await fetch(`${API_BASE}/api/pyqs/?${qs.toString()}`, {
        cache: "no-store",
      });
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
    setPyqSearch("");
    setPyqs([]);
  };

  const handleCourseSelect = (courseId: string) => {
    const nextCourse = COURSE_GROUPS.find((c) => c.id === courseId);
    if (!nextCourse) return;
    setSelectedCourseId(nextCourse.id);
    if (!nextCourse.branches.some((b) => b.value === selectedBranch)) {
      setSelectedBranch(nextCourse.branches[0].value);
    }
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
    if (!uploadBranch.trim()) return alert("Please select at least one branch.");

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

        const targetMatch = findCourseForBranchToken(uploadBranch);
        const nextBranch = targetMatch ? targetMatch.branchValue : selectedBranch;
        if (targetMatch) {
          setSelectedCourseId(targetMatch.courseId);
          setSelectedBranch(targetMatch.branchValue);
        }

        if (selectedSem !== "All Sem" && selectedSem !== uploadSemester) {
          setSelectedSem(uploadSemester);
        } else if (nextBranch === selectedBranch) {
          fetchPyqs();
        }
        alert("PYQ Uploaded Successfully! ✅");
      } else {
        alert(data.error || data.detail || "Upload failed");
      }
    } catch {
      alert("Error connecting to server. Backend wake-up ho raha hoga, 10 sec baad try karein.");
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
    if (!editBranch.trim()) return alert("Please select at least one branch.");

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
        if (viewingPyq?.id === pyqId) setViewingPyq(null);
        alert("PYQ deleted successfully!");
      } else {
        alert(data.error || data.detail || "Delete failed");
      }
    } catch {
      alert("Failed to delete PYQ.");
    }
  };

  const recordPyqActivity = (pyq: PyqItem) => {
    if (!userEmail) return;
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
  };

  const isUserLoggedIn = (): boolean => {
    if (userEmail || authToken) return true;
    if (typeof window === "undefined") return false;
    const keys = [
      "bodhsetu_user_email",
      "bodhsetu_auth_token",
      "bodhsetu_admin_token",
      "userEmail",
      "email",
      "bodhsetu_user",
      "bodhsetuUser",
      "user",
    ];
    for (const k of keys) {
      const val = (localStorage.getItem(k) || "").trim();
      if (val && val !== "null" && val !== "undefined" && val !== "{}") {
        return true;
      }
    }
    return false;
  };

  const requireLogin = (): boolean => {
    if (!isUserLoggedIn()) {
      setShowLoginModal(true);
      return false;
    }
    return true;
  };

  const handleSocialLogin = (provider: "google" | "facebook") => {
    const origin =
      typeof window !== "undefined" ? encodeURIComponent(window.location.origin) : "";
    window.location.href = `${AUTH_API}/api/auth/${provider}/login?origin=${origin}`;
  };

  // Open button: Full-screen in-app PDF viewer with Back button
  const handleOpenPyq = async (pyq: PyqItem) => {
    if (!requireLogin()) return;

    if (!isSafePdfUrl(pyq.file_path)) {
      alert("PDF link available nahi hai.");
      return;
    }

    try {
      const check = await fetch(pyq.file_path, { method: "HEAD" });
      if (check.status === 404) {
        alert(
          "⚠️ Admin ne ye PYQ PDF update ya remove kar diya hai. Kripya thodi der baad check karein."
        );
        return;
      }
    } catch {
      // Proceed to open if HEAD check is skipped
    }

    recordPyqActivity(pyq);
    setViewingPyq(pyq);
  };

  // Download button: Direct PDF file download to device
  const handleDownloadPyq = async (pyq: PyqItem) => {
    if (!requireLogin()) return;

    if (!isSafePdfUrl(pyq.file_path)) {
      alert("PDF link available nahi hai.");
      return;
    }

    setDownloadingId(pyq.id);
    try {
      const response = await fetch(pyq.file_path);
      if (response.status === 404) {
        alert(
          "⚠️ Admin ne ye PYQ PDF update ya remove kar diya hai. Kripya thodi der baad check karein."
        );
        return;
      }
      if (!response.ok) {
        throw new Error("Download failed");
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safeName =
        (pyq.title || "pyq").replace(/[^a-zA-Z0-9_\- ]+/g, "").trim() || "pyq";
      link.href = blobUrl;
      link.download = safeName.toLowerCase().endsWith(".pdf") ? safeName : `${safeName}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

      recordPyqActivity(pyq);
    } catch {
      // Fallback if direct blob download is blocked by browser
      recordPyqActivity(pyq);
      window.open(pyq.file_path, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingId(null);
    }
  };

  const selectedBranchDisplay = BRANCH_LABEL_MAP[selectedBranch] || selectedBranch;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4F7FE] p-3 sm:p-4 md:p-8 pb-24 font-sans text-gray-900">
      <div className="max-w-7xl mx-auto">
        {/* Top Header */}
        <div className="flex items-center justify-between bg-white p-3.5 md:p-5 rounded-2xl shadow-sm border border-gray-100 mb-3.5 md:mb-5 gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (selectedCollege) {
                  setSelectedCollege(null);
                  setPyqSearch("");
                } else if (selectedState) {
                  setSelectedStateCode("");
                } else {
                  router.push("/");
                }
              }}
              className="w-8 h-8 md:w-9 md:h-9 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-700 hover:bg-purple-100 hover:text-purple-700 transition cursor-pointer shrink-0"
            >
              ←
            </button>
            <img
              src="/icon.png"
              alt="BodhSetu"
              className="w-9 h-9 md:w-10 md:h-10 rounded-xl object-contain bg-white border border-gray-100 p-1 shadow-sm shrink-0"
            />

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-lg md:text-2xl font-extrabold text-gray-900 leading-none">
                  📝 PYQ Papers
                </h1>
                <span className="text-[10px] bg-green-100 text-green-700 font-extrabold px-2 py-0.5 rounded-full">
                  Free
                </span>
                <span className="hidden sm:inline-block text-[10px] bg-purple-100 text-purple-700 font-extrabold px-2.5 py-0.5 rounded-full">
                  Madhya Pradesh Focus
                </span>
              </div>
              <p className="text-[11px] md:text-xs text-gray-500 mt-1 truncate">
                State aur College chunein — Previous Year Question Papers
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1 text-[11px] md:text-xs font-bold text-gray-600 hover:text-purple-700 bg-gray-50 hover:bg-purple-50 px-2.5 py-1.5 md:px-3.5 md:py-2 rounded-xl border border-gray-200 transition cursor-pointer shrink-0"
          >
            🏠 <span className="hidden sm:inline">Dashboard</span>
          </button>
        </div>

        {/* Compact Single-Line Step Indicator */}
        <div className="flex items-center gap-1.5 text-[11px] md:text-xs font-bold mb-3.5 md:mb-5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedStateCode("");
              setSelectedCollege(null);
              setPyqSearch("");
            }}
            className={`px-2.5 py-1 rounded-full transition cursor-pointer shrink-0 whitespace-nowrap ${
              !selectedState
                ? "bg-purple-700 text-white shadow-sm"
                : "bg-white text-purple-700 border border-purple-200"
            }`}
          >
            1. State {selectedState ? `(${selectedState.code})` : ""}
          </button>
          <span className="text-gray-400 shrink-0">→</span>
          <button
            type="button"
            disabled={!selectedState}
            onClick={() => {
              setSelectedCollege(null);
              setPyqSearch("");
            }}
            className={`px-2.5 py-1 rounded-full transition shrink-0 whitespace-nowrap ${
              selectedState && !selectedCollege
                ? "bg-purple-700 text-white shadow-sm cursor-pointer"
                : selectedCollege
                ? "bg-white text-purple-700 border border-purple-200 cursor-pointer"
                : "bg-gray-200/70 text-gray-400 cursor-not-allowed"
            }`}
          >
            2. {selectedCollege ? selectedCollege.shortName : "College"}
          </button>
          <span className="text-gray-400 shrink-0">→</span>
          <span
            className={`px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap ${
              selectedCollege
                ? "bg-purple-700 text-white shadow-sm"
                : "bg-gray-200/70 text-gray-400"
            }`}
          >
            3. Papers
          </span>
        </div>

        {/* STEP 1: STATE SELECTION */}
        {!selectedState && (
          <div className="bg-white rounded-2xl md:rounded-3xl p-4 md:p-6 border border-gray-100 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base md:text-lg font-extrabold text-gray-900">
                  Step 1: Apna State Chunein
                </h2>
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

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {STATES_DATA.map((st) => (
                <button
                  key={st.code}
                  type="button"
                  onClick={() => handleStateSelect(st.code)}
                  className={`p-3.5 md:p-4 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-between min-h-[88px] ${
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
          <div className="bg-white rounded-2xl md:rounded-3xl p-4 md:p-6 border border-gray-100 shadow-sm">
            {selectedState.active ? (
              <>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base md:text-lg font-extrabold text-gray-900">
                      Step 2: {selectedState.name} College / University Chunein
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      RGPV se affiliated sabhi private colleges ke papers RGPV Bhopal card mein
                      cover honge.
                    </p>
                  </div>

                  <div className="relative w-full md:w-72">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                      🔍
                    </span>
                    <input
                      type="text"
                      value={collegeSearch}
                      onChange={(e) => setCollegeSearch(e.target.value)}
                      placeholder="Search college, city, RGPV, SOIT..."
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold outline-none focus:border-purple-500 focus:bg-white"
                    />
                  </div>
                </div>

                {/* City Filter Pills */}
                <div className="flex gap-2 overflow-x-auto pb-2.5 mb-3">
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredColleges.map((college) => (
                      <button
                        key={college.id}
                        type="button"
                        onClick={() => {
                          setSelectedCollege(college);
                          setPyqSearch("");
                        }}
                        className="p-4 rounded-2xl border border-gray-200 hover:border-purple-400 hover:shadow-md bg-white text-left transition-all cursor-pointer group flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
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
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{college.name}</p>
                        </div>
                        <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-indigo-600">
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
                  Abhi hamara focus Madhya Pradesh (RGPV aur MP colleges) par hai. Jald hi{" "}
                  {selectedState.name} ke colleges bhi add kar diye jayenge.
                </p>
                <div className="flex items-center justify-center gap-3 mt-5">
                  <button
                    type="button"
                    onClick={() => handleStateSelect("MP")}
                    className="bg-purple-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-purple-800 transition cursor-pointer"
                  >
                    Madhya Pradesh Dekhein →
                  </button>
                  <button
                    type="button"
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

        {/* STEP 3: SELECTED COLLEGE PYQ VIEW (COMPACT COURSE TABS + PORTRAIT CARDS) */}
        {selectedState && selectedCollege && (
          <div className="bg-white rounded-2xl md:rounded-3xl p-3.5 sm:p-5 md:p-6 border border-gray-100 shadow-sm h-auto">
            {/* College Title & Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 border-b border-gray-100 mb-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-extrabold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                    {selectedState.code} • {selectedCollege.city}
                  </span>
                  <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                    FREE PYQs
                  </span>
                  <span className="text-[10px] font-extrabold bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
                    {visiblePyqs.length} {visiblePyqs.length === 1 ? "Paper" : "Papers"}
                  </span>
                </div>
                <h2 className="text-base md:text-xl font-extrabold text-gray-900 mt-1 leading-snug">
                  {selectedCollege.name}
                </h2>
                <p className="text-[11px] md:text-xs text-gray-500">
                  {selectedCollege.university}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openUploadModal}
                    className="bg-purple-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl hover:bg-purple-700 transition shadow-sm flex items-center gap-1 cursor-pointer"
                  >
                    <span className="text-sm leading-none">+</span> Upload PYQ
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCollege(null);
                    setPyqSearch("");
                  }}
                  className="text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-2 rounded-xl transition cursor-pointer"
                >
                  Change College
                </button>
              </div>
            </div>

            {/* Compact Course Tabs + Branch + Semester Filters + Quick Search */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 mb-5 pb-4 border-b border-gray-100">
              <div className="space-y-2.5 min-w-0 flex-1">
                {/* Course Tabs (Compact Horizontal Strip) */}
                <div>
                  <p className="text-[11px] font-extrabold text-gray-600 mb-1.5">Course:</p>
                  <div className="flex flex-nowrap md:flex-wrap gap-1.5 overflow-x-auto pb-1">
                    {COURSE_GROUPS.map((course) => {
                      const active = selectedCourseId === course.id;
                      return (
                        <button
                          key={course.id}
                          type="button"
                          onClick={() => handleCourseSelect(course.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer shrink-0 border ${
                            active
                              ? "bg-[#0A1944] text-white border-[#0A1944] shadow-sm"
                              : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700"
                          }`}
                        >
                          {course.shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Branch Filter (Only Active Course's Branches — Clean & Compact) */}
                <div>
                  <p className="text-[11px] font-extrabold text-gray-600 mb-1.5">
                    {activeCourse.shortName} Branch:
                  </p>
                  <div className="flex flex-nowrap md:flex-wrap gap-1.5 overflow-x-auto pb-1">
                    {activeCourse.branches.map((br) => (
                      <button
                        key={br.value}
                        type="button"
                        onClick={() => setSelectedBranch(br.value)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                          selectedBranch === br.value
                            ? "bg-purple-700 text-white shadow-sm"
                            : "bg-gray-100 text-gray-700 hover:bg-purple-50 hover:text-purple-700"
                        }`}
                      >
                        {br.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Semester Filter */}
                <div>
                  <p className="text-[11px] font-extrabold text-gray-600 mb-1.5">Semester:</p>
                  <div className="flex flex-nowrap md:flex-wrap gap-1.5 overflow-x-auto pb-1">
                    {SEMESTERS.map((sem) => (
                      <button
                        key={sem}
                        type="button"
                        onClick={() => setSelectedSem(sem)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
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
              </div>

              {/* Search within uploaded PYQs */}
              <div className="relative w-full lg:w-64 shrink-0">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                  🔍
                </span>
                <input
                  type="text"
                  value={pyqSearch}
                  onChange={(e) => setPyqSearch(e.target.value)}
                  placeholder="Filter subject, code, year..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-xs font-semibold outline-none focus:border-purple-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Unlimited Portrait PYQ Cards Grid */}
            {isLoadingPyqs ? (
              <div className="flex justify-center items-center py-14">
                <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-purple-700"></div>
              </div>
            ) : visiblePyqs.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 md:gap-4">
                {visiblePyqs.map((pyq) => (
                  <div
                    key={pyq.id}
                    className="group bg-white rounded-2xl p-2.5 sm:p-3 border border-gray-200 hover:border-purple-300 shadow-sm hover:shadow-md transition-all flex flex-col h-full"
                  >
                    {/* Tall Portrait PDF Preview Area (Click to Open) */}
                    <div
                      onClick={() => handleOpenPyq(pyq)}
                      className="w-full aspect-[3/4] rounded-xl mb-2.5 overflow-hidden relative border border-gray-200 bg-gradient-to-b from-purple-50 via-white to-indigo-50 cursor-pointer flex flex-col justify-between"
                    >
                      {/* Admin Floating Pencil Icon */}
                      {isAdmin && (
                        <button
                          type="button"
                          title="Edit PYQ"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(pyq);
                          }}
                          className="absolute top-2 left-2 z-30 w-7 h-7 bg-white/95 hover:bg-purple-600 hover:text-white text-purple-700 rounded-full flex items-center justify-center text-xs shadow-md transition-colors cursor-pointer"
                        >
                          ✏️
                        </button>
                      )}

                      {/* Top Right Badges */}
                      <div className="absolute top-2 right-2 z-20 flex flex-col items-end gap-1">
                        <span className="bg-red-500 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow-sm">
                          PDF
                        </span>
                        <span className="bg-green-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow-sm">
                          FREE
                        </span>
                      </div>

                      {/* Desktop Live PDF First-Page Preview + Clean Styled Fallback */}
                      {!isMobileView && isSafePdfUrl(pyq.file_path) ? (
                        <>
                          <div className="absolute inset-0 z-10 bg-transparent group-hover:bg-purple-900/5 transition-colors" />
                          <iframe
                            src={`${pyq.file_path}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                            loading="lazy"
                            className="w-full h-[140%] pointer-events-none -mt-10 bg-white"
                            title={pyq.title}
                          />
                        </>
                      ) : (
                        <div className="w-full h-full p-3 pt-10 flex flex-col items-center justify-center text-center">
                          <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-2xl mb-2 shadow-inner">
                            📄
                          </div>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-full">
                            {pyq.semester}
                          </span>
                          <p className="text-xs font-extrabold text-gray-800 mt-2 line-clamp-3 leading-snug">
                            {pyq.title}
                          </p>
                          {(pyq.subject_code || pyq.exam_year) && (
                            <p className="text-[10px] font-bold text-indigo-600 mt-1.5">
                              {[pyq.subject_code, pyq.exam_year].filter(Boolean).join(" • ")}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Bottom Strip inside Preview Box */}
                      <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-gray-900/85 via-gray-900/50 to-transparent px-2.5 py-2 flex items-center justify-between text-white">
                        <span className="text-[10px] font-extrabold truncate">
                          {pyq.semester}
                          {pyq.exam_year ? ` • ${pyq.exam_year}` : ""}
                        </span>
                        <span
                          title={pyq.branch}
                          className="text-[9px] font-bold bg-white/20 backdrop-blur-sm px-1.5 py-0.5 rounded shrink-0 ml-1 max-w-[96px] truncate"
                        >
                          {formatBranchLabel(pyq.branch)}
                        </span>
                      </div>
                    </div>

                    {/* Title & Meta Info */}
                    <h3
                      title={pyq.title}
                      className="text-xs sm:text-[13px] font-extrabold text-gray-900 leading-snug line-clamp-2 mb-1"
                    >
                      {pyq.title}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] font-semibold text-gray-500 truncate mb-2.5">
                      {pyq.subject_code ? `${pyq.subject_code} • ` : ""}
                      {pyq.file_size || "PDF"}
                    </p>

                    {/* Action Buttons pinned to bottom */}
                    <div className="mt-auto space-y-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenPyq(pyq)}
                          className="w-full bg-purple-600 text-white py-2 px-1.5 rounded-xl text-[10px] sm:text-[11px] font-extrabold hover:bg-purple-700 transition shadow-sm cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <span>👁️</span> Open
                        </button>
                        <button
                          type="button"
                          disabled={downloadingId === pyq.id}
                          onClick={() => handleDownloadPyq(pyq)}
                          className="w-full bg-blue-600 text-white py-2 px-1.5 rounded-xl text-[10px] sm:text-[11px] font-extrabold hover:bg-blue-700 disabled:opacity-60 transition shadow-sm cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <span>⬇️</span> {downloadingId === pyq.id ? "..." : "Download"}
                        </button>
                      </div>

                      {isAdmin && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(pyq)}
                            className="w-full text-purple-600 hover:text-white hover:bg-purple-600 text-[10px] font-bold py-1.5 border border-purple-200 rounded-lg transition cursor-pointer flex items-center justify-center gap-1"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdminDeletePyq(pyq.id)}
                            className="w-full text-red-500 hover:text-white hover:bg-red-500 text-[10px] font-bold py-1.5 border border-red-100 rounded-lg transition cursor-pointer flex items-center justify-center gap-1"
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
                <span className="text-3xl block mb-2">📄</span>
                <h3 className="text-sm md:text-base font-extrabold text-gray-800">
                  {pyqSearch.trim()
                    ? `No PYQs matched "${pyqSearch.trim()}"`
                    : `${selectedCollege.shortName} — ${selectedBranchDisplay} (${selectedSem}) PYQs`}
                </h3>
                <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto px-3">
                  {pyqSearch.trim()
                    ? "Search clear karke sabhi papers dekhein."
                    : isAdmin
                    ? "Upar + Upload PYQ button dabakar is selection ke free question papers upload karein."
                    : "Is selection ke Previous Year Question Papers jald hi Admin dwara upload kiye jayenge."}
                </p>
              </div>
            )}
          </div>
        )}

        {/* ======= FULL-SCREEN IN-APP PDF VIEWER MODAL (WITH BACK BUTTON) ======= */}
        {viewingPyq && (
          <div className="fixed inset-0 z-50 bg-gray-950/95 flex flex-col">
            {/* Top Viewer Bar */}
            <div className="bg-white border-b border-gray-200 px-3 sm:px-5 py-3 flex items-center justify-between gap-2 shrink-0 shadow-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setViewingPyq(null)}
                  className="bg-gray-100 hover:bg-purple-100 text-gray-800 hover:text-purple-700 font-extrabold text-xs px-3 py-2 rounded-xl transition cursor-pointer shrink-0 flex items-center gap-1"
                >
                  ← Back
                </button>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-extrabold text-gray-900 truncate">
                    {viewingPyq.title}
                  </h3>
                  <p className="text-[10px] text-gray-500 truncate">
                    {formatBranchLabel(viewingPyq.branch)} • {viewingPyq.semester}
                    {viewingPyq.exam_year ? ` • ${viewingPyq.exam_year}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={viewingPyq.file_path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold px-3 py-2 rounded-xl transition"
                >
                  ↗ New Tab
                </a>
                <button
                  type="button"
                  disabled={downloadingId === viewingPyq.id}
                  onClick={() => handleDownloadPyq(viewingPyq)}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold px-3 py-2 rounded-xl transition cursor-pointer flex items-center gap-1 shadow-sm"
                >
                  ⬇️ {downloadingId === viewingPyq.id ? "Saving..." : "Download"}
                </button>
              </div>
            </div>

            {/* PDF Content Frame */}
            <div className="flex-1 w-full bg-gray-900 relative overflow-hidden">
              <iframe
                src={
                  isMobileView
                    ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
                        viewingPyq.file_path
                      )}`
                    : `${viewingPyq.file_path}#view=FitH`
                }
                title={viewingPyq.title}
                className="w-full h-full border-0 bg-white"
              />
            </div>

            {/* Mobile Helper Bar */}
            {isMobileView && (
              <div className="bg-gray-900 text-gray-300 px-3 py-2 text-[11px] flex items-center justify-between border-t border-gray-800 shrink-0">
                <span>Preview load na ho toh direct open karein:</span>
                <a
                  href={viewingPyq.file_path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-purple-300 font-bold underline ml-2 shrink-0"
                >
                  Open PDF ↗
                </a>
              </div>
            )}
          </div>
        )}

        {/* ======= ADMIN UPLOAD PYQ MODAL ======= */}
        {isAdmin && showUploadModal && selectedCollege && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => !isUploading && setShowUploadModal(false)}
          >
            <div
              className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={isUploading}
                onClick={() => setShowUploadModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl cursor-pointer disabled:opacity-40"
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

                <div>
                  <BranchMultiSelect value={uploadBranch} onChange={setUploadBranch} uppercase />
                </div>

                <div>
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
                  className="w-full bg-purple-600 text-white font-bold p-3 rounded-xl text-sm hover:bg-purple-700 disabled:opacity-60 transition shadow-md cursor-pointer"
                >
                  {isUploading ? "Uploading..." : "Upload Free PYQ"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ======= ADMIN EDIT PYQ MODAL (✏️ PENCIL) ======= */}
        {isAdmin && editingPyq && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => !isUpdating && setEditingPyq(null)}
          >
            <div
              className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => setEditingPyq(null)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl cursor-pointer disabled:opacity-40"
              >
                ✕
              </button>
              <h2 className="text-xl font-extrabold text-gray-900 mb-1">✏️ Edit PYQ Paper</h2>
              <p className="text-xs text-purple-700 font-bold mb-4">
                {selectedCollege?.shortName || editingPyq.college_id}
              </p>

              <form onSubmit={handleAdminUpdatePyq} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Paper Title</label>
                  <input
                    required
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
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
                      value={editSubjectCode}
                      onChange={(e) => setEditSubjectCode(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Exam Year / Session
                    </label>
                    <input
                      type="text"
                      value={editExamYear}
                      onChange={(e) => setEditExamYear(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <BranchMultiSelect value={editBranch} onChange={setEditBranch} uppercase />
                </div>

                <div>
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

                <div className="border-2 border-dashed border-purple-200 rounded-xl p-4 text-center hover:bg-purple-50/40 transition">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="pyqPdfEdit"
                  />
                  <label htmlFor="pyqPdfEdit" className="cursor-pointer flex flex-col items-center">
                    <span className="text-2xl mb-1">📄</span>
                    <span className="text-xs font-extrabold text-purple-700 line-clamp-1">
                      {editFile ? editFile.name : "Replace PYQ PDF (Optional)"}
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isUpdating}
                  className="w-full bg-purple-600 text-white font-bold p-3 rounded-xl text-sm hover:bg-purple-700 disabled:opacity-60 transition shadow-md cursor-pointer"
                >
                  {isUpdating ? "Saving..." : "Save PYQ Changes"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ======= STUDENT LOGIN MODAL ======= */}
        {showLoginModal && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowLoginModal(false)}
          >
            <div
              className="bg-white p-6 rounded-3xl shadow-2xl max-w-sm w-full relative text-center space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl cursor-pointer"
              >
                ✕
              </button>
              <div className="w-14 h-14 bg-purple-100 text-purple-700 rounded-2xl flex items-center justify-center text-2xl mx-auto">
                🔒
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-gray-900">Free Login Required</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Free PYQ PDF open aur download karne ke liye 1-click Google login karein.
                </p>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleSocialLogin("google")}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-extrabold py-3 rounded-xl text-sm shadow-md transition cursor-pointer"
                >
                  Continue with Google
                </button>
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2.5 rounded-xl text-xs transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
