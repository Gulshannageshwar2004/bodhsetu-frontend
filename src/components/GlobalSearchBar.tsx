"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookBookmark,
  BookOpen,
  Books,
  ClipboardText,
  Compass,
  DownloadSimple,
  FileText,
  GraduationCap,
  MagnifyingGlass,
  TrendUp,
  X,
} from "@phosphor-icons/react";
import {
  executePdfAction,
  isStudentLoggedIn,
  logStudentActivity,
  savePendingAction,
} from "../utils/pendingAction";

const API_BASE = "https://api.bodhsetu.in";
const SANITY_PROJECT_ID = "1qqukpw2";
const SANITY_DATASET = "production";
const SANITY_API_VERSION = "2024-01-01";

const BRANCH_ITEMS = [
  // B.Tech / Engineering
  {
    slug: "cse",
    label: "Computer Science (CSE)",
    keywords:
      "cse btech computer science coding dsa dbms database sql os operating system cd compiler design cn computer networks toc automata ada daa oops java python c++ software engineering cloud computing first year 1st year physics chemistry maths m1 m2 m3",
  },
  {
    slug: "cse-aiml",
    label: "CSE - AI & ML",
    keywords:
      "aiml btech ai ml machine learning artificial intelligence deep learning nlp python dsa dbms os data structures cse first year 1st year maths m1 m2",
  },
  {
    slug: "cse-ds",
    label: "CSE - Data Science",
    keywords:
      "ds btech data science cseds python analytics statistics dbms sql machine learning dsa os compiler computation mathematics cloud computing first year 1st year maths m1 m2",
  },
  {
    slug: "it",
    label: "Information Technology (IT)",
    keywords:
      "it btech information technology web development dbms os dsa cn computer networks java python software engineering first year 1st year maths m1 m2",
  },
  {
    slug: "ece",
    label: "Electronics & Comm. (ECE)",
    keywords:
      "ece btech electronics communication vlsi digital electronics microprocessor signals analog circuits embedded first year 1st year physics chemistry maths m1 m2",
  },
  {
    slug: "me",
    label: "Mechanical Engineering (ME)",
    keywords:
      "me btech mechanical thermodynamics fluid mechanics som tom machine design cad manufacturing bme engineering graphics ed first year 1st year physics maths m1 m2",
  },
  {
    slug: "ce",
    label: "Civil Engineering (CE)",
    keywords:
      "ce btech civil structural survey geotechnical concrete bce mechanics hydraulics environmental first year 1st year physics chemistry maths m1 m2",
  },
  {
    slug: "ee",
    label: "Electrical Engineering (EE)",
    keywords:
      "ee btech electrical power circuits machines control system beee eee network analysis transformer first year 1st year physics maths m1 m2",
  },

  // Polytechnic (Diploma)
  {
    slug: "poly-cse",
    label: "Diploma CSE (Polytechnic)",
    keywords: "polytechnic diploma cse computer science coding programming rgpv poly",
  },
  {
    slug: "poly-me",
    label: "Diploma Mechanical (Polytechnic)",
    keywords: "polytechnic diploma mechanical me workshop thermodynamics poly",
  },
  {
    slug: "poly-ce",
    label: "Diploma Civil (Polytechnic)",
    keywords: "polytechnic diploma civil ce surveying concrete poly",
  },
  {
    slug: "poly-ee",
    label: "Diploma Electrical (Polytechnic)",
    keywords: "polytechnic diploma electrical ee circuits machines poly",
  },
  {
    slug: "poly-ece",
    label: "Diploma Electronics (Polytechnic)",
    keywords: "polytechnic diploma electronics ece digital circuits poly",
  },
  {
    slug: "poly-it",
    label: "Diploma IT (Polytechnic)",
    keywords: "polytechnic diploma it information technology web poly",
  },

  // Pharmacy
  {
    slug: "b-pharm",
    label: "B.Pharm (Pharmacy)",
    keywords: "pharmacy bpharm b pharm pharmaceutics pharmacology anatomy biochemistry",
  },
  {
    slug: "d-pharm",
    label: "D.Pharm (Pharmacy)",
    keywords: "pharmacy dpharm d pharm diploma pharmacy pharmaceutics pharmacology",
  },
  {
    slug: "m-pharm",
    label: "M.Pharm (Pharmacy)",
    keywords: "pharmacy mpharm m pharm master pharmacy pharmacology pharmaceutics",
  },
  {
    slug: "pharmaceutics",
    label: "Pharmaceutics",
    keywords: "pharmacy pharmaceutics dosage formulation bpharm",
  },
  {
    slug: "pharmacology",
    label: "Pharmacology",
    keywords: "pharmacy pharmacology drugs clinical toxicology bpharm",
  },
  {
    slug: "pharm-chem",
    label: "Pharmaceutical Chemistry",
    keywords: "pharmacy pharmaceutical chemistry organic medicinal bpharm",
  },

  // MBA
  {
    slug: "mba-core",
    label: "MBA Core (1st Year)",
    keywords: "mba core management accounting economics business statistics marketing finance hr",
  },
  {
    slug: "mba-marketing",
    label: "MBA — Marketing Management",
    keywords: "mba marketing brand consumer digital sales management",
  },
  {
    slug: "mba-finance",
    label: "MBA — Finance Management",
    keywords: "mba finance financial accounting corporate investment banking",
  },
  {
    slug: "mba-hr",
    label: "MBA — Human Resource (HR)",
    keywords: "mba hr human resource organizational behavior management",
  },
  {
    slug: "mba-operations",
    label: "MBA — Operations & Supply Chain",
    keywords: "mba operations supply chain logistics quality management",
  },
  {
    slug: "mba-analytics",
    label: "MBA — Business Analytics / IT",
    keywords: "mba analytics business intelligence data it management",
  },

  // M.Tech
  {
    slug: "mtech-cse",
    label: "M.Tech CSE",
    keywords: "mtech m tech cse computer science algorithms distributed systems",
  },
  {
    slug: "mtech-ds-ai",
    label: "M.Tech Data Science & AI",
    keywords: "mtech m tech data science ai ml deep learning analytics",
  },
  {
    slug: "mtech-vlsi",
    label: "M.Tech VLSI & Embedded",
    keywords: "mtech m tech vlsi embedded electronics ece",
  },
  {
    slug: "mtech-me",
    label: "M.Tech Mechanical / Thermal",
    keywords: "mtech m tech mechanical thermal design manufacturing",
  },
  {
    slug: "mtech-ce",
    label: "M.Tech Structural / Civil",
    keywords: "mtech m tech structural civil geotechnical",
  },
  {
    slug: "mtech-ee",
    label: "M.Tech Power Systems (EE)",
    keywords: "mtech m tech power systems electrical ee",
  },

  // Nursing
  {
    slug: "bsc-nursing",
    label: "B.Sc Nursing",
    keywords:
      "nursing bsc b sc anatomy physiology biochemistry nutrition microbiology pharmacology medical surgical pediatric obstetrics",
  },
  {
    slug: "gnm-nursing",
    label: "GNM Nursing",
    keywords: "nursing gnm general nursing midwifery anatomy physiology community health",
  },
  {
    slug: "anm-nursing",
    label: "ANM Nursing",
    keywords: "nursing anm auxiliary nurse midwifery primary health care",
  },
  {
    slug: "pb-bsc-nursing",
    label: "Post Basic B.Sc Nursing",
    keywords: "nursing post basic pb bsc nursing medical surgical",
  },
  {
    slug: "msc-nursing",
    label: "M.Sc Nursing",
    keywords: "nursing msc m sc master nursing research clinical",
  },
];

