"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { getYearlyPricing, type YearlyPricing } from "../utils/pricing";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookBookmark,
  BookOpen,
  Books,
  Briefcase,
  CaretDown,
  CaretLeft,
  CaretRight,
  CheckCircle,
  ClipboardText,
  Desktop,
  DownloadSimple,
  FileText,
  GearSix,
  Gift,
  GraduationCap,
  Heartbeat,
  House,
  Image as ImageIcon,
  List,
  LockSimple,
  PencilSimple,
  Pill,
  Plus,
  SignOut,
  Star,
  Trash,
  UploadSimple,
  UserCircle,
  Wrench,
  X,
} from "@phosphor-icons/react";
import PricingAndFooter from "../components/PricingAndFooter";
import TrendingBooksSection from "../components/TrendingBooksSection";
import SaveWishlistButtons from "../components/SaveWishlistButtons";
import {
  isStudentLoggedIn,
  savePendingAction,
  popPendingAction,
  executePdfAction,
} from "../utils/pendingAction";
import { ReviewModal } from "../components/ReviewFeedbackSystem";
import GlobalSearchBar from "../components/GlobalSearchBar";

const API_BASE = "https://api.bodhsetu.in";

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

type PhosphorIconComponent = typeof GearSix;

interface NoteCategoryConfig {
  label: string;
  title: string;
  Icon: PhosphorIconComponent;
  iconBg: string;
  iconColor: string;
  fields: { name: string; slug: string }[];
}

const NOTE_CATEGORIES: Record<string, NoteCategoryConfig> = {
  Engineering: {
    label: "Engineering",
    title: "Engineering Fields",
    Icon: GearSix,
    iconBg: "bg-blue-50 border-blue-100",
    iconColor: "text-blue-600",
    fields: [
      { name: "Computer Science (CSE)", slug: "cse" },
      { name: "Computer Science (CSE-DS)", slug: "cse-ds" },
      { name: "Computer Science (CSE-AIML)", slug: "cse-aiml" },
      { name: "Mechanical Engineering", slug: "me" },
      { name: "Civil Engineering", slug: "ce" },
      { name: "Electronics (ECE)", slug: "ece" },
      { name: "Information Tech (IT)", slug: "it" },
      { name: "Electrical (EE)", slug: "ee" },
    ],
  },
  Polytechnic: {
    label: "Polytechnic",
    title: "Polytechnic (Diploma) Branches",
    Icon: Wrench,
    iconBg: "bg-amber-50 border-amber-100",
    iconColor: "text-amber-600",
    fields: [
      { name: "Diploma CSE", slug: "poly-cse" },
      { name: "Diploma Mechanical", slug: "poly-me" },
      { name: "Diploma Civil", slug: "poly-ce" },
      { name: "Diploma Electrical", slug: "poly-ee" },
      { name: "Diploma Electronics (ECE)", slug: "poly-ece" },
      { name: "Diploma IT", slug: "poly-it" },
    ],
  },
  Pharmacy: {
    label: "Pharmacy",
    title: "Pharmacy Courses & Subjects",
    Icon: Pill,
    iconBg: "bg-emerald-50 border-emerald-100",
    iconColor: "text-emerald-600",
    fields: [
      { name: "B.Pharm", slug: "b-pharm" },
      { name: "D.Pharm", slug: "d-pharm" },
      { name: "M.Pharm", slug: "m-pharm" },
      { name: "Pharmaceutics", slug: "pharmaceutics" },
      { name: "Pharmacology", slug: "pharmacology" },
      { name: "Pharmaceutical Chemistry", slug: "pharm-chem" },
    ],
  },
  MBA: {
    label: "MBA",
    title: "MBA Specializations",
    Icon: Briefcase,
    iconBg: "bg-rose-50 border-rose-100",
    iconColor: "text-rose-600",
    fields: [
      { name: "MBA Core (1st Year)", slug: "mba-core" },
      { name: "Marketing Management", slug: "mba-marketing" },
      { name: "Finance Management", slug: "mba-finance" },
      { name: "Human Resource (HR)", slug: "mba-hr" },
      { name: "Operations & Supply Chain", slug: "mba-operations" },
      { name: "Business Analytics / IT", slug: "mba-analytics" },
    ],
  },
  MTech: {
    label: "M.Tech",
    title: "M.Tech Specializations",
    Icon: GraduationCap,
    iconBg: "bg-indigo-50 border-indigo-100",
    iconColor: "text-indigo-600",
    fields: [
      { name: "M.Tech CSE", slug: "mtech-cse" },
      { name: "M.Tech Data Science & AI", slug: "mtech-ds-ai" },
      { name: "M.Tech VLSI & Embedded", slug: "mtech-vlsi" },
      { name: "M.Tech Mechanical / Thermal", slug: "mtech-me" },
      { name: "M.Tech Structural / Civil", slug: "mtech-ce" },
      { name: "M.Tech Power Systems (EE)", slug: "mtech-ee" },
    ],
  },
  Nursing: {
    label: "Nursing",
    title: "Nursing Courses & Programs",
    Icon: Heartbeat,
    iconBg: "bg-teal-50 border-teal-100",
    iconColor: "text-teal-600",
    fields: [
      { name: "B.Sc Nursing", slug: "bsc-nursing" },
      { name: "GNM Nursing", slug: "gnm-nursing" },
      { name: "ANM Nursing", slug: "anm-nursing" },
      { name: "Post Basic B.Sc Nursing", slug: "pb-bsc-nursing" },
      { name: "M.Sc Nursing", slug: "msc-nursing" },
    ],
  },
};

function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

function isSafeLinkUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const mainRef = useRef<HTMLElement>(null);
  const checkoutInFlightRef = useRef(false);
  const [isNotesExpanded, setIsNotesExpanded] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [resumeBanner, setResumeBanner] = useState<{
    title: string;
    url: string;
  } | null>(null);
  const hasResumedRef = useRef(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);

  const [pricing, setPricing] = useState<YearlyPricing>(() =>
    getYearlyPricing()
  );

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Review & Live VIP Telemetry states
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewModalMode, setReviewModalMode] = useState<"normal" | "logout">(
    "normal"
  );
  const [hasReviewed, setHasReviewed] = useState(false);
  const [, setEngagementRefreshKey] = useState(0);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [, setSelectedField] = useState<string | null>(null);

  const [allBooks, setAllBooks] = useState<any[]>([]);
  const [showBookUploadModal, setShowBookUploadModal] = useState(false);
  const [bookUploadFile, setBookUploadFile] = useState<File | null>(null);
  const [bookThumbnailFile, setBookThumbnailFile] = useState<File | null>(null);
  const [bookThumbnailUrl, setBookThumbnailUrl] = useState("");

  // Admin Edit & Delete Book Modal states
  const [editingBook, setEditingBook] = useState<any | null>(null);
  const [editBookTitle, setEditBookTitle] = useState("");
  const [editBookCategory, setEditBookCategory] = useState("Psychology");
  const [editBookThumbUrl, setEditBookThumbUrl] = useState("");
  const [editBookThumbFile, setEditBookThumbFile] = useState<File | null>(null);
  const [editBookPdfFile, setEditBookPdfFile] = useState<File | null>(null);
  const [isUpdatingBook, setIsUpdatingBook] = useState(false);

  const [deleteBookTarget, setDeleteBookTarget] = useState<any | null>(null);
  const [isDeletingBook, setIsDeletingBook] = useState(false);

  const [isUploading, setIsUploading] = useState(false);

  const [profileImage, setProfileImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [userName, setUserName] = useState("Guest User");
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(userName);

  const [userStats, setUserStats] = useState({
    downloads: 0,
    reviews: 0,
    points: 0,
  });
  const [subscription, setSubscription] = useState({
    plan: "Free User",
    validity: "-",
  });

  const [, setPurchasedNotes] = useState<any[]>([]);
  const [, setUnlockedSingleNotes] = useState<string[]>([]);

  const closeSidebarOnMobile = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      setIsSidebarOpen(false);
    }
  };

  const navigateTab = (tab: "dashboard" | "notes" | "books") => {
    setActiveTab(tab);
    setSelectedCategory(null);
    setSelectedField(null);
    mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Sync client-side IST pricing clock cleanly after hydration
  useEffect(() => {
    setPricing(getYearlyPricing());
  }, []);

  // Escape key closes open modals cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowLoginModal(false);
        if (!isUploading) setShowBookUploadModal(false);
        if (!isUpdatingBook) setEditingBook(null);
        if (!isDeletingBook) setDeleteBookTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isUploading, isUpdatingBook, isDeletingBook]);

  const fetchUserProfile = async (email: string) => {
    try {
      const response = await fetch(
        `${API_BASE}/api/user/profile/?email=${encodeURIComponent(email)}`,
        { cache: "no-store" }
      );
      const data = await response.json();
      if (!data.error) {
        if (data.name) {
          setUserName(data.name);
          setTempName(data.name);
          localStorage.setItem("bodhsetu_user_name", data.name);
        }
        if (data.profile_image) setProfileImage(data.profile_image);
        if (data.subscription) setSubscription(data.subscription);
        if (data.stats) setUserStats(data.stats);
        if (data.purchased_notes) setPurchasedNotes(data.purchased_notes);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setProfileLoaded(true);
    }
  };

  const recordBookHistory = (
    bookId: number,
    title: string,
    fileSize?: string
  ) => {
    const activeEmail =
      userEmail || localStorage.getItem("bodhsetu_user_email");
    if (!activeEmail) return;

    const fileTitle = title.endsWith(".pdf") ? title : `${title}.pdf`;
    const sizeLabel = fileSize || "Book PDF";
    const permanentUrl = `${API_BASE}/api/books/file/${bookId}`;

    fetch(`${API_BASE}/api/user/record-download/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      keepalive: true,
      body: JSON.stringify({
        email: activeEmail,
        title: fileTitle,
        size: sizeLabel,
        type: "Book PDF",
        url: permanentUrl,
      }),
    })
      .then(() => {
        fetchUserProfile(activeEmail);
        setEngagementRefreshKey((k) => k + 1);
      })
      .catch(() => {});

    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    setPurchasedNotes((prev) => [
      {
        title: fileTitle,
        size: sizeLabel,
        time: now,
        type: "Book PDF",
        url: permanentUrl,
      },
      ...prev.filter((n) => n.title !== fileTitle),
    ]);
    setUserStats((prev) => ({ ...prev, downloads: prev.downloads + 1 }));
  };

  const loadRazorpay = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const existingScript = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );
      if (existingScript) {
        existingScript.addEventListener("load", () => resolve(true), {
          once: true,
        });
        existingScript.addEventListener("error", () => resolve(false), {
          once: true,
        });
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleCheckout = async (
    title: string,
    amount: number,
    type: "premium" | "note" | "book"
  ) => {
    if (checkoutInFlightRef.current) return;

    const effectiveAmount =
      type === "premium" ? getYearlyPricing().activePrice : amount;

    let storedEmail = "";
    try {
      storedEmail = (localStorage.getItem("bodhsetu_user_email") || "").trim();
    } catch {
      storedEmail = "";
    }
    const activeEmail = (userEmail || storedEmail).trim();

    // 1. Guest User -> Save checkout intent & prompt Login first
    if (!activeEmail) {
      savePendingAction({
        kind: "checkout",
        action: "pay",
        id: 0,
        title,
        amount: effectiveAmount,
        checkoutType: type,
        returnPath: "/",
      });
      setShowLoginModal(true);
      return;
    }

    // 2. Security: Prevent accidental double-charging if user already has Yearly Premium
    if (
      type === "premium" &&
      subscription.plan.toLowerCase().includes("premium")
    ) {
      setIsRightSidebarOpen(true);
      toast.info(
        "Aapka BodhSetu Yearly Premium Plan pehle se active hai. My Account mein apni validity check karein."
      );
      return;
    }

    checkoutInFlightRef.current = true;
    toast.info("Preparing secure Razorpay checkout...");

    const res = await loadRazorpay();
    if (!res) {
      checkoutInFlightRef.current = false;
      toast.error("Payment gateway load nahi ho paya. Kripya dobara try karein.");
      return;
    }

    try {
      const orderResponse = await fetch(
        `${API_BASE}/api/payment/create-order/?email=${encodeURIComponent(
          activeEmail
        )}&amount=${encodeURIComponent(
          String(effectiveAmount)
        )}&item_type=${encodeURIComponent(
          type
        )}&item_title=${encodeURIComponent(title)}`,
        { method: "POST", cache: "no-store" }
      );

      const orderData = await orderResponse.json().catch(() => null);
      if (
        !orderResponse.ok ||
        !orderData ||
        orderData.error ||
        !orderData.order_id ||
        !orderData.key_id
      ) {
        checkoutInFlightRef.current = false;
        toast.error(
          orderData?.error ||
            orderData?.detail ||
            "Order create nahi ho paya. Kripya dobara try karein."
        );
        return;
      }

      const RazorpayCtor = (
        window as unknown as {
          Razorpay?: new (options: Record<string, unknown>) => {
            open: () => void;
            on: (
              event: string,
              cb: (resp: { error?: { description?: string } }) => void
            ) => void;
          };
        }
      ).Razorpay;

      if (!RazorpayCtor) {
        checkoutInFlightRef.current = false;
        toast.error("Payment gateway unavailable. Page refresh karke try karein.");
        return;
      }

      const options: Record<string, unknown> = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: "INR",
        name: "BodhSetu",
        description:
          type === "premium"
            ? "Yearly All-Branch Pass (12 Months)"
            : `Unlock ${title}`,
        order_id: orderData.order_id,
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          toast.info("Verifying payment, please wait...");
          try {
            const verifyRes = await fetch(`${API_BASE}/api/payment/verify/`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: activeEmail,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                item_title: title,
                item_type: type,
              }),
            });

            const verifyData = await verifyRes.json().catch(() => null);
            if (!verifyRes.ok || !verifyData || verifyData.error) {
              toast.error(
                verifyData?.error ||
                  verifyData?.detail ||
                  `Verification failed. Payment ID: ${response.razorpay_payment_id}`
              );
              return;
            }

            if (type === "premium") {
              setSubscription({
                plan: "Yearly Premium Plan",
                validity: "1 Year Access",
              });
              setIsRightSidebarOpen(true);
              toast.success(
                "Payment successful. Welcome to BodhSetu Yearly Premium."
              );
            } else {
              setUnlockedSingleNotes((prev) =>
                prev.includes(title) ? prev : [...prev, title]
              );
              toast.success(`Payment successful. ${title} is now unlocked.`);
            }

            await fetchUserProfile(activeEmail);
            setEngagementRefreshKey((k) => k + 1);
          } catch {
            toast.error(
              `Network error during verification. Support ko Payment ID bhejein: ${response.razorpay_payment_id}`
            );
          } finally {
            checkoutInFlightRef.current = false;
          }
        },
        modal: {
          ondismiss: () => {
            checkoutInFlightRef.current = false;
          },
        },
        prefill: { name: userName, email: activeEmail },
        theme: { color: "#0f172a" },
      };

      const paymentObject = new RazorpayCtor(options);
      paymentObject.on("payment.failed", (resp) => {
        checkoutInFlightRef.current = false;
        toast.error(
          resp?.error?.description ||
            "Payment fail ya cancel ho gaya. Dobara try karein."
        );
      });
      paymentObject.open();
    } catch {
      checkoutInFlightRef.current = false;
      toast.error("Payment processing ke dauran error aaya. Dobara try karein.");
    }
  };

  // 1. Notes page se /?login=1 aane par Login Modal auto-open (URL clean karke)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("login") === "1" && !isStudentLoggedIn()) {
      setShowLoginModal(true);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  // 2. OAuth Callback + Saved Session Restore
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const loginStatus = urlParams.get("login");
    const emailParam = urlParams.get("email");
    const tokenParam = urlParams.get("token");

    const cachedName = localStorage.getItem("bodhsetu_user_name");
    if (cachedName) {
      setUserName(cachedName);
      setTempName(cachedName);
    }

    if (loginStatus === "success" && emailParam) {
      localStorage.setItem("bodhsetu_user_email", emailParam);
      if (tokenParam) {
        localStorage.setItem("bodhsetu_auth_token", tokenParam);
        setAuthToken(tokenParam);
      }
      setUserEmail(emailParam);
      setIsLoggedIn(true);
      setIsRightSidebarOpen(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
      const savedEmail = localStorage.getItem("bodhsetu_user_email");
      const savedToken = localStorage.getItem("bodhsetu_auth_token");
      if (savedEmail) {
        setUserEmail(savedEmail);
        setIsLoggedIn(true);
      } else {
        setProfileLoaded(true);
      }
      if (savedToken) {
        setAuthToken(savedToken);
      }
    }
  }, []);

  // 3. Login complete hote hi Pending Book / Note / Premium Checkout safely resume karo
  useEffect(() => {
    if (hasResumedRef.current || !userEmail || !profileLoaded) return;

    const redirectAfterLogin = localStorage.getItem(
      "bodhsetu_redirect_after_login"
    );
    if (redirectAfterLogin) {
      localStorage.removeItem("bodhsetu_redirect_after_login");
      if (/^\/(books|notes|pyq|profile)[a-zA-Z0-9/_-]*$/.test(redirectAfterLogin)) {
        hasResumedRef.current = true;
        router.push(redirectAfterLogin);
        return;
      }
    }

    const pending = popPendingAction();
    if (!pending) return;

    hasResumedRef.current = true;

    // A. Free ya Premium Note -> safe validated /notes/... route par bhejo (strict security)
    if (pending.kind === "free_note" || pending.kind === "premium_note") {
      const isSafeNotesPath =
        typeof pending.returnPath === "string" &&
        /^\/notes\/[a-zA-Z0-9/_-]+$/.test(pending.returnPath);

      if (isSafeNotesPath && pending.returnPath) {
        savePendingAction(pending);
        router.push(pending.returnPath);
      }
      return;
    }

    // B. Yearly Premium / Single Checkout -> verify alreadyPremium first, then auto-open Razorpay
    if (pending.kind === "checkout") {
      const alreadyPremium = subscription.plan
        .toLowerCase()
        .includes("premium");
      if (pending.checkoutType === "premium" && alreadyPremium) {
        setIsRightSidebarOpen(true);
        return;
      }
      const checkoutType = pending.checkoutType || "premium";
      const resolvedAmount =
        checkoutType === "premium"
          ? getYearlyPricing().activePrice
          : pending.amount || 19;

      setTimeout(() => {
        handleCheckout(
          pending.title || "BodhSetu Yearly Premium Plan",
          resolvedAmount,
          checkoutType
        );
      }, 450);
      return;
    }

    // C. Free Book -> record history + auto Open / Download
    if (pending.kind === "book") {
      recordBookHistory(pending.id, pending.title);
      const res = executePdfAction(pending, { skipRecord: true });
      if (res.blocked && isSafeLinkUrl(res.url)) {
        setResumeBanner({ title: pending.title, url: res.url });
      }
    }
  }, [userEmail, authToken, profileLoaded, subscription.plan, router]);

  useEffect(() => {
    if (!authToken) {
      setIsAdmin(false);
      return;
    }
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((data) => {
        setIsAdmin(Boolean(data?.authenticated && data?.is_admin));
      })
      .catch(() => setIsAdmin(false));
  }, [authToken]);

  useEffect(() => {
    if (isLoggedIn && userEmail) {
      fetchUserProfile(userEmail);
      fetch(
        `${API_BASE}/api/reviews/my-status?email=${encodeURIComponent(
          userEmail
        )}`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.has_reviewed) {
            setHasReviewed(true);
            localStorage.setItem("bodhsetu_has_reviewed", "1");
          } else {
            setHasReviewed(false);
            localStorage.removeItem("bodhsetu_has_reviewed");
          }
        })
        .catch(() => {});
    }
  }, [isLoggedIn, userEmail]);

  // 4. Auto Exit-Intent Review Trigger (Desktop mouseleave + Mobile tab switch return)
  useEffect(() => {
    if (!isLoggedIn || !userEmail || hasReviewed) return;
    if (
      localStorage.getItem("bodhsetu_has_reviewed") === "1" ||
      sessionStorage.getItem("bodhsetu_exit_review_shown") === "1"
    ) {
      return;
    }

    let armed = false;
    let leftTabOnce = false;
    const armTimer = setTimeout(() => {
      armed = true;
    }, 15000);

    const triggerOnce = () => {
      if (
        sessionStorage.getItem("bodhsetu_exit_review_shown") === "1" ||
        localStorage.getItem("bodhsetu_has_reviewed") === "1"
      ) {
        return;
      }
      sessionStorage.setItem("bodhsetu_exit_review_shown", "1");
      setReviewModalMode("normal");
      setShowReviewModal(true);
    };

    const handleMouseLeave = (e: MouseEvent) => {
      if (!armed || e.clientY > 5) return;
      triggerOnce();
    };

    const handleVisibilityChange = () => {
      if (!armed) return;
      if (document.visibilityState === "hidden") {
        leftTabOnce = true;
      } else if (document.visibilityState === "visible" && leftTabOnce) {
        triggerOnce();
      }
    };

    document.addEventListener("mouseleave", handleMouseLeave);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearTimeout(armTimer);
      document.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isLoggedIn, userEmail, hasReviewed]);

  useEffect(() => {
    if (activeTab === "dashboard" || activeTab === "books") {
      fetch(`${API_BASE}/api/books/all`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setAllBooks(data);
        })
        .catch(() => {});
    }
  }, [activeTab]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1280) {
        setIsSidebarOpen(false);
        setIsRightSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
        if (isLoggedIn) setIsRightSidebarOpen(true);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isLoggedIn]);

  const handleLogout = () => {
    localStorage.removeItem("bodhsetu_user_email");
    localStorage.removeItem("bodhsetu_auth_token");
    localStorage.removeItem("bodhsetu_user_name");
    localStorage.removeItem("bodhsetu_pending_action");
    localStorage.removeItem("bodhsetu_has_reviewed");
    sessionStorage.removeItem("bodhsetu_exit_review_shown");
    hasResumedRef.current = false;
    setProfileLoaded(false);
    setHasReviewed(false);
    setResumeBanner(null);
    setUserEmail(null);
    setAuthToken(null);
    setIsAdmin(false);
    setIsLoggedIn(false);
    setIsRightSidebarOpen(false);
    setProfileImage(null);
    setUserName("Guest User");
    setSubscription({ plan: "Free User", validity: "-" });
    setActiveTab("dashboard");
    setSelectedCategory(null);
    setSelectedField(null);
    setUserStats({ downloads: 0, reviews: 0, points: 0 });
    setPurchasedNotes([]);
    toast.success("Logged out safely.");
  };

  const handleLogoutClick = () => {
    if (
      !hasReviewed &&
      localStorage.getItem("bodhsetu_has_reviewed") !== "1"
    ) {
      setReviewModalMode("logout");
      setShowReviewModal(true);
    } else {
      handleLogout();
    }
  };

  const saveName = async () => {
    const cleaned = tempName.trim();
    if (!cleaned) {
      toast.warning("Please enter a valid name.");
      return;
    }
    setUserName(cleaned);
    setTempName(cleaned);
    localStorage.setItem("bodhsetu_user_name", cleaned);
    setIsEditingName(false);
    if (!userEmail) return;
    try {
      await fetch(
        `${API_BASE}/api/user/update-name/?email=${encodeURIComponent(
          userEmail
        )}&new_name=${encodeURIComponent(cleaned)}`,
        { method: "POST" }
      );
      toast.success("Profile name updated.");
    } catch {
      toast.error("Name update save nahi ho paya.");
    }
  };

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.warning("Sirf image file (JPG, PNG, WebP) select karein.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.warning("Profile photo 5 MB se chhoti honi chahiye.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    if (userEmail) formData.append("email", userEmail);
    try {
      const response = await fetch(`${API_BASE}/api/upload-profile/`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.image_url) {
        setProfileImage(data.image_url);
        toast.success("Profile photo updated.");
      } else {
        toast.error(data.error || "Photo upload failed.");
      }
    } catch {
      toast.error("Photo upload failed.");
    } finally {
      event.target.value = "";
    }
  };

  const handleAdminBookUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!bookUploadFile) {
      toast.warning("Please select a Book PDF file.");
      return;
    }
    if (!bookThumbnailFile && !bookThumbnailUrl.trim()) {
      toast.warning("Please select a Cover Image or paste a Cover Image URL.");
      return;
    }
    if (bookThumbnailUrl.trim() && !isSafeHttpUrl(bookThumbnailUrl)) {
      toast.warning("Cover Image URL http:// ya https:// se start hona chahiye.");
      return;
    }

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      toast.error("Session expired. Please Logout and Login again.");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    const target = e.currentTarget;
    const titleVal =
      (target.elements.namedItem("title") as HTMLInputElement)?.value || "";
    const categoryVal =
      (target.elements.namedItem("category") as HTMLSelectElement)?.value ||
      "Psychology";
    const priceVal =
      (target.elements.namedItem("price") as HTMLInputElement)?.value || "0";

    formData.append("title", titleVal.trim());
    formData.append("category", categoryVal);
    formData.append("price", priceVal || "0");
    formData.append("admin_email", userEmail || "");
    if (bookThumbnailFile) {
      formData.append("thumbnail", bookThumbnailFile);
    } else if (bookThumbnailUrl.trim()) {
      formData.append("thumbnail_url", bookThumbnailUrl.trim());
    }
    formData.append("file", bookUploadFile);

    try {
      const res = await fetch(`${API_BASE}/api/admin/upload-book/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (data.book) {
        setAllBooks((prev) => [...prev, data.book]);
        setShowBookUploadModal(false);
        setBookUploadFile(null);
        setBookThumbnailFile(null);
        setBookThumbnailUrl("");
        toast.success("Book uploaded successfully.");
      } else {
        toast.error(data.error || data.detail || "Upload failed.");
      }
    } catch {
      toast.error("Server connect nahi ho paya.");
    } finally {
      setIsUploading(false);
    }
  };

  const openEditBookModal = (book: any) => {
    setEditingBook(book);
    setEditBookTitle(book.title || "");
    setEditBookCategory(book.category || "Psychology");
    setEditBookThumbUrl(
      book.thumbnail_path && !String(book.thumbnail_path).startsWith("data:")
        ? book.thumbnail_path
        : ""
    );
    setEditBookThumbFile(null);
    setEditBookPdfFile(null);
  };

  const handleAdminBookUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingBook) return;
    if (editBookThumbUrl.trim() && !isSafeHttpUrl(editBookThumbUrl)) {
      toast.warning("Cover Image URL http:// ya https:// se start hona chahiye.");
      return;
    }

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      toast.error("Session expired. Please Logout and Login again.");
      return;
    }

    setIsUpdatingBook(true);
    const formData = new FormData();
    formData.append("title", editBookTitle.trim());
    formData.append("category", editBookCategory);
    formData.append("admin_email", userEmail || "");

    if (editBookThumbFile) {
      formData.append("thumbnail", editBookThumbFile);
    } else if (
      editBookThumbUrl.trim() &&
      editBookThumbUrl.trim() !== editingBook.thumbnail_path
    ) {
      formData.append("thumbnail_url", editBookThumbUrl.trim());
    }

    if (editBookPdfFile) {
      formData.append("file", editBookPdfFile);
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/admin/update-book/${editingBook.id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        }
      );
      const data = await res.json();
      if (data.book) {
        setAllBooks((prev) =>
          prev.map((b) => (b.id === data.book.id ? data.book : b))
        );
        setEditingBook(null);
        setEditBookThumbFile(null);
        setEditBookPdfFile(null);
        toast.success("Book updated successfully.");
      } else {
        toast.error(data.error || data.detail || "Update failed.");
      }
    } catch {
      toast.error("Server connect nahi ho paya.");
    } finally {
      setIsUpdatingBook(false);
    }
  };

  const confirmDeleteBook = async () => {
    if (!deleteBookTarget) return;
    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      toast.error("Session expired. Please Logout and Login again.");
      return;
    }

    setIsDeletingBook(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/admin/delete-book/${deleteBookTarget.id}?admin_email=${encodeURIComponent(
          userEmail || ""
        )}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        setAllBooks((prev) => prev.filter((b) => b.id !== deleteBookTarget.id));
        setDeleteBookTarget(null);
        toast.success("Book removed from library.");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.detail || data.error || "Delete failed.");
      }
    } catch {
      toast.error("Server connect nahi ho paya.");
    } finally {
      setIsDeletingBook(false);
    }
  };

  const isPremiumMember = subscription.plan.toLowerCase().includes("premium");

  const renderMainContent = () => {
    if (activeTab === "notes") {
      const currentCategory = selectedCategory
        ? NOTE_CATEGORIES[selectedCategory]
        : null;

      if (currentCategory) {
        const CategoryIcon = currentCategory.Icon;
        return (
          <section className="animate-fade-in w-full transition-all duration-300">
            <div className="flex items-center gap-3 mb-5 sm:mb-6">
              <button
                type="button"
                aria-label="Back to all courses"
                onClick={() => setSelectedCategory(null)}
                className="w-9 h-9 sm:w-10 sm:h-10 bg-white rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition cursor-pointer shrink-0"
              >
                <ArrowLeft size={16} weight="bold" />
              </button>
              <div className="min-w-0">
                <h3 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-slate-950 leading-tight truncate">
                  {currentCategory.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select your branch to view handwritten notes
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {currentCategory.fields.map((field) => (
                <button
                  key={field.slug}
                  type="button"
                  onClick={() => router.push(`/notes/${field.slug}`)}
                  className="bg-white p-3.5 sm:p-5 rounded-2xl text-left border border-slate-200/80 hover:border-blue-400 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer group flex flex-col justify-between min-h-[108px] sm:min-h-[124px]"
                >
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center mb-3 sm:mb-3.5 group-hover:scale-105 transition-transform ${currentCategory.iconBg} ${currentCategory.iconColor}`}
                  >
                    <CategoryIcon size={19} weight="duotone" />
                  </div>
                  <div className="flex items-end justify-between gap-1.5">
                    <h4 className="text-[13px] sm:text-sm font-bold text-slate-900 group-hover:text-blue-700 leading-snug">
                      {field.name}
                    </h4>
                    <ArrowRight
                      size={13}
                      weight="bold"
                      className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition shrink-0 mb-0.5"
                    />
                  </div>
                </button>
              ))}
            </div>
          </section>
        );
      }

      return (
        <section className="animate-fade-in w-full transition-all duration-300">
          <div className="mb-5 sm:mb-6">
            <h3 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-slate-950">
              Handwritten Notes
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Choose your course or stream to browse unit-wise notes and exam
              guides
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Direct CSE Shortcut Card */}
            <button
              type="button"
              onClick={() => router.push("/notes/cse")}
              className="bg-white p-3.5 sm:p-5 rounded-2xl text-left border border-slate-200/80 hover:border-blue-400 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer group flex flex-col justify-between min-h-[118px] sm:min-h-[136px]"
            >
              <div className="flex items-center justify-between w-full mb-3 sm:mb-4 gap-1.5">
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <Desktop size={20} weight="duotone" />
                </div>
                <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md">
                  Popular
                </span>
              </div>
              <div>
                <h4 className="text-[13px] sm:text-sm font-bold text-slate-950 group-hover:text-blue-700 leading-snug">
                  Computer Science
                </h4>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 line-clamp-1">
                  Direct CSE semester notes
                </p>
              </div>
            </button>

            {/* All Stream Categories (Engineering, Polytechnic, Pharmacy, MBA, M.Tech, Nursing) */}
            {Object.entries(NOTE_CATEGORIES).map(([key, cat]) => {
              const IconComp = cat.Icon;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className="bg-white p-3.5 sm:p-5 rounded-2xl text-left border border-slate-200/80 hover:border-blue-400 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer group flex flex-col justify-between min-h-[118px] sm:min-h-[136px]"
                >
                  <div className="flex items-center justify-between w-full mb-3 sm:mb-4 gap-1.5">
                    <div
                      className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center group-hover:scale-105 transition-transform shrink-0 ${cat.iconBg} ${cat.iconColor}`}
                    >
                      <IconComp size={20} weight="duotone" />
                    </div>
                    <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 tabular-nums shrink-0">
                      {cat.fields.length} branches
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-1.5">
                    <div className="min-w-0">
                      <h4 className="text-[13px] sm:text-sm font-bold text-slate-950 group-hover:text-blue-700 leading-snug">
                        {cat.label}
                      </h4>
                      <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {cat.title}
                      </p>
                    </div>
                    <ArrowRight
                      size={13}
                      weight="bold"
                      className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition shrink-0 mb-0.5"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      );
    }

    if (activeTab === "books") {
      return (
        <section className="animate-fade-in w-full transition-all duration-300">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5 sm:mb-6">
            <div>
              <h3 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-slate-950">
                Top Books Library
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                Tap any book for details, student reviews and free PDF download
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowBookUploadModal(true)}
                className="bg-blue-600 text-white px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold hover:bg-blue-700 transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} weight="bold" />
                Upload Book
              </button>
            )}
          </div>

          {allBooks.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
              {allBooks.map((book, idx) => (
                <div
                  key={book.id || idx}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (!isLoggedIn && !isStudentLoggedIn()) {
                      localStorage.setItem(
                        "bodhsetu_redirect_after_login",
                        `/books/${book.id}`
                      );
                      setShowLoginModal(true);
                      return;
                    }
                    router.push(`/books/${book.id}`);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (!isLoggedIn && !isStudentLoggedIn()) {
                        localStorage.setItem(
                          "bodhsetu_redirect_after_login",
                          `/books/${book.id}`
                        );
                        setShowLoginModal(true);
                        return;
                      }
                      router.push(`/books/${book.id}`);
                    }
                  }}
                  className="group relative aspect-[2/3] w-full rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-slate-200/80 hover:border-blue-300 overflow-hidden bg-slate-100 cursor-pointer"
                >
                  {book.thumbnail_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={book.thumbnail_path}
                      alt={book.title}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display =
                          "none";
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Books size={44} weight="duotone" />
                    </div>
                  )}

                  {/* Admin Quick Edit / Delete Icons */}
                  {isAdmin && (
                    <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-20 flex items-center gap-1">
                      <button
                        type="button"
                        title="Edit Book"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditBookModal(book);
                        }}
                        className="w-7 h-7 rounded-lg bg-white/95 hover:bg-slate-900 text-slate-700 hover:text-white border border-slate-200/80 flex items-center justify-center shadow-sm transition cursor-pointer"
                      >
                        <PencilSimple size={13} weight="bold" />
                      </button>
                      <button
                        type="button"
                        title="Delete Book"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteBookTarget(book);
                        }}
                        className="w-7 h-7 rounded-lg bg-white/95 hover:bg-red-600 text-red-600 hover:text-white border border-slate-200/80 flex items-center justify-center shadow-sm transition cursor-pointer"
                      >
                        <Trash size={13} weight="bold" />
                      </button>
                    </div>
                  )}

                  {/* FREE Badge */}
                  <span className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 bg-emerald-600 text-white text-[10px] font-bold tracking-wide px-2 py-0.5 rounded-md shadow-xs">
                    FREE
                  </span>

                  {/* Wishlist & Save Floating Icons */}
                  <SaveWishlistButtons
                    itemKind="book"
                    itemId={book.id}
                    title={book.title}
                    category={book.category}
                    thumbnailUrl={book.thumbnail_path || ""}
                    targetUrl={`/books/${book.id}`}
                    onRequireLogin={() => setShowLoginModal(true)}
                  />

                  {/* Bottom Title Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent flex flex-col justify-end p-2.5 sm:p-3.5 pointer-events-none">
                    {book.category && (
                      <span className="bg-white/20 backdrop-blur-md text-white text-[9px] font-semibold px-2 py-0.5 rounded-md w-max mb-1.5 border border-white/25">
                        {book.category}
                      </span>
                    )}
                    <h4 className="font-bold text-xs sm:text-sm md:text-base leading-tight text-white drop-shadow-sm line-clamp-2">
                      {book.title}
                    </h4>
                    <span className="mt-1 sm:mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      View book &amp; reviews
                      <ArrowRight size={11} weight="bold" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 sm:p-12 text-center mt-4 sm:mt-6">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Books size={24} weight="duotone" />
              </div>
              <h4 className="font-bold text-slate-900 mb-1">Library is empty</h4>
              <p className="text-xs sm:text-sm text-slate-500">
                Digital books will appear here once added.
              </p>
            </div>
          )}
        </section>
      );
    }

    return (
      <div className="flex flex-col gap-6 md:gap-10 animate-fade-in w-full transition-all duration-300">
        {/* Hero Banner */}
        <section
          className="rounded-2xl md:rounded-3xl p-5 sm:p-8 md:p-10 relative overflow-hidden border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.05)] flex items-center bg-cover bg-center md:bg-right bg-no-repeat h-auto md:min-h-[300px]"
          style={{ backgroundImage: "url('/banner.jpeg')" }}
        >
          <div className="absolute inset-0 bg-gradient-to-b md:bg-gradient-to-r from-white/96 via-white/92 to-white/75 md:via-white/86 md:to-transparent" />
          <div className="z-10 max-w-xl relative w-full">
            {/* Subtle Seasonal Offer Pill (Auto-hides for Premium users & after 22 Jan) */}
            {pricing.isOfferActive && !isPremiumMember && (
              <button
                type="button"
                onClick={() =>
                  handleCheckout(
                    "BodhSetu Yearly Premium Plan",
                    pricing.activePrice,
                    "premium"
                  )
                }
                className="mb-3 inline-flex max-w-full items-center gap-1.5 sm:gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1 text-[11px] sm:text-xs font-semibold text-slate-800 shadow-xs transition hover:border-amber-300 hover:bg-amber-50/50 cursor-pointer tabular-nums"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                <span className="truncate">
                  {pricing.offerLabel} · {pricing.discountPercent}% Off Yearly
                  Pass
                </span>
                <span className="hidden sm:inline text-slate-400 line-through">
                  ₹{pricing.basePrice}
                </span>
                <span className="font-bold text-slate-950 shrink-0">
                  ₹{pricing.activePrice}
                </span>
                <ArrowRight
                  size={12}
                  weight="bold"
                  className="text-slate-500 shrink-0"
                />
              </button>
            )}

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-950 mb-2 md:mb-3 tracking-tight leading-tight">
              {isLoggedIn
                ? `Welcome back, ${userName.split(" ")[0]}`
                : "Welcome to BodhSetu"}
            </h1>
            <p className="text-slate-600 font-medium mb-5 sm:mb-6 md:mb-7 text-xs sm:text-sm md:text-base max-w-lg leading-relaxed">
              Handwritten semester notes, previous year papers, and curated
              books built for college exams and steady growth.
            </p>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3 w-full">
              <button
                type="button"
                onClick={() => navigateTab("notes")}
                className="bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white px-3.5 py-2.5 sm:px-5 sm:py-3 rounded-xl flex items-center justify-center sm:justify-start gap-2 shadow-sm transition cursor-pointer"
              >
                <FileText size={17} weight="duotone" className="text-blue-300 shrink-0" />
                <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
                  Browse Notes
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateTab("books")}
                className="bg-white/95 hover:bg-white active:scale-[0.99] text-slate-800 px-3.5 py-2.5 sm:px-5 sm:py-3 rounded-xl flex items-center justify-center sm:justify-start gap-2 border border-slate-200/90 shadow-xs hover:border-slate-300 transition cursor-pointer"
              >
                <Books size={17} weight="duotone" className="text-blue-600 shrink-0" />
                <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
                  Books Library
                </span>
              </button>
            </div>
          </div>
        </section>

        <TrendingBooksSection
          books={allBooks}
          onShowAllBooks={() => navigateTab("books")}
          onRequireLogin={() => setShowLoginModal(true)}
        />

        <PricingAndFooter
          onGetPremium={() =>
            handleCheckout(
              "BodhSetu Yearly Premium Plan",
              getYearlyPricing().activePrice,
              "premium"
            )
          }
          onExploreNotes={() => {
            setActiveTab("notes");
            setSelectedCategory("Engineering");
            mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>
    );
  };

  return (
    <div className="flex h-[100dvh] bg-[#F8FAFC] text-slate-900 overflow-hidden relative">
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/40 z-30 xl:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed xl:relative z-40 bg-white border-r border-slate-200/80 flex flex-col h-full flex-shrink-0 transition-transform duration-300 ${
          isSidebarOpen
            ? "w-[82vw] max-w-[288px] xl:w-72 translate-x-0"
            : "w-72 -translate-x-full xl:w-20 xl:translate-x-0"
        }`}
      >
        <button
          type="button"
          aria-label={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="hidden xl:flex absolute -right-3 top-7 w-6 h-6 bg-white border border-slate-200 rounded-full items-center justify-center shadow-xs text-slate-500 hover:text-slate-900 hover:border-slate-300 transition cursor-pointer z-30"
        >
          {isSidebarOpen ? (
            <CaretLeft size={12} weight="bold" />
          ) : (
            <CaretRight size={12} weight="bold" />
          )}
        </button>

        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setIsSidebarOpen(false)}
          className="xl:hidden absolute right-4 top-5 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer"
        >
          <X size={18} weight="bold" />
        </button>

        {/* Brand Block */}
        <div
          className={`h-16 md:h-20 flex items-center border-b border-slate-100 ${
            isSidebarOpen ? "px-5 md:px-6 gap-3" : "justify-center"
          }`}
        >
          <div
            className="w-9 h-9 md:w-10 md:h-10 rounded-xl overflow-hidden cursor-pointer shrink-0"
            onClick={() => {
              navigateTab("dashboard");
              closeSidebarOnMobile();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.png"
              alt="BodhSetu"
              className="w-full h-full object-cover"
            />
          </div>
          {isSidebarOpen && (
            <div
              className="overflow-hidden whitespace-nowrap cursor-pointer"
              onClick={() => {
                navigateTab("dashboard");
                closeSidebarOnMobile();
              }}
            >
              <h2 className="text-lg md:text-xl font-extrabold text-slate-950 tracking-tight leading-none">
                BodhSetu
              </h2>
              <span className="text-[10px] text-slate-500 font-semibold tracking-wider">
                ज्ञान · अध्ययन · पुस्तकालय
              </span>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav
          className={`flex-1 py-4 md:py-5 overflow-y-auto space-y-1 scrollbar-hide ${
            isSidebarOpen ? "px-3.5" : "px-2"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              navigateTab("dashboard");
              closeSidebarOnMobile();
            }}
            className={`w-full flex items-center ${
              isSidebarOpen ? "gap-3 px-4" : "justify-center"
            } py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeTab === "dashboard"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            <House
              size={19}
              weight={activeTab === "dashboard" ? "fill" : "duotone"}
              className={
                activeTab === "dashboard" ? "text-blue-300" : "text-slate-500"
              }
            />
            {isSidebarOpen && <span>Dashboard</span>}
          </button>

          {/* Notes Accordion */}
          <div className="pt-1">
            <div
              onClick={() => {
                setActiveTab("notes");
                setSelectedCategory(null);
                setSelectedField(null);
                if (isSidebarOpen) setIsNotesExpanded(true);
              }}
              className={`flex items-center ${
                isSidebarOpen ? "justify-between px-4" : "justify-center"
              } py-3 text-sm font-semibold rounded-xl cursor-pointer transition ${
                activeTab === "notes"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <div
                className={`flex items-center ${isSidebarOpen ? "gap-3" : ""}`}
              >
                <FileText
                  size={19}
                  weight={activeTab === "notes" ? "fill" : "duotone"}
                  className={
                    activeTab === "notes" ? "text-blue-300" : "text-slate-500"
                  }
                />
                {isSidebarOpen && <span>Handwritten Notes</span>}
              </div>
              {isSidebarOpen && (
                <button
                  type="button"
                  aria-label="Toggle notes menu"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsNotesExpanded(!isNotesExpanded);
                  }}
                  className="p-1 rounded hover:bg-white/10 transition cursor-pointer"
                >
                  <CaretDown
                    size={13}
                    weight="bold"
                    className={`transition-transform duration-200 ${
                      isNotesExpanded ? "rotate-180" : ""
                    }`}
                  />
                </button>
              )}
            </div>

            {isSidebarOpen && isNotesExpanded && (
              <div className="ml-6 pl-4 border-l border-slate-200 my-1.5 space-y-1 text-xs font-medium text-slate-600">
                <button
                  type="button"
                  className="w-full text-left py-1.5 px-2 rounded-lg hover:bg-slate-100 hover:text-slate-950 transition cursor-pointer"
                  onClick={() => {
                    setActiveTab("notes");
                    setSelectedCategory("Engineering");
                    setSelectedField(null);
                    closeSidebarOnMobile();
                  }}
                >
                  B.Tech / Engineering
                </button>
                <button
                  type="button"
                  className="w-full text-left py-1.5 px-2 rounded-lg hover:bg-slate-100 hover:text-slate-950 transition cursor-pointer"
                  onClick={() => {
                    closeSidebarOnMobile();
                    router.push("/notes/cse");
                  }}
                >
                  Computer Science (CSE)
                </button>
                <button
                  type="button"
                  className="w-full text-left py-1.5 px-2 rounded-lg hover:bg-slate-100 hover:text-slate-950 transition cursor-pointer"
                  onClick={() => {
                    setActiveTab("notes");
                    setSelectedCategory("Polytechnic");
                    setSelectedField(null);
                    closeSidebarOnMobile();
                  }}
                >
                  Polytechnic &amp; Diploma
                </button>
                <button
                  type="button"
                  className="w-full text-left py-1.5 px-2 rounded-lg hover:bg-slate-100 hover:text-slate-950 transition cursor-pointer"
                  onClick={() => {
                    setActiveTab("notes");
                    setSelectedCategory("Nursing");
                    setSelectedField(null);
                    closeSidebarOnMobile();
                  }}
                >
                  Nursing Programs
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              navigateTab("books");
              closeSidebarOnMobile();
            }}
            className={`w-full flex items-center ${
              isSidebarOpen ? "gap-3 px-4" : "justify-center"
            } py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeTab === "books"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            <Books
              size={19}
              weight={activeTab === "books" ? "fill" : "duotone"}
              className={
                activeTab === "books" ? "text-blue-300" : "text-slate-500"
              }
            />
            {isSidebarOpen && <span>Top Books Library</span>}
          </button>

          <Link
            href="/pyq"
            onClick={closeSidebarOnMobile}
            className={`w-full flex items-center ${
              isSidebarOpen ? "gap-3 px-4" : "justify-center"
            } py-3 rounded-xl text-sm font-semibold transition text-slate-600 hover:bg-slate-100 hover:text-slate-950`}
          >
            <ClipboardText
              size={19}
              weight="duotone"
              className="text-slate-500"
            />
            {isSidebarOpen && (
              <span className="flex items-center justify-between flex-1">
                <span>PYQ Papers</span>
                <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-md">
                  MP
                </span>
              </span>
            )}
          </Link>

          <a
            href="/topics"
            className={`w-full flex items-center ${
              isSidebarOpen ? "gap-3 px-4" : "justify-center"
            } py-3 rounded-xl text-sm font-semibold transition text-slate-600 hover:bg-slate-100 hover:text-slate-950`}
          >
            <BookBookmark
              size={19}
              weight="duotone"
              className="text-slate-500"
            />
            {isSidebarOpen && (
              <span className="flex items-center justify-between flex-1">
                <span>Topics &amp; Guides</span>
                <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-md">
                  New
                </span>
              </span>
            )}
          </a>
        </nav>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#F8FAFC] transition-all duration-300">
        {/* Top Bar */}
        <header className="relative z-30 h-16 md:h-20 bg-white/90 backdrop-blur-md flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 md:px-8 flex-shrink-0 border-b border-slate-200/80">
          {/* Left: Mobile Menu + Top Tabs */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => {
                setIsSidebarOpen(true);
                if (window.innerWidth < 1280) setIsRightSidebarOpen(false);
              }}
              className="xl:hidden w-9 h-9 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200/80 mr-1.5 sm:mr-2.5 flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <List size={20} weight="bold" />
            </button>

            <div className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/70">
              <button
                type="button"
                onClick={() => navigateTab("dashboard")}
                className={`px-3.5 py-2 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === "dashboard"
                    ? "bg-white shadow-xs text-slate-950"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <House
                  size={15}
                  weight="duotone"
                  className={
                    activeTab === "dashboard" ? "text-blue-600" : "text-slate-400"
                  }
                />
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => navigateTab("notes")}
                className={`px-3.5 py-2 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === "notes"
                    ? "bg-white shadow-xs text-slate-950"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <FileText
                  size={15}
                  weight="duotone"
                  className={
                    activeTab === "notes" ? "text-blue-600" : "text-slate-400"
                  }
                />
                Notes
              </button>
              <button
                type="button"
                onClick={() => navigateTab("books")}
                className={`px-3.5 py-2 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === "books"
                    ? "bg-white shadow-xs text-slate-950"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Books
                  size={15}
                  weight="duotone"
                  className={
                    activeTab === "books" ? "text-blue-600" : "text-slate-400"
                  }
                />
                Books
              </button>
            </div>
          </div>

          {/* Center: Search Bar */}
          <div className="flex-1 flex justify-center px-0.5 sm:px-2 md:px-6 min-w-0">
            <GlobalSearchBar onRequireLogin={() => setShowLoginModal(true)} />
          </div>

          {/* Right: Profile / Login */}
          <div className="flex items-center shrink-0">
            {isLoggedIn ? (
              <button
                type="button"
                onClick={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
                className="flex items-center gap-2 cursor-pointer hover:bg-slate-100/80 transition bg-white p-1 md:pr-3 rounded-full border border-slate-200/80"
              >
                <div className="w-8 h-8 md:w-9 md:h-9 bg-slate-900 text-white rounded-full flex items-center justify-center font-bold text-sm overflow-hidden">
                  {profileImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profileImage}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    userName.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="hidden md:flex flex-col text-left leading-tight">
                  <span className="text-xs font-bold text-slate-900">
                    {userName.split(" ")[0]}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-slate-500 text-[10px] font-medium">
                    Account
                    <CaretDown size={10} weight="bold" />
                  </span>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="px-3.5 py-2 sm:px-5 sm:py-2.5 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition text-xs sm:text-sm whitespace-nowrap cursor-pointer"
              >
                Sign in
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <main
          ref={mainRef}
          className={`flex-1 overflow-y-auto px-3.5 pt-4 pb-24 sm:p-5 sm:pb-24 md:p-8 lg:pb-8 scrollbar-hide transition-all duration-300 ${
            isRightSidebarOpen ? "xl:pr-[340px]" : ""
          }`}
        >
          <div className="max-w-[1600px] mx-auto flex flex-col gap-6 md:gap-10">
            <div className="w-full min-w-0">{renderMainContent()}</div>
          </div>
        </main>

        {/* Mobile / Tablet Bottom App Navigation Bar */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200/85 px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(15,23,42,0.04)]"
        >
          <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
            <button
              type="button"
              onClick={() => navigateTab("dashboard")}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold transition cursor-pointer ${
                activeTab === "dashboard"
                  ? "text-slate-950 bg-slate-100/90"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <House
                size={19}
                weight={activeTab === "dashboard" ? "fill" : "duotone"}
                className={
                  activeTab === "dashboard" ? "text-blue-600" : "text-slate-400"
                }
              />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTab("notes")}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold transition cursor-pointer ${
                activeTab === "notes"
                  ? "text-slate-950 bg-slate-100/90"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <FileText
                size={19}
                weight={activeTab === "notes" ? "fill" : "duotone"}
                className={
                  activeTab === "notes" ? "text-blue-600" : "text-slate-400"
                }
              />
              <span>Notes</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTab("books")}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold transition cursor-pointer ${
                activeTab === "books"
                  ? "text-slate-950 bg-slate-100/90"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Books
                size={19}
                weight={activeTab === "books" ? "fill" : "duotone"}
                className={
                  activeTab === "books" ? "text-blue-600" : "text-slate-400"
                }
              />
              <span>Books</span>
            </button>

            <Link
              href="/pyq"
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold text-slate-500 hover:text-slate-900 transition"
            >
              <ClipboardText
                size={19}
                weight="duotone"
                className="text-emerald-600"
              />
              <span>PYQ</span>
            </Link>

            <a
              href="/topics"
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold text-slate-500 hover:text-slate-900 transition"
            >
              <BookBookmark
                size={19}
                weight="duotone"
                className="text-amber-600"
              />
              <span>Topics</span>
            </a>
          </div>
        </nav>

        {/* Right Account Sidebar */}
        {isLoggedIn && (
          <>
            {isRightSidebarOpen && (
              <div
                className="fixed inset-0 bg-slate-950/40 z-40 xl:hidden backdrop-blur-xs transition-opacity"
                onClick={() => setIsRightSidebarOpen(false)}
              />
            )}

            <aside
              className={`fixed top-0 right-0 h-full z-50 w-[88vw] max-w-[360px] xl:w-[320px] flex-shrink-0 bg-[#F8FAFC] border-l border-slate-200/80 shadow-2xl xl:shadow-none p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] overflow-y-auto scrollbar-hide transition-transform duration-300 flex flex-col gap-4 ${
                isRightSidebarOpen ? "translate-x-0" : "translate-x-full"
              }`}
            >
              <div className="flex justify-between items-center border-b border-slate-200/80 pb-3.5">
                <h2 className="text-base font-bold text-slate-950">
                  My Account
                </h2>
                <button
                  type="button"
                  aria-label="Close account panel"
                  onClick={() => setIsRightSidebarOpen(false)}
                  className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>

              {/* Profile Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 relative">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                />
                <div className="flex items-center gap-3.5 mb-4">
                  <button
                    type="button"
                    title="Change profile photo"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-14 h-14 bg-slate-900 text-white rounded-full flex items-center justify-center text-xl font-bold cursor-pointer relative group flex-shrink-0 overflow-hidden"
                  >
                    {profileImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profileImage}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      userName.charAt(0).toUpperCase()
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center gap-1">
                      {isEditingName ? (
                        <div className="flex items-center gap-1.5 mb-1 w-full">
                          <input
                            type="text"
                            value={tempName}
                            onChange={(e) => setTempName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveName();
                              if (e.key === "Escape") {
                                setTempName(userName);
                                setIsEditingName(false);
                              }
                            }}
                            className="border border-slate-300 rounded-lg px-2 py-1 text-xs outline-none focus:border-blue-600 w-full font-semibold"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={saveName}
                            className="bg-slate-900 text-white text-[11px] px-2.5 py-1 rounded-lg font-semibold cursor-pointer shrink-0"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <>
                          <h3 className="text-sm font-bold text-slate-950 truncate">
                            {userName}
                          </h3>
                          <button
                            type="button"
                            aria-label="Edit name"
                            onClick={() => {
                              setTempName(userName);
                              setIsEditingName(true);
                            }}
                            className="text-slate-400 hover:text-slate-900 p-1 rounded cursor-pointer shrink-0"
                          >
                            <PencilSimple size={14} weight="bold" />
                          </button>
                        </>
                      )}
                    </div>

                    {!isEditingName && (
                      <>
                        <p className="text-[11px] font-medium text-slate-500 mb-1.5 truncate">
                          {userEmail}
                        </p>
                        <span className="inline-block bg-blue-50 text-blue-700 border border-blue-100 text-[10px] font-semibold px-2.5 py-0.5 rounded-md">
                          {subscription.plan}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* User Stats */}
                <div className="grid grid-cols-3 gap-2 w-full">
                  <div className="border border-slate-100 bg-slate-50/70 rounded-xl py-2.5 px-1 flex flex-col items-center justify-center">
                    <DownloadSimple
                      size={16}
                      weight="duotone"
                      className="text-blue-600 mb-1"
                    />
                    <h4 className="font-bold text-slate-950 text-sm leading-none tabular-nums">
                      {userStats.downloads}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-medium mt-1">
                      Downloads
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setReviewModalMode("normal");
                      setShowReviewModal(true);
                    }}
                    title="Rate & Review BodhSetu"
                    className="border border-slate-100 bg-slate-50/70 hover:border-amber-200 hover:bg-amber-50/50 rounded-xl py-2.5 px-1 flex flex-col items-center justify-center transition cursor-pointer"
                  >
                    <Star
                      size={16}
                      weight="duotone"
                      className="text-amber-500 mb-1"
                    />
                    <h4 className="font-bold text-slate-950 text-sm leading-none tabular-nums">
                      {userStats.reviews}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-medium mt-1">
                      Reviews
                    </p>
                  </button>

                  <div className="border border-slate-100 bg-slate-50/70 rounded-xl py-2.5 px-1 flex flex-col items-center justify-center">
                    <Gift
                      size={16}
                      weight="duotone"
                      className="text-emerald-600 mb-1"
                    />
                    <h4 className="font-bold text-slate-950 text-sm leading-none tabular-nums">
                      {userStats.points}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-medium mt-1">
                      Points
                    </p>
                  </div>
                </div>
              </div>

              {/* Account Actions */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 flex-1 justify-between">
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRightSidebarOpen(false);
                      router.push("/profile");
                    }}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-3 px-4 flex items-center justify-between transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      <UserCircle
                        size={18}
                        weight="duotone"
                        className="text-blue-300"
                      />
                      Open Full Profile
                    </span>
                    <ArrowRight size={14} weight="bold" />
                  </button>

                  <p className="text-[11px] text-slate-500 px-0.5 leading-relaxed">
                    Profile details, Wishlist, Saved Books, Study History aur
                    Membership status ek jagah dekhein.
                  </p>
                  <a
                  href="/topics/creator-studio"
                  className="mt-2.5 w-full flex items-center justify-between bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-900 rounded-xl py-2.5 px-3.5 transition active:scale-[0.99]"
                >
                  <span className="flex items-center gap-2.5 text-left min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-800 flex items-center justify-center shrink-0">
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-slate-950 leading-tight">
                        Creator Studio
                      </span>
                      <span className="block text-[10px] font-medium text-slate-500 truncate mt-0.5">
                        Write guides · 70% AdSense UPI
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={14} weight="bold" className="text-slate-400 shrink-0" />
                </a>
                </div>

                <div className="flex flex-col gap-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setReviewModalMode("normal");
                      setShowReviewModal(true);
                    }}
                    className="bg-amber-50 text-amber-800 border border-amber-200/70 rounded-xl p-2.5 flex items-center justify-center gap-2 text-xs font-semibold hover:bg-amber-100/80 transition w-full cursor-pointer"
                  >
                    <Star size={15} weight="duotone" className="text-amber-600" />
                    {hasReviewed ? "Update My Rating" : "Rate BodhSetu (+20 Pts)"}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogoutClick}
                    className="bg-red-50 text-red-600 border border-red-100 rounded-xl p-2.5 flex items-center justify-center gap-2 text-xs font-semibold hover:bg-red-100/80 transition w-full cursor-pointer"
                  >
                    <SignOut size={15} weight="bold" />
                    Sign Out
                  </button>
                </div>
              </div>
            </aside>
          </>
        )}
      </div>

      {/* ======= POPUP-BLOCKED FALLBACK BANNER ======= */}
      {resumeBanner && (
        <div className="fixed bottom-20 lg:bottom-4 left-3.5 right-3.5 sm:left-auto sm:right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-3 text-xs font-semibold sm:max-w-sm">
          <CheckCircle
            size={18}
            weight="duotone"
            className="text-emerald-400 shrink-0"
          />
          <span className="truncate flex-1">Ready: {resumeBanner.title}</span>
          <a
            href={resumeBanner.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setResumeBanner(null)}
            className="bg-white text-slate-900 px-2.5 py-1.5 rounded-lg font-bold shrink-0 inline-flex items-center gap-1"
          >
            Open
            <ArrowUpRight size={12} weight="bold" />
          </a>
          <button
            type="button"
            aria-label="Dismiss banner"
            onClick={() => setResumeBanner(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X size={14} weight="bold" />
          </button>
        </div>
      )}

      {/* ======= AUTO EXIT / LOGOUT / MANUAL STAR REVIEW MODAL ======= */}
      <ReviewModal
        isOpen={showReviewModal}
        userEmail={userEmail}
        mode={reviewModalMode}
        onClose={() => setShowReviewModal(false)}
        onSubmitted={() => {
          setHasReviewed(true);
          setEngagementRefreshKey((k) => k + 1);
          if (userEmail) fetchUserProfile(userEmail);
        }}
        onSkipAndLogout={handleLogout}
      />

      {/* ======= LOGIN MODAL POPUP ======= */}
      {showLoginModal && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-3.5 sm:p-4"
          onClick={() => setShowLoginModal(false)}
        >
          <div
            className="bg-white p-5 sm:p-6 md:p-7 rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close login modal"
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
            >
              <X size={17} weight="bold" />
            </button>

            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 border border-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <LockSimple size={24} weight="duotone" />
              </div>
              <h2 className="text-lg md:text-xl font-bold text-slate-950">
                Sign in to BodhSetu
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Access free notes, PYQs, and your saved library
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  window.location.href = `${API_BASE}/api/auth/google/login?origin=${encodeURIComponent(
                    window.location.origin
                  )}`;
                }}
                className="w-full flex items-center justify-center gap-3 border border-slate-200 p-3 rounded-xl hover:bg-slate-50 font-semibold text-sm text-slate-800 transition cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://www.svgrepo.com/show/475656/google-color.svg"
                  className="w-5 h-5"
                  alt="Google"
                />
                Continue with Google
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.href = `${API_BASE}/api/auth/facebook/login?origin=${encodeURIComponent(
                    window.location.origin
                  )}`;
                }}
                className="w-full flex items-center justify-center gap-3 bg-[#1877F2] text-white p-3 rounded-xl hover:bg-[#166fe5] font-semibold text-sm transition cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://www.svgrepo.com/show/475647/facebook-color.svg"
                  className="w-5 h-5 filter brightness-0 invert"
                  alt="Facebook"
                />
                Continue with Facebook
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======= ADMIN BOOK UPLOAD MODAL ======= */}
      {isAdmin && showBookUploadModal && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-3.5 sm:p-4"
          onClick={() => !isUploading && setShowBookUploadModal(false)}
        >
          <div
            className="bg-white p-5 sm:p-6 md:p-7 rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full relative max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={isUploading}
              aria-label="Close modal"
              onClick={() => setShowBookUploadModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
            >
              <X size={17} weight="bold" />
            </button>
            <h2 className="text-lg font-bold text-slate-950 mb-4">
              Upload New Book
            </h2>

            <form onSubmit={handleAdminBookUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Book Title
                </label>
                <input
                  name="title"
                  required
                  type="text"
                  placeholder="e.g. Psychology of Money"
                  className="w-full border border-slate-200 rounded-xl p-2.5 outline-none focus:border-blue-600 text-sm font-medium text-slate-900"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    name="category"
                    required
                    className="w-full border border-slate-200 rounded-xl p-2.5 outline-none focus:border-blue-600 text-sm font-semibold text-slate-800 bg-white"
                  >
                    {BOOK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price (₹)
                  </label>
                  <input
                    name="price"
                    required
                    type="number"
                    min="0"
                    defaultValue="0"
                    className="w-full border border-slate-200 rounded-xl p-2.5 outline-none focus:border-blue-600 text-sm font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cover Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={bookThumbnailUrl}
                  onChange={(e) => setBookThumbnailUrl(e.target.value)}
                  placeholder="https://... (ya neeche image upload karein)"
                  className="w-full border border-slate-200 rounded-xl p-2.5 outline-none focus:border-blue-600 text-xs font-medium text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-3.5 sm:p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setBookThumbnailFile(e.target.files?.[0] || null)
                    }
                    className="hidden"
                    id="thumbUpload"
                  />
                  <label
                    htmlFor="thumbUpload"
                    className="cursor-pointer flex flex-col items-center gap-1.5"
                  >
                    <ImageIcon
                      size={22}
                      weight="duotone"
                      className="text-blue-600"
                    />
                    <span className="text-[11px] font-semibold text-slate-700 line-clamp-1">
                      {bookThumbnailFile ? bookThumbnailFile.name : "Cover Image"}
                    </span>
                  </label>
                </div>
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-3.5 sm:p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) =>
                      setBookUploadFile(e.target.files?.[0] || null)
                    }
                    className="hidden"
                    id="bookPdfUpload"
                  />
                  <label
                    htmlFor="bookPdfUpload"
                    className="cursor-pointer flex flex-col items-center gap-1.5"
                  >
                    <UploadSimple
                      size={22}
                      weight="duotone"
                      className="text-blue-600"
                    />
                    <span className="text-[11px] font-semibold text-slate-700 line-clamp-1">
                      {bookUploadFile ? bookUploadFile.name : "Book PDF"}
                    </span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={isUploading}
                className="w-full bg-blue-600 text-white font-semibold p-3 rounded-xl hover:bg-blue-700 disabled:opacity-60 transition text-sm cursor-pointer"
              >
                {isUploading ? "Uploading..." : "Upload Book"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ======= ADMIN BOOK EDIT MODAL ======= */}
      {isAdmin && editingBook && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-3.5 sm:p-4"
          onClick={() => !isUpdatingBook && setEditingBook(null)}
        >
          <div
            className="bg-white p-5 sm:p-6 md:p-7 rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full relative max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={isUpdatingBook}
              aria-label="Close modal"
              onClick={() => setEditingBook(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
            >
              <X size={17} weight="bold" />
            </button>
            <h2 className="text-lg font-bold text-slate-950 mb-0.5 flex items-center gap-2">
              <BookOpen size={20} weight="duotone" className="text-blue-600" />
              Edit Book
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Thumbnail, title, category ya PDF update karein.
            </p>

            <form onSubmit={handleAdminBookUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Book Title
                </label>
                <input
                  required
                  type="text"
                  value={editBookTitle}
                  onChange={(e) => setEditBookTitle(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-2.5 outline-none focus:border-blue-600 text-sm font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={editBookCategory}
                  onChange={(e) => setEditBookCategory(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-2.5 outline-none focus:border-blue-600 text-sm font-semibold text-slate-800 bg-white"
                >
                  {BOOK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Direct Cover Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={editBookThumbUrl}
                  onChange={(e) => setEditBookThumbUrl(e.target.value)}
                  placeholder="https://... (ya neeche nayi photo chunein)"
                  className="w-full border border-slate-200 rounded-xl p-2.5 outline-none focus:border-blue-600 text-xs font-medium text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-3.5 sm:p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setEditBookThumbFile(e.target.files?.[0] || null)
                    }
                    className="hidden"
                    id="editThumbUpload"
                  />
                  <label
                    htmlFor="editThumbUpload"
                    className="cursor-pointer flex flex-col items-center gap-1.5"
                  >
                    <ImageIcon
                      size={22}
                      weight="duotone"
                      className="text-blue-600"
                    />
                    <span className="text-[11px] font-semibold text-slate-700 line-clamp-1">
                      {editBookThumbFile
                        ? editBookThumbFile.name
                        : "New Cover Photo"}
                    </span>
                  </label>
                </div>
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-3.5 sm:p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition">
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) =>
                      setEditBookPdfFile(e.target.files?.[0] || null)
                    }
                    className="hidden"
                    id="editPdfUpload"
                  />
                  <label
                    htmlFor="editPdfUpload"
                    className="cursor-pointer flex flex-col items-center gap-1.5"
                  >
                    <UploadSimple
                      size={22}
                      weight="duotone"
                      className="text-blue-600"
                    />
                    <span className="text-[11px] font-semibold text-slate-700 line-clamp-1">
                      {editBookPdfFile
                        ? editBookPdfFile.name
                        : "Replace PDF (Opt.)"}
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isUpdatingBook}
                  onClick={() => setEditingBook(null)}
                  className="flex-1 bg-slate-100 text-slate-700 font-semibold p-2.5 rounded-xl hover:bg-slate-200/80 transition text-sm cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingBook}
                  className="flex-1 bg-slate-900 text-white font-semibold p-2.5 rounded-xl hover:bg-slate-800 disabled:opacity-60 transition text-sm cursor-pointer"
                >
                  {isUpdatingBook ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======= IN-APP DELETE BOOK CONFIRMATION MODAL ======= */}
      {isAdmin && deleteBookTarget && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-3.5 sm:p-4"
          onClick={() => !isDeletingBook && setDeleteBookTarget(null)}
        >
          <div
            className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 border border-red-100 flex items-center justify-center">
              <Trash size={20} weight="duotone" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Delete this book?
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                <span className="font-semibold text-slate-700">
                  {deleteBookTarget.title}
                </span>{" "}
                library se permanently remove ho jayegi.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeletingBook}
                onClick={() => setDeleteBookTarget(null)}
                className="bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingBook}
                onClick={confirmDeleteBook}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-60"
              >
                {isDeletingBook ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}