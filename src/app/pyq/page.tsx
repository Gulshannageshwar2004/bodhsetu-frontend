"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Buildings,
  CaretRight,
  DownloadSimple,
  Eye,
  FilePdf,
  Files,
  House,
  LockSimple,
  MagnifyingGlass,
  MapPin,
  PencilSimple,
  Plus,
  Trash,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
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
  value: string;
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

function findCourseForBranchToken(
  rawBranch: string
): { courseId: string; branchValue: string } | null {
  const tokens = String(rawBranch || "")
    .trim()
    .toUpperCase()
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  for (const tok of tokens) {
    for (const group of COURSE_GROUPS) {
      if (
        tok === group.allToken ||
        (group.id === "btech" && (tok === "ALL-BRANCHES" || tok === "ALL_BRANCHES"))
      ) {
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

  // In-App Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<PyqItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
        if (!isDeleting) setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isUploading, isUpdating, isDeleting]);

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
    if (!uploadFile) {
      toast.warning("Please select a PYQ PDF file.");
      return;
    }
    if (!uploadBranch.trim()) {
      toast.warning("Please select at least one branch.");
      return;
    }

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      toast.error("Session expired. Please login again from Dashboard.");
      return;
    }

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
        toast.success("PYQ uploaded successfully.");
      } else {
        toast.error(data.error || data.detail || "Upload failed.");
      }
    } catch {
      toast.error("Server connect nahi ho paya. Thodi der baad dobara try karein.");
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
    if (!editBranch.trim()) {
      toast.warning("Please select at least one branch.");
      return;
    }

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      toast.error("Session expired. Please login again from Dashboard.");
      return;
    }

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
        toast.success("PYQ changes saved.");
      } else {
        toast.error(data.error || data.detail || "Update failed.");
      }
    } catch {
      toast.error("Server connect nahi ho paya.");
    } finally {
      setIsUpdating(false);
    }
  };

  const confirmDeletePyq = async () => {
    if (!deleteTarget) return;

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      toast.error("Session expired. Please login again from Dashboard.");
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/pyqs/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && !data.error) {
        setPyqs((prev) => prev.filter((item) => item.id !== deleteTarget.id));
        if (viewingPyq?.id === deleteTarget.id) setViewingPyq(null);
        setDeleteTarget(null);
        toast.success("PYQ paper removed.");
      } else {
        toast.error(data.error || data.detail || "Delete failed.");
      }
    } catch {
      toast.error("Failed to delete PYQ.");
    } finally {
      setIsDeleting(false);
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
      toast.error("PDF link available nahi hai.");
      return;
    }

    try {
      const check = await fetch(pyq.file_path, { method: "HEAD" });
      if (check.status === 404) {
        toast.warning("Ye PYQ PDF update ya remove ho chuka hai. Thodi der baad check karein.");
        return;
      }
    } catch {
      // Proceed to open if HEAD check is skipped by CORS
    }

    recordPyqActivity(pyq);
    setViewingPyq(pyq);
  };

  // Download button: Direct PDF file download to device
  const handleDownloadPyq = async (pyq: PyqItem) => {
    if (!requireLogin()) return;

    if (!isSafePdfUrl(pyq.file_path)) {
      toast.error("PDF link available nahi hai.");
      return;
    }

    setDownloadingId(pyq.id);
    try {
      const response = await fetch(pyq.file_path);
      if (response.status === 404) {
        toast.warning("Ye PYQ PDF update ya remove ho chuka hai. Thodi der baad check karein.");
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
      toast.success("Download started.");
    } catch {
      recordPyqActivity(pyq);
      window.open(pyq.file_path, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingId(null);
    }
  };

  const selectedBranchDisplay = BRANCH_LABEL_MAP[selectedBranch] || selectedBranch;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F8FAFC] p-3 sm:p-5 md:p-8 pb-24 text-slate-900">
      <div className="max-w-7xl mx-auto">
        {/* Top Header */}
        <header className="flex items-center justify-between bg-white px-4 py-3.5 md:px-5 md:py-4 rounded-2xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] mb-4 gap-3">
          <div className="flex items-center gap-3 min-w-0">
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
              aria-label="Go back"
              className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-200/80 hover:text-slate-950 transition cursor-pointer shrink-0"
            >
              <ArrowLeft size={17} weight="bold" />
            </button>

            <img
              src="/icon.png"
              alt="BodhSetu"
              className="w-9 h-9 md:w-10 md:h-10 rounded-xl object-contain bg-white border border-slate-200/80 p-1 shrink-0"
            />

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-slate-950 leading-none">
                  PYQ Papers
                </h1>
                <span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200/70 font-semibold px-2 py-0.5 rounded-md">
                  Free Access
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] bg-slate-100 text-slate-600 font-medium px-2 py-0.5 rounded-md">
                  <MapPin size={12} weight="duotone" className="text-blue-600" />
                  Madhya Pradesh
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 truncate">
                Select your state and university to browse previous year question papers
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 transition cursor-pointer shrink-0"
          >
            <House size={15} weight="duotone" className="text-blue-600" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>
        </header>

        {/* Step Breadcrumb Bar */}
        <nav
          aria-label="PYQ navigation steps"
          className="flex items-center gap-1.5 text-xs font-semibold mb-4 overflow-x-auto pb-1"
        >
          <button
            type="button"
            onClick={() => {
              setSelectedStateCode("");
              setSelectedCollege(null);
              setPyqSearch("");
            }}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer shrink-0 whitespace-nowrap ${
              !selectedState
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:border-slate-300"
            }`}
          >
            1. State {selectedState ? `(${selectedState.code})` : ""}
          </button>
          <CaretRight size={13} className="text-slate-400 shrink-0" weight="bold" />
          <button
            type="button"
            disabled={!selectedState}
            onClick={() => {
              setSelectedCollege(null);
              setPyqSearch("");
            }}
            className={`px-3 py-1.5 rounded-lg transition shrink-0 whitespace-nowrap ${
              selectedState && !selectedCollege
                ? "bg-slate-900 text-white cursor-pointer"
                : selectedCollege
                ? "bg-white text-slate-700 border border-slate-200 hover:border-slate-300 cursor-pointer"
                : "bg-slate-100 text-slate-400 cursor-not-allowed"
            }`}
          >
            2. {selectedCollege ? selectedCollege.shortName : "University"}
          </button>
          <CaretRight size={13} className="text-slate-400 shrink-0" weight="bold" />
          <span
            className={`px-3 py-1.5 rounded-lg shrink-0 whitespace-nowrap ${
              selectedCollege ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400"
            }`}
          >
            3. Question Papers
          </span>
        </nav>

        {/* STEP 1: STATE SELECTION */}
        {!selectedState && (
          <section className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base md:text-lg font-bold tracking-tight text-slate-950">
                  Select your state
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Madhya Pradesh universities are live now. Other states are being added next.
                </p>
              </div>

              <select
                value={selectedStateCode}
                onChange={(e) => handleStateSelect(e.target.value)}
                className="border border-slate-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-slate-50/70 outline-none focus:border-blue-600 focus:bg-white cursor-pointer"
              >
                <option value="">Choose state...</option>
                {STATES_DATA.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.name} {st.active ? "(Live)" : "(Soon)"}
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
                  className={`p-4 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between min-h-[92px] ${
                    st.active
                      ? "bg-slate-900 text-white border-slate-900 hover:bg-slate-800 shadow-sm"
                      : "bg-white text-slate-800 border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold tracking-wide ${
                        st.active ? "text-slate-300" : "text-slate-400"
                      }`}
                    >
                      {st.code}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                        st.active
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {st.active ? "Live" : "Soon"}
                    </span>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-sm font-bold leading-tight">{st.name}</h3>
                    {st.active && (
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        {st.colleges.length} colleges &amp; universities
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* STEP 2: COLLEGE SELECTION */}
        {selectedState && !selectedCollege && (
          <section className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {selectedState.active ? (
              <>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base md:text-lg font-bold tracking-tight text-slate-950">
                      {selectedState.name} — Universities &amp; Colleges
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Papers for all RGPV-affiliated private colleges are listed under RGPV Bhopal.
                    </p>
                  </div>

                  <div className="relative w-full md:w-72">
                    <MagnifyingGlass
                      size={15}
                      weight="bold"
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={collegeSearch}
                      onChange={(e) => setCollegeSearch(e.target.value)}
                      placeholder="Search college, city, RGPV..."
                      className="w-full bg-slate-50/70 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium outline-none focus:border-blue-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                {/* City Filter Pills */}
                <div className="flex gap-1.5 overflow-x-auto pb-3 mb-3">
                  {cities.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setSelectedCity(city)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition cursor-pointer ${
                        selectedCity === city
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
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
                        className="p-4 rounded-xl border border-slate-200/90 hover:border-blue-400 hover:shadow-sm bg-white text-left transition-all cursor-pointer group flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md">
                              <MapPin size={11} weight="duotone" />
                              {college.city}
                            </span>
                            <span className="text-[11px] font-medium text-slate-400">
                              {college.type}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                            {college.shortName}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{college.name}</p>
                        </div>
                        <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-600 group-hover:text-blue-700">
                          <span className="truncate pr-2 text-[11px] text-slate-500">
                            {college.university}
                          </span>
                          <span className="inline-flex items-center gap-1 shrink-0 text-[11px]">
                            View papers
                            <ArrowRight size={13} weight="bold" />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl bg-slate-50/40">
                    <Buildings size={28} weight="duotone" className="mx-auto text-slate-400 mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No matching college found</p>
                    <p className="text-xs text-slate-500 mt-1">
                      If your college is RGPV affiliated, select RGPV Bhopal.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-3">
                  <Buildings size={24} weight="duotone" />
                </div>
                <h2 className="text-base md:text-lg font-bold text-slate-900">
                  {selectedState.name} papers coming soon
                </h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1.5">
                  Currently covering Madhya Pradesh universities (RGPV and major MP colleges).
                  We will expand to {selectedState.name} soon.
                </p>
                <div className="flex items-center justify-center gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => handleStateSelect("MP")}
                    className="inline-flex items-center gap-1.5 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl hover:bg-slate-800 transition cursor-pointer"
                  >
                    Browse Madhya Pradesh
                    <ArrowRight size={14} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStateCode("")}
                    className="bg-slate-100 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl hover:bg-slate-200/80 transition cursor-pointer"
                  >
                    Change state
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* STEP 3: SELECTED COLLEGE PYQ VIEW */}
        {selectedState && selectedCollege && (
          <section className="bg-white rounded-2xl p-4 sm:p-5 md:p-6 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {/* College Title & Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-4">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                    {selectedState.code} · {selectedCollege.city}
                  </span>
                  <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-2 py-0.5 rounded-md">
                    Free
                  </span>
                  <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md tabular-nums">
                    {visiblePyqs.length} {visiblePyqs.length === 1 ? "Paper" : "Papers"}
                  </span>
                </div>
                <h2 className="text-base md:text-xl font-bold tracking-tight text-slate-950 mt-1.5 leading-snug">
                  {selectedCollege.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{selectedCollege.university}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openUploadModal}
                    className="bg-blue-600 text-white text-xs font-semibold px-3.5 py-2 rounded-xl hover:bg-blue-700 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={14} weight="bold" />
                    Upload PYQ
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCollege(null);
                    setPyqSearch("");
                  }}
                  className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-3 py-2 rounded-xl transition cursor-pointer"
                >
                  Change college
                </button>
              </div>
            </div>

            {/* Compact Course Tabs + Branch + Semester Filters + Quick Search */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5 pb-4 border-b border-slate-100">
              <div className="space-y-3 min-w-0 flex-1">
                {/* Course Tabs */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Course
                  </p>
                  <div className="flex flex-nowrap md:flex-wrap gap-1.5 overflow-x-auto pb-1">
                    {COURSE_GROUPS.map((course) => {
                      const active = selectedCourseId === course.id;
                      return (
                        <button
                          key={course.id}
                          type="button"
                          onClick={() => handleCourseSelect(course.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 border ${
                            active
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          {course.shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Branch Filter (Only Active Course) */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    {activeCourse.shortName} Branch
                  </p>
                  <div className="flex flex-nowrap md:flex-wrap gap-1.5 overflow-x-auto pb-1">
                    {activeCourse.branches.map((br) => (
                      <button
                        key={br.value}
                        type="button"
                        onClick={() => setSelectedBranch(br.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 ${
                          selectedBranch === br.value
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
                        }`}
                      >
                        {br.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Semester Filter */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Semester
                  </p>
                  <div className="flex flex-nowrap md:flex-wrap gap-1.5 overflow-x-auto pb-1">
                    {SEMESTERS.map((sem) => (
                      <button
                        key={sem}
                        type="button"
                        onClick={() => setSelectedSem(sem)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 border ${
                          selectedSem === sem
                            ? "bg-blue-50 text-blue-700 border-blue-300"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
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
                <MagnifyingGlass
                  size={15}
                  weight="bold"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={pyqSearch}
                  onChange={(e) => setPyqSearch(e.target.value)}
                  placeholder="Filter subject, code, year..."
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-medium outline-none focus:border-blue-600 focus:bg-white transition"
                />
              </div>
            </div>

            {/* Portrait PYQ Cards Grid */}
            {isLoadingPyqs ? (
              <div className="flex justify-center items-center py-16">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-200 border-t-blue-600" />
              </div>
            ) : visiblePyqs.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 md:gap-4">
                {visiblePyqs.map((pyq) => (
                  <article
                    key={pyq.id}
                    className="group bg-white rounded-2xl p-2.5 sm:p-3 border border-slate-200/90 hover:border-blue-300 hover:shadow-md transition-all flex flex-col h-full"
                  >
                    {/* Tall Portrait PDF Preview Area */}
                    <div
                      onClick={() => handleOpenPyq(pyq)}
                      className="w-full aspect-[3/4] rounded-xl mb-2.5 overflow-hidden relative border border-slate-200/80 bg-slate-50 cursor-pointer flex flex-col justify-between"
                    >
                      {/* Admin Floating Edit Icon */}
                      {isAdmin && (
                        <button
                          type="button"
                          title="Edit PYQ"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(pyq);
                          }}
                          className="absolute top-2 left-2 z-30 w-7 h-7 bg-white/95 hover:bg-slate-900 hover:text-white text-slate-700 border border-slate-200/80 rounded-lg flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                        >
                          <PencilSimple size={13} weight="bold" />
                        </button>
                      )}

                      {/* Top Right Badges */}
                      <div className="absolute top-2 right-2 z-20 flex flex-col items-end gap-1">
                        <span className="bg-slate-900/85 backdrop-blur-xs text-white text-[9px] font-bold tracking-wide px-1.5 py-0.5 rounded">
                          PDF
                        </span>
                        <span className="bg-emerald-600 text-white text-[9px] font-bold tracking-wide px-1.5 py-0.5 rounded">
                          FREE
                        </span>
                      </div>

                      {/* Desktop Live PDF First-Page Preview + Mobile Fallback */}
                      {!isMobileView && isSafePdfUrl(pyq.file_path) ? (
                        <>
                          <div className="absolute inset-0 z-10 bg-transparent group-hover:bg-slate-900/5 transition-colors" />
                          <iframe
                            src={`${pyq.file_path}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                            loading="lazy"
                            className="w-full h-[140%] pointer-events-none -mt-10 bg-white"
                            title={pyq.title}
                          />
                        </>
                      ) : (
                        <div className="w-full h-full p-3 pt-10 flex flex-col items-center justify-center text-center bg-gradient-to-b from-slate-50 to-white">
                          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center mb-2.5">
                            <FilePdf size={24} weight="duotone" />
                          </div>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                            {pyq.semester}
                          </span>
                          <p className="text-xs font-bold text-slate-800 mt-2 line-clamp-3 leading-snug">
                            {pyq.title}
                          </p>
                          {(pyq.subject_code || pyq.exam_year) && (
                            <p className="text-[10px] font-semibold text-blue-600 mt-1.5">
                              {[pyq.subject_code, pyq.exam_year].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Bottom Strip inside Preview Box */}
                      <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent px-2.5 py-2 flex items-center justify-between text-white">
                        <span className="text-[10px] font-semibold truncate">
                          {pyq.semester}
                          {pyq.exam_year ? ` · ${pyq.exam_year}` : ""}
                        </span>
                        <span
                          title={pyq.branch}
                          className="text-[9px] font-semibold bg-white/20 backdrop-blur-xs px-1.5 py-0.5 rounded shrink-0 ml-1 max-w-[96px] truncate"
                        >
                          {formatBranchLabel(pyq.branch)}
                        </span>
                      </div>
                    </div>

                    {/* Title & Meta Info */}
                    <h3
                      title={pyq.title}
                      className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug line-clamp-2 mb-1"
                    >
                      {pyq.title}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 truncate mb-3">
                      {pyq.subject_code ? `${pyq.subject_code} · ` : ""}
                      {pyq.file_size || "PDF"}
                    </p>

                    {/* Action Buttons */}
                    <div className="mt-auto space-y-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenPyq(pyq)}
                          className="w-full bg-slate-900 text-white py-2 px-1.5 rounded-xl text-[11px] font-semibold hover:bg-slate-800 transition cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <Eye size={13} weight="bold" />
                          Open
                        </button>
                        <button
                          type="button"
                          disabled={downloadingId === pyq.id}
                          onClick={() => handleDownloadPyq(pyq)}
                          className="w-full bg-blue-600 text-white py-2 px-1.5 rounded-xl text-[11px] font-semibold hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <DownloadSimple size={13} weight="bold" />
                          {downloadingId === pyq.id ? "..." : "Save"}
                        </button>
                      </div>

                      {isAdmin && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(pyq)}
                            className="w-full text-slate-700 hover:bg-slate-100 text-[10px] font-semibold py-1.5 border border-slate-200 rounded-lg transition cursor-pointer inline-flex items-center justify-center gap-1"
                          >
                            <PencilSimple size={12} weight="bold" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(pyq)}
                            className="w-full text-red-600 hover:text-white hover:bg-red-600 text-[10px] font-semibold py-1.5 border border-red-200 rounded-lg transition cursor-pointer inline-flex items-center justify-center gap-1"
                          >
                            <Trash size={12} weight="bold" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="text-center py-14 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <Files size={22} weight="duotone" />
                </div>
                <h3 className="text-sm md:text-base font-bold text-slate-800">
                  {pyqSearch.trim()
                    ? `No papers matched "${pyqSearch.trim()}"`
                    : `${selectedCollege.shortName} — ${selectedBranchDisplay} (${selectedSem})`}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto px-3">
                  {pyqSearch.trim()
                    ? "Try clearing the search query to see all papers in this branch."
                    : isAdmin
                    ? "Use the Upload PYQ button above to add papers for this selection."
                    : "Papers for this branch and semester will be uploaded soon."}
                </p>
              </div>
            )}
          </section>
        )}

        {/* ======= FULL-SCREEN IN-APP PDF VIEWER MODAL ======= */}
        {viewingPyq && (
          <div className="fixed inset-0 z-50 bg-slate-950/95 flex flex-col">
            {/* Top Viewer Bar */}
            <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-3 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setViewingPyq(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs px-3 py-2 rounded-xl transition cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                >
                  <ArrowLeft size={14} weight="bold" />
                  Back
                </button>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {viewingPyq.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {formatBranchLabel(viewingPyq.branch)} · {viewingPyq.semester}
                    {viewingPyq.exam_year ? ` · ${viewingPyq.exam_year}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={viewingPyq.file_path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl transition"
                >
                  New Tab
                  <ArrowUpRight size={13} weight="bold" />
                </a>
                <button
                  type="button"
                  disabled={downloadingId === viewingPyq.id}
                  onClick={() => handleDownloadPyq(viewingPyq)}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  <DownloadSimple size={14} weight="bold" />
                  {downloadingId === viewingPyq.id ? "Saving..." : "Download"}
                </button>
              </div>
            </div>

            {/* PDF Content Frame */}
            <div className="flex-1 w-full bg-slate-900 relative overflow-hidden">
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
              <div className="bg-slate-900 text-slate-300 px-3.5 py-2.5 text-[11px] flex items-center justify-between border-t border-slate-800 shrink-0">
                <span>Preview load na ho toh direct open karein:</span>
                <a
                  href={viewingPyq.file_path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-blue-400 font-semibold underline ml-2 shrink-0"
                >
                  Open PDF
                  <ArrowUpRight size={12} weight="bold" />
                </a>
              </div>
            )}
          </div>
        )}

        {/* ======= ADMIN UPLOAD PYQ MODAL ======= */}
        {isAdmin && showUploadModal && selectedCollege && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
            onClick={() => !isUploading && setShowUploadModal(false)}
          >
            <div
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={isUploading}
                onClick={() => setShowUploadModal(false)}
                aria-label="Close modal"
                className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
              >
                <X size={17} weight="bold" />
              </button>
              <h2 className="text-lg font-bold text-slate-950 mb-0.5">Upload Free PYQ</h2>
              <p className="text-xs text-blue-600 font-semibold mb-4">
                {selectedCollege.shortName} ({selectedState?.name})
              </p>

              <form onSubmit={handleAdminUploadPyq} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Paper Title
                  </label>
                  <input
                    required
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Data Structures Dec 2024"
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium outline-none focus:border-blue-600"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Subject Code (Opt.)
                    </label>
                    <input
                      type="text"
                      value={uploadSubjectCode}
                      onChange={(e) => setUploadSubjectCode(e.target.value)}
                      placeholder="e.g. CS-303"
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Exam Year / Session
                    </label>
                    <input
                      type="text"
                      value={uploadExamYear}
                      onChange={(e) => setUploadExamYear(e.target.value)}
                      placeholder="e.g. Dec 2024"
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <BranchMultiSelect value={uploadBranch} onChange={setUploadBranch} uppercase />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={uploadSemester}
                    onChange={(e) => setUploadSemester(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-semibold bg-white outline-none focus:border-blue-600"
                  >
                    {UPLOAD_SEMESTERS.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    required
                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="pyqPdfUpload"
                  />
                  <label
                    htmlFor="pyqPdfUpload"
                    className="cursor-pointer flex flex-col items-center gap-1.5"
                  >
                    <UploadSimple size={22} weight="duotone" className="text-blue-600" />
                    <span className="text-xs font-semibold text-slate-700 line-clamp-1">
                      {uploadFile ? uploadFile.name : "Select PYQ PDF File (Required)"}
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full bg-blue-600 text-white font-semibold p-3 rounded-xl text-sm hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer"
                >
                  {isUploading ? "Uploading..." : "Upload Free PYQ"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ======= ADMIN EDIT PYQ MODAL ======= */}
        {isAdmin && editingPyq && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
            onClick={() => !isUpdating && setEditingPyq(null)}
          >
            <div
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => setEditingPyq(null)}
                aria-label="Close modal"
                className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
              >
                <X size={17} weight="bold" />
              </button>
              <h2 className="text-lg font-bold text-slate-950 mb-0.5">Edit PYQ Paper</h2>
              <p className="text-xs text-blue-600 font-semibold mb-4">
                {selectedCollege?.shortName || editingPyq.college_id}
              </p>

              <form onSubmit={handleAdminUpdatePyq} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Paper Title
                  </label>
                  <input
                    required
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium outline-none focus:border-blue-600"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Subject Code (Opt.)
                    </label>
                    <input
                      type="text"
                      value={editSubjectCode}
                      onChange={(e) => setEditSubjectCode(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Exam Year / Session
                    </label>
                    <input
                      type="text"
                      value={editExamYear}
                      onChange={(e) => setEditExamYear(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-medium outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <BranchMultiSelect value={editBranch} onChange={setEditBranch} uppercase />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={editSemester}
                    onChange={(e) => setEditSemester(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-semibold bg-white outline-none focus:border-blue-600"
                  >
                    {UPLOAD_SEMESTERS.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="pyqPdfEdit"
                  />
                  <label
                    htmlFor="pyqPdfEdit"
                    className="cursor-pointer flex flex-col items-center gap-1.5"
                  >
                    <UploadSimple size={22} weight="duotone" className="text-blue-600" />
                    <span className="text-xs font-semibold text-slate-700 line-clamp-1">
                      {editFile ? editFile.name : "Replace PYQ PDF (Optional)"}
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isUpdating}
                  className="w-full bg-slate-900 text-white font-semibold p-3 rounded-xl text-sm hover:bg-slate-800 disabled:opacity-60 transition cursor-pointer"
                >
                  {isUpdating ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ======= IN-APP DELETE CONFIRMATION MODAL ======= */}
        {isAdmin && deleteTarget && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
            onClick={() => !isDeleting && setDeleteTarget(null)}
          >
            <div
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 border border-red-100 flex items-center justify-center">
                <Trash size={20} weight="duotone" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-950">Delete PYQ paper?</h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  <span className="font-semibold text-slate-700">{deleteTarget.title}</span>{" "}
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
                  onClick={confirmDeletePyq}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-60"
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======= STUDENT LOGIN MODAL ======= */}
        {showLoginModal && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
            onClick={() => setShowLoginModal(false)}
          >
            <div
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full relative text-center space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                aria-label="Close login modal"
                className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
              >
                <X size={17} weight="bold" />
              </button>
              <div className="w-12 h-12 bg-blue-50 text-blue-600 border border-blue-100 rounded-2xl flex items-center justify-center mx-auto">
                <LockSimple size={24} weight="duotone" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-950">Sign in to access PYQs</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Free PYQ PDFs open aur download karne ke liye apne Google account se login karein.
                </p>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleSocialLogin("google")}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
                >
                  Continue with Google
                </button>
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="w-full bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer"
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