const SUBJECT_SYNONYMS: Record<string, string[]> = {
  dbms: ["dbms", "database", "database management", "sql"],
  database: ["database", "dbms", "sql"],
  os: ["os", "operating system", "operating systems"],
  dsa: ["dsa", "data structure", "data structures", "algorithm", "algorithms"],
  cd: ["cd", "compiler", "compiler design"],
  compiler: ["compiler", "compiler design", "cd"],
  cn: ["cn", "computer network", "computer networks", "networking"],
  toc: ["toc", "theory of computation", "automata", "flat"],
  ada: ["ada", "daa", "algorithm", "algorithms"],
  daa: ["daa", "ada", "algorithm", "algorithms"],
  oops: ["oops", "oop", "object oriented", "java", "c++"],
  aiml: ["aiml", "ai", "ml", "machine learning", "artificial intelligence"],
  ai: ["ai", "artificial intelligence", "aiml"],
  ml: ["ml", "machine learning", "aiml"],
  ds: ["ds", "data science", "cseds"],
  cseds: ["cseds", "ds", "data science"],
  cloud: ["cloud", "cloud computing", "aws", "gcp"],
  m1: ["m1", "mathematics", "maths", "math"],
  m2: ["m2", "mathematics", "maths", "math"],
  m3: ["m3", "mathematics", "maths", "math"],
  math: ["math", "maths", "mathematics", "computation mathematics"],
  maths: ["maths", "math", "mathematics", "computation mathematics"],
  bme: ["bme", "mechanical", "basic mechanical"],
  beee: ["beee", "eee", "electrical", "basic electrical"],
  bce: ["bce", "civil", "basic civil"],
  ed: ["ed", "eg", "engineering graphics", "engineering drawing"],
  eg: ["eg", "ed", "engineering graphics", "engineering drawing"],
  "1st": ["1st year", "first year", "sem 1", "sem 2"],
  first: ["first year", "1st year", "sem 1", "sem 2"],
  poly: ["poly", "polytechnic", "diploma"],
  diploma: ["diploma", "polytechnic", "poly"],
  bpharm: ["bpharm", "b-pharm", "b pharm", "pharmacy"],
  dpharm: ["dpharm", "d-pharm", "d pharm", "pharmacy"],
  mpharm: ["mpharm", "m-pharm", "m pharm", "pharmacy"],
  mtech: ["mtech", "m tech", "m.tech"],
  nursing: ["nursing", "bsc nursing", "gnm", "anm", "anatomy"],
  gnm: ["gnm", "gnm nursing", "nursing"],
  anm: ["anm", "anm nursing", "nursing"],
  anatomy: ["anatomy", "bsc nursing", "nursing", "physiology"],
};

const NOTE_INTENT_WORDS = new Set([
  "note",
  "notes",
  "handwritten",
  "handwriting",
  "handwritting",
  "hd",
  "premium",
  "pdf",
  "pdfs",
  "branch",
]);

const PYQ_INTENT_WORDS = new Set([
  "pyq",
  "pyqs",
  "paper",
  "papers",
  "question",
  "questions",
  "previous",
  "exam",
  "rgpv",
]);

const BOOK_INTENT_WORDS = new Set([
  "book",
  "books",
  "ebook",
  "ebooks",
  "novel",
  "novels",
  "hindi",
  "library",
]);

const TOPIC_INTENT_WORDS = new Set([
  "topic",
  "topics",
  "guide",
  "guides",
  "syllabus",
  "tutorial",
  "tutorials",
  "unit",
  "units",
  "explain",
  "explanation",
]);

const FILLER_WORDS = new Set([
  "for",
  "of",
  "in",
  "the",
  "and",
  "ka",
  "ke",
  "ki",
  "chahiye",
  "free",
  "download",
  "best",
  "btech",
  "b.tech",
  "engineering",
  "subject",
  "subjects",
  "all",
  "study",
  "material",
  "year",
  "sem",
  "semester",
]);

const POPULAR_SEARCHES = [
  "DBMS Notes",
  "Compiler Design",
  "Operating System",
  "PYQ Papers",
  "Nursing Notes",
  "Free Books",
];

type SearchIntent = "notes" | "pyqs" | "books" | "topics" | null;

interface SearchBook {
  id: number;
  title: string;
  category?: string;
  thumbnail_path?: string;
}

interface SearchPyq {
  id: number;
  title: string;
  branch?: string;
  semester?: string;
  exam_year?: string;
  subject_code?: string;
}

interface SearchSubject {
  _id: string;
  title: string;
  slug: string;
  category?: string;
  description?: string;
}

interface SearchTopic {
  _id: string;
  title: string;
  slug: string;
  subjectSlug?: string;
  subjectTitle?: string;
  unitNumber?: number;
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

function isSafeTopicPath(path: string): boolean {
  return /^\/topics(\/[a-zA-Z0-9_-]+)*$/.test(path);
}

function isSafeBranchSlug(slug: string): boolean {
  return /^[a-z0-9-]+$/.test(slug);
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9+\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseSearchQuery(rawQuery: string): {
  normalized: string;
  coreTokens: string[];
  intent: SearchIntent;
  wantsPremiumNotes: boolean;
} {
  const normalized = normalizeText(rawQuery);
  const rawTokens = normalized.split(" ").filter(Boolean);

  let intent: SearchIntent = null;
  let wantsPremiumNotes = false;
  const coreTokens: string[] = [];

  for (const token of rawTokens) {
    if (token === "hd" || token === "premium") {
      wantsPremiumNotes = true;
    }
    if (NOTE_INTENT_WORDS.has(token)) {
      if (!intent) intent = "notes";
      continue;
    }
    if (PYQ_INTENT_WORDS.has(token)) {
      if (!intent) intent = "pyqs";
      continue;
    }
    if (TOPIC_INTENT_WORDS.has(token)) {
      if (!intent) intent = "topics";
      continue;
    }
    if (BOOK_INTENT_WORDS.has(token)) {
      if (!intent) intent = "books";
      continue;
    }
    if (FILLER_WORDS.has(token)) {
      continue;
    }
    coreTokens.push(token);
  }

  return { normalized, coreTokens, intent, wantsPremiumNotes };
}

function scoreTextMatch(
  haystackRaw: string,
  normalizedQuery: string,
  coreTokens: string[]
): number {
  const haystack = normalizeText(haystackRaw);
  if (!haystack) return 0;

  let score = 0;

  if (normalizedQuery && haystack.includes(normalizedQuery)) {
    score += 10;
  }

  if (coreTokens.length === 0) return score;

  let matchedCount = 0;
  for (const token of coreTokens) {
    const variants = SUBJECT_SYNONYMS[token] || [token];
    let bestTokenScore = 0;

    for (const variant of variants) {
      if (haystack === variant) {
        bestTokenScore = Math.max(bestTokenScore, 8);
      } else if (
        haystack.includes(` ${variant} `) ||
        haystack.startsWith(`${variant} `) ||
        haystack.endsWith(` ${variant}`)
      ) {
        bestTokenScore = Math.max(bestTokenScore, 6);
      } else if (haystack.includes(variant)) {
        bestTokenScore = Math.max(bestTokenScore, 4);
      }
    }

    if (bestTokenScore > 0) {
      matchedCount += 1;
      score += bestTokenScore;
    }
  }

  if (matchedCount === 0) return 0;
  if (matchedCount === coreTokens.length) score += 4;

  return score;
}

export default function GlobalSearchBar({
  onRequireLogin,
}: {
  onRequireLogin: () => void;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasLoadedRef = useRef(false);
  const isFetchingRef = useRef(false);

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [books, setBooks] = useState<SearchBook[]>([]);
  const [pyqs, setPyqs] = useState<SearchPyq[]>([]);
  const [subjects, setSubjects] = useState<SearchSubject[]>([]);
  const [topics, setTopics] = useState<SearchTopic[]>([]);

  const ensureDataLoaded = async () => {
    if (hasLoadedRef.current || isFetchingRef.current) return;
    isFetchingRef.current = true;
    setIsLoading(true);

    const sanityGroq = encodeURIComponent(
      `{
        "subjects": *[_type == "subject" && defined(slug.current)]{ _id, title, "slug": slug.current, category, description },
        "topics": *[_type == "topic" && defined(slug.current)]{ _id, title, "slug": slug.current, "subjectSlug": subject->slug.current, "subjectTitle": subject->title, unitNumber }
      }`
    );
    const sanityUrl = `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${sanityGroq}`;

    try {
      const [bRes, pRes, sRes] = await Promise.all([
        fetch(`${API_BASE}/api/books/all`, { cache: "no-store" }).catch(() => null),
        fetch(`${API_BASE}/api/pyqs/`, { cache: "no-store" }).catch(() => null),
        fetch(sanityUrl).catch(() => null),
      ]);

      const [bData, pData, sData] = await Promise.all([
        bRes && bRes.ok ? bRes.json().catch(() => []) : Promise.resolve([]),
        pRes && pRes.ok ? pRes.json().catch(() => []) : Promise.resolve([]),
        sRes && sRes.ok ? sRes.json().catch(() => null) : Promise.resolve(null),
      ]);

      if (Array.isArray(bData)) setBooks(bData);
      if (Array.isArray(pData)) setPyqs(pData);
      if (sData?.result) {
        if (Array.isArray(sData.result.subjects)) setSubjects(sData.result.subjects);
        if (Array.isArray(sData.result.topics)) setTopics(sData.result.topics);
      }

      if ((bRes && bRes.ok) || (pRes && pRes.ok) || (sRes && sRes.ok)) {
        hasLoadedRef.current = true;
      }
    } catch {
      // Allows automatic retry on next focus if offline
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
        ensureDataLoaded();
      } else if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const results = useMemo(() => {
    const { normalized, coreTokens, intent, wantsPremiumNotes } = parseSearchQuery(query);
    if (!normalized) return null;

    const intentOnly = coreTokens.length === 0 && intent !== null;

    const matchedBooks =
      intentOnly && intent === "books"
        ? books.slice(0, 6)
        : books
            .map((b) => ({
              item: b,
              score: scoreTextMatch(
                `${b.title || ""} ${b.category || ""}`,
                normalized,
                coreTokens
              ),
            }))
            .filter((x) => x.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map((x) => x.item);

    const matchedBranches =
      intentOnly && intent === "notes"
        ? BRANCH_ITEMS.slice(0, 8)
        : BRANCH_ITEMS.map((br) => ({
            item: br,
            score: scoreTextMatch(
              `${br.label} ${br.slug} ${br.keywords}`,
              normalized,
              coreTokens
            ),
          }))
            .filter((x) => x.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map((x) => x.item);

    const matchedPyqs =
      intentOnly && intent === "pyqs"
        ? pyqs.slice(0, 6)
        : pyqs
            .map((p) => ({
              item: p,
              score: scoreTextMatch(
                `${p.title || ""} ${p.branch || ""} ${p.subject_code || ""} ${p.exam_year || ""} ${p.semester || ""}`,
                normalized,
                coreTokens
              ),
            }))
            .filter((x) => x.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map((x) => x.item);

    const matchedSubjects =
      intentOnly && intent === "topics"
        ? subjects.slice(0, 5)
        : subjects
            .map((s) => ({
              item: s,
              score: scoreTextMatch(
                `${s.title || ""} ${s.category || ""} ${s.description || ""}`,
                normalized,
                coreTokens
              ),
            }))
            .filter((x) => x.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 4)
            .map((x) => x.item);

    const matchedTopics =
      intentOnly && intent === "topics"
        ? topics.filter((t) => t.slug && t.subjectSlug).slice(0, 5)
        : topics
            .filter((t) => t.slug && t.subjectSlug)
            .map((t) => ({
              item: t,
              score: scoreTextMatch(
                `${t.title || ""} ${t.subjectTitle || ""}`,
                normalized,
                coreTokens
              ),
            }))
            .filter((x) => x.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map((x) => x.item);

    let sectionOrder: Array<"notes" | "topics" | "pyqs" | "books"> = [
      "topics",
      "notes",
      "pyqs",
      "books",
    ];
    if (intent === "notes") sectionOrder = ["notes", "topics", "pyqs", "books"];
    else if (intent === "pyqs") sectionOrder = ["pyqs", "notes", "topics", "books"];
    else if (intent === "books") sectionOrder = ["books", "notes", "topics", "pyqs"];
    else if (intent === "topics") sectionOrder = ["topics", "notes", "pyqs", "books"];

    const total =
      matchedBooks.length +
      matchedBranches.length +
      matchedPyqs.length +
      matchedSubjects.length +
      matchedTopics.length;

    return {
      books: matchedBooks,
      branches: matchedBranches,
      pyqs: matchedPyqs,
      subjects: matchedSubjects,
      topics: matchedTopics,
      sectionOrder,
      wantsPremiumNotes,
      total,
    };
  }, [query, books, pyqs, subjects, topics]);

  const handleBookClick = (book: SearchBook, action: "open" | "download") => {
    setIsOpen(false);
    if (!isStudentLoggedIn()) {
      savePendingAction({
        kind: "book",
        action,
        id: book.id,
        title: book.title,
        returnPath: "/",
      });
      onRequireLogin();
      return;
    }
    executePdfAction({
      kind: "book",
      id: book.id,
      title: book.title,
      action,
    });
  };

  const handleBranchNavigate = (
    slug: string,
    label: string,
    noteType: "free" | "premium"
  ) => {
    if (!isSafeBranchSlug(slug)) return;
    setIsOpen(false);
    setQuery("");
    const target = `/notes/${slug}/${noteType}`;
    logStudentActivity(
      "visit",
      "note",
      0,
      `${label} (${noteType.toUpperCase()} Notes)`,
      target
    );
    router.push(target);
  };

  const handlePyqNavigate = (pyq: SearchPyq) => {
    setIsOpen(false);
    setQuery("");
    logStudentActivity("visit", "pyq", pyq.id, pyq.title, "/pyq");
    router.push("/pyq");
  };

  const handleTopicNavigate = (path: string) => {
    if (!isSafeTopicPath(path)) return;
    setIsOpen(false);
    setQuery("");
    // Hard navigation required for multi-zone Next.js rewrite (/topics)
    window.location.href = path;
  };

  const applyQuickSearch = (term: string) => {
    setQuery(term);
    setIsOpen(true);
    ensureDataLoaded();
    inputRef.current?.focus();
  };

  // Pressing Enter opens the #1 matched result immediately
  const handleEnterSubmit = () => {
    if (!results || results.total === 0) {
      setIsOpen(true);
      return;
    }

    for (const section of results.sectionOrder) {
      if (section === "notes" && results.branches.length > 0) {
        const topBranch = results.branches[0];
        handleBranchNavigate(
          topBranch.slug,
          topBranch.label,
          results.wantsPremiumNotes ? "premium" : "free"
        );
        return;
      }
      if (section === "topics") {
        if (results.subjects.length > 0) {
          handleTopicNavigate(`/topics/${results.subjects[0].slug}`);
          return;
        }
        if (results.topics.length > 0) {
          const topTopic = results.topics[0];
          handleTopicNavigate(`/topics/${topTopic.subjectSlug}/${topTopic.slug}`);
          return;
        }
      }
      if (section === "pyqs" && results.pyqs.length > 0) {
        handlePyqNavigate(results.pyqs[0]);
        return;
      }
      if (section === "books" && results.books.length > 0) {
        handleBookClick(results.books[0], "open");
        return;
      }
    }
  };

  const renderSection = (section: "notes" | "topics" | "pyqs" | "books") => {
    if (!results) return null;

    if (section === "notes" && results.branches.length > 0) {
      return (
        <div key="sec-notes">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1.5">
            <FileText size={13} weight="duotone" className="text-blue-600" />
            Handwritten Branch Notes
          </div>
          <div className="space-y-1">
            {results.branches.map((br) => (
              <div
                key={br.slug}
                className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-slate-50 transition"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 truncate">
                  <GraduationCap
                    size={15}
                    weight="duotone"
                    className="text-blue-600 shrink-0"
                  />
                  <span className="truncate">{br.label}</span>
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleBranchNavigate(br.slug, br.label, "free")}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 text-[10px] font-semibold transition cursor-pointer"
                  >
                    Free
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBranchNavigate(br.slug, br.label, "premium")}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-[10px] font-semibold transition cursor-pointer"
                  >
                    HD Notes
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (section === "topics" && (results.subjects.length > 0 || results.topics.length > 0)) {
      return (
        <div key="sec-topics">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1.5">
            <BookBookmark size={13} weight="duotone" className="text-blue-600" />
            Topics &amp; Guides ({results.subjects.length + results.topics.length})
          </div>
          <div className="space-y-1">
            {results.subjects.map((sub) => (
              <button
                key={`sub-${sub._id}`}
                type="button"
                onClick={() => handleTopicNavigate(`/topics/${sub.slug}`)}
                className="w-full text-left flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer group"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 group-hover:text-blue-700 truncate">
                    {sub.title}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500 truncate">
                    {sub.category || "Complete Unit-wise Syllabus & Guides"}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md shrink-0">
                  Subject
                  <ArrowRight size={10} weight="bold" />
                </span>
              </button>
            ))}
            {results.topics.map((top) => (
              <button
                key={`top-${top._id}`}
                type="button"
                onClick={() =>
                  handleTopicNavigate(`/topics/${top.subjectSlug}/${top.slug}`)
                }
                className="w-full text-left flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer group"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 group-hover:text-blue-700 truncate">
                    {top.title}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500 truncate">
                    {[
                      top.subjectTitle,
                      top.unitNumber ? `Unit ${top.unitNumber}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Study Guide"}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md shrink-0">
                  Read
                  <ArrowRight size={10} weight="bold" />
                </span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (section === "pyqs" && results.pyqs.length > 0) {
      return (
        <div key="sec-pyqs">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1.5">
            <ClipboardText size={13} weight="duotone" className="text-emerald-600" />
            PYQ Papers ({results.pyqs.length})
          </div>
          <div className="space-y-1">
            {results.pyqs.map((pyq) => (
              <button
                key={`sp-${pyq.id}`}
                type="button"
                onClick={() => handlePyqNavigate(pyq)}
                className="w-full text-left flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer group"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 group-hover:text-emerald-700 truncate">
                    {pyq.title}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500 truncate">
                    {[pyq.branch, pyq.semester, pyq.subject_code, pyq.exam_year]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md shrink-0">
                  View
                  <ArrowRight size={10} weight="bold" />
                </span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (section === "books" && results.books.length > 0) {
      return (
        <div key="sec-books">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1.5">
            <Books size={13} weight="duotone" className="text-blue-600" />
            Free Books ({results.books.length})
          </div>
          <div className="space-y-1">
            {results.books.map((book) => (
              <div
                key={`sb-${book.id}`}
                className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-slate-50 transition"
              >
                <div
                  onClick={() => handleBookClick(book, "open")}
                  className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
                >
                  <div className="w-8 h-10 rounded-lg bg-slate-100 border border-slate-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                    {isSafeImageSrc(book.thumbnail_path) ? (
                      <img
                        src={book.thumbnail_path}
                        alt={book.title}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <BookOpen size={14} weight="duotone" className="text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {book.title}
                    </p>
                    <p className="text-[10px] font-medium text-slate-500">
                      {book.category || "Free E-Book"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleBookClick(book, "open")}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-semibold text-slate-700 transition cursor-pointer"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    aria-label={`Download ${book.title}`}
                    onClick={() => handleBookClick(book, "download")}
                    className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition cursor-pointer flex items-center justify-center"
                  >
                    <DownloadSimple size={12} weight="bold" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md z-50">
      <div className="relative flex items-center">
        <MagnifyingGlass
          size={15}
          weight="bold"
          className="absolute left-3.5 text-slate-400 pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          maxLength={100}
          aria-label="Search BodhSetu notes, PYQs, topics, and books"
          value={query}
          onFocus={() => {
            setIsOpen(true);
            ensureDataLoaded();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleEnterSubmit();
            }
          }}
          placeholder="Search DBMS, Compiler, PYQ, Nursing, Books..."
          className="w-full bg-slate-100/85 hover:bg-slate-100 focus:bg-white border border-slate-200/70 focus:border-blue-600 rounded-xl pl-9 pr-14 py-2 text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none transition"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-3 w-5 h-5 rounded-md hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 flex items-center justify-center transition cursor-pointer"
          >
            <X size={13} weight="bold" />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex absolute right-2.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200/90 px-1.5 py-0.5 rounded-md pointer-events-none">
            Ctrl K
          </kbd>
        )}
      </div>

      {/* Dropdown: Quick Guide for Empty Input */}
      {isOpen && query.trim().length === 0 && (
        <div className="absolute top-12 left-0 right-0 bg-white rounded-2xl shadow-2xl border border-slate-200/85 p-3.5 z-[100] space-y-3.5">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-2">
              <Compass size={13} weight="duotone" className="text-blue-600" />
              Explore BodhSetu
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => applyQuickSearch("notes")}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200/70 hover:border-blue-200 text-left transition cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <FileText size={16} weight="duotone" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Handwritten Notes
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium truncate">
                    Free &amp; HD Branch PDFs
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTopicNavigate("/topics")}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200/70 hover:border-blue-200 text-left transition cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                  <BookBookmark size={16} weight="duotone" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Topics &amp; Guides
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium truncate">
                    Unit-wise Explanations
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  router.push("/pyq");
                }}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200/70 hover:border-emerald-200 text-left transition cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <ClipboardText size={16} weight="duotone" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    PYQ Papers
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium truncate">
                    Previous Year Exams
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyQuickSearch("books")}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-amber-50/70 border border-slate-200/70 hover:border-amber-200 text-left transition cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <Books size={16} weight="duotone" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Free Books
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium truncate">
                    E-Books &amp; Novels
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-2">
              <TrendUp size={13} weight="duotone" className="text-amber-500" />
              Popular Searches
            </p>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => applyQuickSearch(term)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-900 hover:text-white text-[11px] font-semibold text-slate-600 transition cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Dropdown Results */}
      {isOpen && query.trim().length > 0 && (
        <div className="absolute top-12 left-0 right-0 bg-white rounded-2xl shadow-2xl border border-slate-200/85 p-3 z-[100] max-h-[70vh] overflow-y-auto space-y-3">
          {isLoading && (!results || results.total === 0) ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-slate-200 border-t-blue-600" />
              Searching BodhSetu...
            </div>
          ) : results && results.total === 0 ? (
            <div className="py-5 text-center space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-700">
                  &ldquo;{query}&rdquo; ka exact match nahi mila.
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Try short names like DBMS, OS, Compiler, Nursing, ya direct section kholo:
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleTopicNavigate("/topics")}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-600 hover:text-white text-[11px] font-semibold transition cursor-pointer"
                >
                  <BookBookmark size={13} weight="duotone" />
                  Topics &amp; Guides
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleBranchNavigate("cse", "Computer Science (CSE)", "free")
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-900 hover:text-white text-[11px] font-semibold transition cursor-pointer"
                >
                  <FileText size={13} weight="duotone" />
                  CSE Notes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    router.push("/pyq");
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70 hover:bg-emerald-600 hover:text-white text-[11px] font-semibold transition cursor-pointer"
                >
                  <ClipboardText size={13} weight="duotone" />
                  All PYQs
                </button>
              </div>
            </div>
          ) : (
            <>
              {results?.sectionOrder.map((section) => renderSection(section))}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-medium text-slate-400 px-1">
                <span>
                  Press{" "}
                  <kbd className="px-1 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-semibold">
                    Enter
                  </kbd>{" "}
                  to open top result
                </span>
                <span>
                  <kbd className="px-1 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-semibold">
                    Esc
                  </kbd>{" "}
                  to close
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
