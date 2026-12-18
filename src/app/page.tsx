"use client";
import React, { useState, useRef, useEffect } from "react";
import PricingAndFooter from "../components/PricingAndFooter";
import { useRouter } from "next/navigation";
import Link from "next/link";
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

export default function DashboardPage() {
  const router = useRouter();
  const mainRef = useRef<HTMLElement>(null);
  const [isNotesExpanded, setIsNotesExpanded] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [resumeBanner, setResumeBanner] = useState<{
    title: string;
    url: string;
  } | null>(null);
  const hasResumedRef = useRef(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);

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
  const [engagementRefreshKey, setEngagementRefreshKey] = useState(0);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [subjectNotes, setSubjectNotes] = useState<any[]>([]);

  const [allBooks, setAllBooks] = useState<any[]>([]);
  const [showBookUploadModal, setShowBookUploadModal] = useState(false);
  const [bookUploadFile, setBookUploadFile] = useState<File | null>(null);
  const [bookThumbnailFile, setBookThumbnailFile] = useState<File | null>(null);
  const [bookThumbnailUrl, setBookThumbnailUrl] = useState("");

  // Admin Edit Book Modal states
  const [editingBook, setEditingBook] = useState<any | null>(null);
  const [editBookTitle, setEditBookTitle] = useState("");
  const [editBookCategory, setEditBookCategory] = useState("Psychology");
  const [editBookThumbUrl, setEditBookThumbUrl] = useState("");
  const [editBookThumbFile, setEditBookThumbFile] = useState<File | null>(null);
  const [editBookPdfFile, setEditBookPdfFile] = useState<File | null>(null);
  const [isUpdatingBook, setIsUpdatingBook] = useState(false);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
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

  const [purchasedNotes, setPurchasedNotes] = useState<any[]>([]);
  const [unlockedSingleNotes, setUnlockedSingleNotes] = useState<string[]>([]);

  const fetchUserProfile = async (email: string) => {
    try {
      const response = await fetch(
        `${API_BASE}/api/user/profile/?email=${encodeURIComponent(email)}`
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

  // Unified Secure Book Action (Login-First -> Auto Open / Download)
  const handleLibraryBookAction = (
    book: any,
    action: "open" | "download"
  ) => {
    const loggedIn = Boolean(userEmail || authToken || isStudentLoggedIn());
    if (!loggedIn) {
      savePendingAction({
        kind: "book",
        action,
        id: book.id,
        title: book.title,
        returnPath: "/",
      });
      setShowLoginModal(true);
      return;
    }

    recordBookHistory(book.id, book.title, book.file_size);
    const res = executePdfAction(
      {
        kind: "book",
        id: book.id,
        title: book.title,
        action,
      },
      { skipRecord: true }
    );

    if (res.blocked) {
      setResumeBanner({ title: book.title, url: res.url });
    }
  };

  const handleOpenRecentDownload = async (note: any) => {
    if (note?.status === "deleted") {
      alert("⚠️ Admin ne ye PDF delete kar diya hai.");
      return;
    }

    if (note?.status === "updated") {
      alert(
        "⚠️ Admin ne ye note update ya remove kar diya hai. Kripya Notes/Books section se latest PDF open karein."
      );
      return;
    }

    let targetUrl: string =
      note?.url || note?.file_url || note?.file_path || "";

    if (!targetUrl && note?.note_id) {
      targetUrl = `${API_BASE}/api/branch-notes/download/${note.note_id}`;
    }

    if (note?.title && allBooks.length > 0) {
      const cleanTitle = String(note.title)
        .replace(/\.pdf$/i, "")
        .trim()
        .toLowerCase();
      const matchedBook = allBooks.find(
        (b) => String(b.title || "").trim().toLowerCase() === cleanTitle
      );
      if (
        matchedBook?.id &&
        (!targetUrl || targetUrl.includes("/static/uploads/"))
      ) {
        targetUrl = `${API_BASE}/api/books/file/${matchedBook.id}`;
      }
    }

    if (!targetUrl) {
      alert("⚠️ Admin ne ye PDF delete ya update kar diya hai.");
      return;
    }

    if (targetUrl.includes("/api/branch-notes/download/")) {
      const token = authToken || localStorage.getItem("bodhsetu_auth_token");
      if (token && !targetUrl.includes("token=")) {
        const sep = targetUrl.includes("?") ? "&" : "?";
        targetUrl = `${targetUrl}${sep}token=${encodeURIComponent(token)}`;
      }
    }

    try {
      const check = await fetch(targetUrl, { method: "HEAD" });
      if (check.status === 404) {
        alert(
          "⚠️ Admin ne ye PDF delete ya update kar diya hai. Kripya Notes/Books section se latest PDF open karein."
        );
        return;
      }
    } catch {
      // Network/CORS check skip hone par normal open try karega
    }

    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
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
    const activeEmail =
      userEmail || localStorage.getItem("bodhsetu_user_email");

    // 1. Guest User -> Save checkout intent & prompt Login first
    if (!activeEmail) {
      savePendingAction({
        kind: "checkout",
        action: "pay",
        id: 0,
        title,
        amount,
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
      alert(
        "👑 Aapka BodhSetu Yearly Premium Plan pehle se ACTIVE hai! My Account mein apni live validity check karein."
      );
      return;
    }

    const res = await loadRazorpay();
    if (!res) {
      alert("Razorpay SDK failed to load.");
      return;
    }

    try {
      const orderResponse = await fetch(
        `${API_BASE}/api/payment/create-order/?email=${encodeURIComponent(
          activeEmail
        )}&amount=${amount}&item_type=${encodeURIComponent(
          type
        )}&item_title=${encodeURIComponent(title)}`,
        { method: "POST" }
      );
      const orderData = await orderResponse.json();
      if (orderData.error) {
        alert("Could not create order: " + orderData.error);
        return;
      }

      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: "INR",
        name: "BodhSetu Library",
        description: `Unlock ${title}`,
        order_id: orderData.order_id,
        handler: async function (response: any) {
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
          const verifyData = await verifyRes.json();
          if (verifyData.error) {
            alert(verifyData.error);
          } else {
            if (type === "premium") {
              setSubscription({
                plan: "Yearly Premium Plan",
                validity: "1 Year Access",
              });
              setIsRightSidebarOpen(true);
              alert(
                "🎉 Payment Successful! Welcome to BodhSetu Yearly Premium. My Account mein apna Live VIP Dashboard dekhein."
              );
            } else {
              setUnlockedSingleNotes((prev) => [...prev, title]);
              alert(`🎉 Payment Successful! ${title} is now unlocked.`);
            }
            await fetchUserProfile(activeEmail);
            setEngagementRefreshKey((k) => k + 1);
          }
        },
        prefill: { name: userName, email: activeEmail },
        theme: { color: "#7638ff" },
      };
      const paymentObject = new (window as any).Razorpay(options);
      paymentObject.open();
    } catch {
      alert("Something went wrong during payment processing.");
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
        const redirectAfterLogin = localStorage.getItem("bodhsetu_redirect_after_login");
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
      setTimeout(() => {
        handleCheckout(
          pending.title || "BodhSetu Yearly Premium Plan",
          pending.amount || 499,
          pending.checkoutType || "premium"
        );
      }, 450);
      return;
    }

    // C. Free Book -> record history + auto Open / Download
    if (pending.kind === "book") {
      recordBookHistory(pending.id, pending.title);
      const res = executePdfAction(pending, { skipRecord: true });
      if (res.blocked) {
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
        .catch((err) => console.error(err));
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
    setUserName(tempName);
    localStorage.setItem("bodhsetu_user_name", tempName);
    setIsEditingName(false);
    if (!userEmail) return;
    try {
      await fetch(
        `${API_BASE}/api/user/update-name/?email=${encodeURIComponent(
          userEmail
        )}&new_name=${encodeURIComponent(tempName)}`,
        { method: "POST" }
      );
    } catch {}
  };

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    if (userEmail) formData.append("email", userEmail);
    try {
      const response = await fetch(`${API_BASE}/api/upload-profile/`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.image_url) setProfileImage(data.image_url);
    } catch {
      alert("Upload failed");
    }
  };

  const handleAdminBookUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!bookUploadFile) return alert("Please select a Book PDF file");
    if (!bookThumbnailFile && !bookThumbnailUrl.trim()) {
      return alert("Please select a Cover Image or paste a Cover Image URL");
    }
    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) return alert("Session expired. Please Logout and Login again.");

    setIsUploading(true);
    const formData = new FormData();
    const target = e.target as typeof e.target & {
      title: { value: string };
      category: { value: string };
      price: { value: string };
    };
    formData.append("title", target.title.value);
    formData.append("category", target.category.value);
    formData.append("price", target.price.value || "0");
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
        alert("Book Uploaded Successfully! ✅");
      } else {
        alert(data.error || data.detail || "Upload failed");
      }
    } catch {
      alert("Error connecting to server");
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
    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) return alert("Session expired. Please Logout and Login again.");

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
        alert("Book Updated Successfully! ✅");
      } else {
        alert(data.error || data.detail || "Update failed");
      }
    } catch {
      alert("Error connecting to server");
    } finally {
      setIsUpdatingBook(false);
    }
  };

  const handleDeleteBook = async (bookId: number) => {
    if (confirm("Are you sure you want to delete this Book?")) {
      const token = authToken || localStorage.getItem("bodhsetu_auth_token");
      if (!token)
        return alert("Session expired. Please Logout and Login again.");

      try {
        const res = await fetch(
          `${API_BASE}/api/admin/delete-book/${bookId}?admin_email=${encodeURIComponent(
            userEmail || ""
          )}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (res.ok) {
          setAllBooks(allBooks.filter((b) => b.id !== bookId));
        } else {
          const data = await res.json().catch(() => ({}));
          alert(data.detail || data.error || "Delete failed");
        }
      } catch {
        alert("Error connecting to server");
      }
    }
  };


  const NOTE_CATEGORIES: Record<
  string,
  {
    title: string;
    icon: string;
    iconColor: string;
    fields: { name: string; slug: string }[];
  }
> = {
  Engineering: {
    title: "Engineering Fields",
    icon: "⚙️",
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
    title: "Polytechnic (Diploma) Branches",
    icon: "🛠️",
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
    title: "Pharmacy Courses & Subjects",
    icon: "💊",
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
    title: "MBA Specializations",
    icon: "💼",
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
    title: "M.Tech Specializations",
    icon: "🎓",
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
    title: "Nursing Courses & Programs",
    icon: "🩺",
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

    const renderMainContent = () => {
    if (activeTab === "notes") {
      const currentCategory = selectedCategory
        ? NOTE_CATEGORIES[selectedCategory]
        : null;

      if (currentCategory) {
        return (
          <div className="animate-fade-in w-full transition-all duration-300">
            <div className="flex items-center gap-4 mb-6">
              <button
                onClick={() => setSelectedCategory(null)}
                className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-gray-600 hover:text-purple-700 hover:shadow-md transition-all font-bold"
              >
                ←
              </button>
              <h3 className="text-xl md:text-2xl font-extrabold text-gray-900">
                {currentCategory.title}
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {currentCategory.fields.map((field) => (
                <div
                  key={field.slug}
                  onClick={() => router.push(`/notes/${field.slug}`)}
                  className="bg-white p-6 rounded-2xl text-center border border-gray-100 shadow-sm hover:shadow-md hover:border-purple-200 transition-all cursor-pointer group flex flex-col items-center justify-center"
                >
                  <div
                    className={`text-3xl mb-3 group-hover:scale-110 transition-transform ${currentCategory.iconColor}`}
                  >
                    {currentCategory.icon}
                  </div>
                  <h4 className="text-sm font-extrabold text-gray-800">
                    {field.name}
                  </h4>
                </div>
              ))}
            </div>
          </div>
        );
      }

      return (
        <div className="animate-fade-in w-full transition-all duration-300">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-xl md:text-2xl font-extrabold text-gray-900">
              Explore All Handwritten Notes
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div
              onClick={() => router.push("/notes/cse")}
              className="bg-purple-50 p-6 flex flex-col items-center justify-center rounded-2xl text-center border border-purple-100 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform text-purple-600">
                💻
              </div>
              <p className="text-sm font-bold text-purple-900">
                Computer Science
              </p>
            </div>

            <div
              onClick={() => setSelectedCategory("Engineering")}
              className="bg-blue-50 p-6 flex flex-col items-center justify-center rounded-2xl text-center border border-blue-100 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform text-blue-600">
                ⚙️
              </div>
              <p className="text-sm font-bold text-blue-900">Engineering</p>
            </div>

            <div
              onClick={() => setSelectedCategory("Polytechnic")}
              className="bg-amber-50 p-6 flex flex-col items-center justify-center rounded-2xl text-center border border-amber-100 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform text-amber-600">
                🛠️
              </div>
              <p className="text-sm font-bold text-amber-900">Polytechnic</p>
            </div>

            <div
              onClick={() => setSelectedCategory("Pharmacy")}
              className="bg-emerald-50 p-6 flex flex-col items-center justify-center rounded-2xl text-center border border-emerald-100 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform text-emerald-600">
                💊
              </div>
              <p className="text-sm font-bold text-emerald-900">Pharmacy</p>
            </div>

            <div
              onClick={() => setSelectedCategory("MBA")}
              className="bg-rose-50 p-6 flex flex-col items-center justify-center rounded-2xl text-center border border-rose-100 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform text-rose-600">
                💼
              </div>
              <p className="text-sm font-bold text-rose-900">MBA</p>
            </div>

            <div
              onClick={() => setSelectedCategory("MTech")}
              className="bg-indigo-50 p-6 flex flex-col items-center justify-center rounded-2xl text-center border border-indigo-100 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform text-indigo-600">
                🎓
              </div>
              <p className="text-sm font-bold text-indigo-900">M.Tech</p>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === "books") {
      return (
        <div className="animate-fade-in w-full transition-all duration-300">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
            <div>
              <h3 className="text-xl md:text-2xl font-extrabold text-gray-900">
                Top Books Library
              </h3>
              <p className="text-xs md:text-sm text-gray-500 font-medium mt-0.5">
                Tap any book for details, student reviews &amp; free PDF download
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowBookUploadModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md hover:bg-blue-700 transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>+</span> Upload Book
              </button>
            )}
          </div>

          {allBooks.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-5">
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
                  
                  className="group relative aspect-[2/3] w-full rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-gray-100 hover:border-purple-200 overflow-hidden bg-gradient-to-br from-indigo-100 to-purple-100 cursor-pointer"
                >
                  {book.thumbnail_path ? (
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
                    <div className="w-full h-full flex items-center justify-center text-5xl">
                      📚
                    </div>
                  )}

                  {/* FREE Badge */}
                  <span className="absolute top-2.5 right-2.5 z-10 bg-green-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow">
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-end p-3 sm:p-3.5 pointer-events-none">
                    {book.category && (
                      <span className="bg-white/20 backdrop-blur-md text-white text-[9px] font-bold px-2 py-0.5 rounded-full w-max mb-1.5 border border-white/30">
                        {book.category}
                      </span>
                    )}
                    <h4 className="font-extrabold text-xs sm:text-sm md:text-base leading-tight text-white drop-shadow-md line-clamp-2">
                      {book.title}
                    </h4>
                    <span className="mt-1.5 text-[10px] font-bold text-purple-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      View Book &amp; Reviews →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-10 text-center mt-6">
              <span className="text-4xl mb-3 block">📚</span>
              <h4 className="font-extrabold text-gray-900 mb-1">
                Library is Empty
              </h4>
              <p className="text-sm text-gray-500 font-medium">
                Digital books will be added soon by the Admin.
              </p>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-6 md:gap-10 animate-fade-in w-full transition-all duration-300">
        <div
          className="rounded-3xl md:rounded-[2rem] p-5 sm:p-8 md:p-10 relative overflow-hidden shadow-sm border border-gray-200 flex items-center bg-cover bg-center md:bg-right bg-no-repeat h-auto md:min-h-[320px]"
          style={{ backgroundImage: "url('/banner.jpeg')" }}
        >
          <div className="absolute inset-0 bg-gradient-to-b md:bg-gradient-to-r from-white/95 via-white/85 to-white/30 md:to-transparent"></div>
          <div className="z-10 max-w-xl relative w-full mt-2 md:mt-0">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 mb-2 md:mb-3 tracking-tight drop-shadow-sm leading-tight">
              {isLoggedIn
                ? `Welcome Back, ${userName.split(" ")[0]}! 👋`
                : "Welcome to BodhSetu 👋"}
            </h1>
            <p className="text-gray-800 font-bold mb-5 md:mb-8 text-xs sm:text-sm md:text-lg w-[95%] md:w-full leading-snug">
              Explore Handwritten Notes &amp; Top Books for Study, Learning and
              Personal Growth.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 md:flex md:gap-4 w-full">
              <button
                onClick={() => {
                  setActiveTab("notes");
                }}
                className="bg-white/80 backdrop-blur-md px-3 py-2.5 md:px-6 md:py-4 rounded-xl md:rounded-2xl flex flex-row md:flex-col items-center justify-start md:justify-center gap-2 md:gap-0 shadow-sm border border-white hover:shadow-md hover:-translate-y-1 transition-all md:min-w-[100px]"
              >
                <span className="text-purple-600 text-lg md:text-2xl md:mb-2">
                  📄
                </span>
                <span className="text-[11px] md:text-xs font-bold text-gray-800">
                  Notes
                </span>
              </button>
              <button
                onClick={() => {
                  setActiveTab("books");
                }}
                className="bg-white/80 backdrop-blur-md px-3 py-2.5 md:px-6 md:py-4 rounded-xl md:rounded-2xl flex flex-row md:flex-col items-center justify-start md:justify-center gap-2 md:gap-0 shadow-sm border border-white hover:shadow-md hover:-translate-y-1 transition-all md:min-w-[100px]"
              >
                <span className="text-blue-600 text-lg md:text-2xl md:mb-2">
                  📚
                </span>
                <span className="text-[11px] md:text-xs font-bold text-gray-800">
                  Books
                </span>
              </button>
            </div>
          </div>
        </div>

        <TrendingBooksSection
          books={allBooks}
          onShowAllBooks={() => setActiveTab("books")}
          onRequireLogin={() => setShowLoginModal(true)}
        />

        <PricingAndFooter
          onGetPremium={() =>
            handleCheckout("BodhSetu Yearly Premium Plan", 499, "premium")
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
    <div className="flex h-screen bg-[#F4F7FE] font-sans text-gray-900 overflow-hidden relative">
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 xl:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed xl:relative z-40 bg-white flex flex-col h-full flex-shrink-0 shadow-[4px_0_24px_rgba(0,0,0,0.05)] transition-transform duration-300 ${
          isSidebarOpen
            ? "w-72 translate-x-0"
            : "w-72 -translate-x-full xl:w-20 xl:translate-x-0"
        }`}
      >
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="hidden xl:flex absolute -right-3 top-8 w-6 h-6 bg-white border border-gray-200 rounded-full items-center justify-center shadow-md text-gray-500 hover:text-purple-600 transition-colors z-30"
        >
          {isSidebarOpen ? "◀" : "▶"}
        </button>
        <button
          onClick={() => setIsSidebarOpen(false)}
          className="xl:hidden absolute right-4 top-6 text-gray-400 hover:text-gray-800 text-xl font-bold"
        >
          ✕
        </button>
        <div
          className={`h-20 flex items-center border-b border-gray-50 ${
            isSidebarOpen ? "px-8 gap-3" : "justify-center"
          }`}
        >
          <div
              className="w-10 h-10 rounded-xl overflow-hidden shadow-sm cursor-pointer shrink-0"
              onClick={() => {
                setActiveTab("dashboard");
                setSelectedCategory(null);
                setSelectedField(null);
              }}
            >
              <img
                src="/icon.png"
                alt="BodhSetu Logo"
                className="w-full h-full object-cover scale-110"
              />
        </div>
          {isSidebarOpen && (
            <div
              className="overflow-hidden whitespace-nowrap cursor-pointer"
              onClick={() => {
                setActiveTab("dashboard");
                setSelectedCategory(null);
                setSelectedField(null);
              }}
            >
              <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight leading-none">
                BodhSetu
              </h2>
              <span className="text-[10px] text-gray-500 font-semibold tracking-wider">
                ज्ञान • अध्ययन • पुस्तकालय
              </span>
            </div>
          )}
        </div>

        <nav
          className={`flex-1 py-6 overflow-y-auto space-y-1.5 scrollbar-hide ${
            isSidebarOpen ? "px-4" : "px-2"
          }`}
        >
          <button
            onClick={() => {
              setActiveTab("dashboard");
              setSelectedCategory(null);
              setSelectedField(null);
            }}
            className={`w-full flex items-center ${
              isSidebarOpen ? "gap-3 px-5" : "justify-center"
            } py-3.5 rounded-xl font-semibold shadow-sm transition-all ${
              activeTab === "dashboard"
                ? "bg-purple-700 text-white shadow-md"
                : "bg-transparent text-gray-600 hover:bg-purple-50 hover:text-purple-700"
            }`}
          >
            <span className="text-xl">🏠</span>
            {isSidebarOpen && <span>Dashboard</span>}
          </button>

          <div className="pt-2 pb-1">
            <div
              onClick={() => {
                setActiveTab("notes");
                setSelectedCategory(null);
                setSelectedField(null);
                if (isSidebarOpen) setIsNotesExpanded(true);
              }}
              className={`flex items-center ${
                isSidebarOpen ? "justify-between px-5" : "justify-center"
              } py-3 font-bold rounded-xl cursor-pointer transition-colors ${
                activeTab === "notes"
                  ? "bg-purple-50 text-purple-700"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              <div
                className={`flex items-center ${isSidebarOpen ? "gap-3" : ""}`}
              >
                <span className="text-xl">📄</span>
                {isSidebarOpen && <span>Handwritten Notes</span>}
              </div>
              {isSidebarOpen && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsNotesExpanded(!isNotesExpanded);
                  }}
                  className={`text-xs transition-transform duration-300 ${
                    isNotesExpanded ? "rotate-180" : ""
                  } p-2`}
                >
                  ▼
                </span>
              )}
            </div>

            {isSidebarOpen && isNotesExpanded && (
              <div className="pl-14 pr-4 py-2 space-y-3.5 text-sm text-gray-500 font-medium">
                <p
                  className="hover:text-purple-700 cursor-pointer transition-colors flex items-center gap-2"
                  onClick={() => {
                    setActiveTab("notes");
                    setSelectedCategory("Engineering");
                    setSelectedField(null);
                  }}
                >
                  <span className="w-1 h-1 bg-gray-300 rounded-full"></span>{" "}
                  B.Tech / Engineering
                </p>
                <p
                  className="hover:text-purple-700 cursor-pointer transition-colors flex items-center gap-2"
                  onClick={() => router.push("/notes/cse")}
                >
                  <span className="w-1 h-1 bg-gray-300 rounded-full"></span>{" "}
                  Computer Science (CSE)
                </p>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              setActiveTab("books");
              setSelectedCategory(null);
              setSelectedField(null);
            }}
            className={`w-full flex items-center ${
              isSidebarOpen ? "gap-3 px-5" : "justify-center"
            } py-3 rounded-xl font-semibold transition-all ${
              activeTab === "books"
                ? "bg-purple-50 text-purple-700"
                : "bg-transparent text-gray-600 hover:bg-purple-50 hover:text-purple-700"
            }`}
          >
            <span className="text-xl">📚</span>
            {isSidebarOpen && <span>Top Books Library</span>}
          </button>

                <Link
                  href="/pyq"
                  className={`w-full flex items-center ${
                    isSidebarOpen ? "gap-3 px-5" : "justify-center"
                  } py-3 rounded-xl font-semibold transition-all bg-transparent text-gray-600 hover:bg-purple-50 hover:...`}>
                  <span className="text-xl">📝</span>
                  {isSidebarOpen && (
                    <span className="flex items-center justify-between flex-1">
                      <span>PYQ Papers</span>
                      <span className="text-[9px] font-extrabold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                        MP
                      </span>
                    </span>
                  )}
                </Link>

          <a
          href="/topics"
          className={`w-full flex items-center ${
            isSidebarOpen ? "gap-3 px-5" : "justify-center"
          } py-3 rounded-xl font-semibold transition-all bg-transparent text-gray-600 hover:bg-purple-50 hover:text-purple-700`}
        >
          <span className="text-xl">📘</span>
          {isSidebarOpen && (
            <span className="flex items-center justify-between flex-1">
              <span>Topics & Guides</span>
              <span className="text-[9px] font-extrabold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                NEW
              </span>
            </span>
          )}
        </a>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#F4F7FE] transition-all duration-300">
        <header className="relative z-40 h-20 bg-white/80 backdrop-blur-md flex items-center justify-between gap-3 px-4 md:px-8 flex-shrink-0 z-10 border-b border-white/50 shadow-[0_2px_10px_rgba(0,0,0,0.01)]">
          {/* Left: Mobile Menu + Top Tabs */}
          <div className="flex items-center shrink-0">
            <button
              onClick={() => {
                setIsSidebarOpen(true);
                if (window.innerWidth < 1280) setIsRightSidebarOpen(false);
              }}
              className="xl:hidden text-gray-600 text-3xl mr-3 hover:text-purple-700 transition-colors"
            >
              ☰
            </button>
            <div className="hidden lg:flex items-center gap-2 bg-gray-50/50 p-1.5 rounded-2xl border border-gray-100">
              <button
                onClick={() => {
                  setActiveTab("dashboard");
                  setSelectedCategory(null);
                  setSelectedField(null);
                }}
                className={`px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${
                  activeTab === "dashboard"
                    ? "bg-white shadow-sm text-purple-700"
                    : "text-gray-600 hover:text-purple-700"
                }`}
              >
                🏠 Dashboard
              </button>
              <button
                onClick={() => {
                  setActiveTab("notes");
                  setSelectedCategory(null);
                  setSelectedField(null);
                }}
                className={`px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${
                  activeTab === "notes"
                    ? "bg-white shadow-sm text-purple-700"
                    : "text-gray-600 hover:text-purple-700"
                }`}
              >
                📄 Notes
              </button>
              <button
                onClick={() => {
                  setActiveTab("books");
                  setSelectedCategory(null);
                  setSelectedField(null);
                }}
                className={`px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${
                  activeTab === "books"
                    ? "bg-white shadow-sm text-purple-700"
                    : "text-gray-600 hover:text-purple-700"
                }`}
              >
                📚 Books
              </button>
            </div>
          </div>

          {/* Center: Search Bar */}
          <div className="flex-1 flex justify-center px-2 md:px-6 min-w-0">
            <GlobalSearchBar onRequireLogin={() => setShowLoginModal(true)} />
          </div>

          {/* Right: Profile / Login */}
          <div className="flex items-center shrink-0">
            {isLoggedIn ? (
              <div
                onClick={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
                className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition bg-white xl:bg-transparent p-1 xl:p-0 rounded-full xl:rounded-none shadow-sm xl:shadow-none"
              >
                <div className="w-9 h-9 md:w-10 md:h-10 bg-[#7638ff] text-white rounded-full flex items-center justify-center font-bold text-lg shadow-sm overflow-hidden">
                  {profileImage ? (
                    <img
                      src={profileImage}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    userName.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="hidden md:flex flex-col text-[13px] font-bold text-gray-800 leading-tight">
                  <span>{userName.split(" ")[0]}</span>
                  <span className="flex items-center gap-1 text-gray-500 text-[10px]">
                    Profile ▼
                  </span>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="px-4 py-2 sm:px-6 sm:py-2.5 bg-purple-700 text-white font-bold rounded-xl hover:bg-purple-800 transition-colors shadow-md text-xs sm:text-sm whitespace-nowrap cursor-pointer"
              >
                Login / Sign Up
              </button>
            )}
          </div>
        </header>

        <main
          ref={mainRef}
          className={`flex-1 overflow-y-auto p-4 md:p-8 scrollbar-hide transition-all duration-300 ${
            isRightSidebarOpen ? "xl:pr-[340px]" : ""
          }`}
        >
          <div className="max-w-[1600px] mx-auto flex flex-col gap-6 md:gap-10">
            <div className="w-full min-w-0">{renderMainContent()}</div>
          </div>
        </main>

        {isLoggedIn && (
          <>
            {isRightSidebarOpen && (
              <div
                className="fixed inset-0 bg-black/40 z-40 xl:hidden backdrop-blur-sm transition-opacity"
                onClick={() => setIsRightSidebarOpen(false)}
              />
            )}

            <div
              className={`fixed top-0 right-0 h-full z-50 w-[85%] sm:w-[360px] xl:w-[320px] flex-shrink-0 bg-[#F4F7FE] shadow-2xl xl:shadow-[-4px_0_24px_rgba(0,0,0,0.05)] p-5 sm:p-6 overflow-y-auto scrollbar-hide transition-transform duration-300 flex flex-col gap-4 ${
                isRightSidebarOpen ? "translate-x-0" : "translate-x-full"
              }`}
            >
              <div className="flex justify-between items-center mb-1 border-b border-gray-100 pb-3">
                <h2 className="text-xl font-extrabold text-gray-800">
                  My Account
                </h2>
                <button
                  onClick={() => setIsRightSidebarOpen(false)}
                  className="bg-red-50 text-red-600 border border-red-100 px-3 py-1.5 rounded-lg flex items-center gap-1 hover:bg-red-500 hover:text-white transition-all shadow-sm font-bold text-sm cursor-pointer"
                >
                  <span>✕</span>
                </button>
              </div>

              <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_15px_rgba(0,0,0,0.02)] p-5 relative">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                />
                <div className="flex items-center gap-4 mb-4 relative">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="w-14 h-14 bg-[#7638ff] text-white rounded-full flex items-center justify-center text-3xl font-bold shadow-md cursor-pointer relative group flex-shrink-0"
                  >
                    {profileImage ? (
                      <img
                        src={profileImage}
                        alt="Profile"
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      userName.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div className="flex-1 overflow-hidden">
                    <div className="flex justify-between items-start">
                      {isEditingName ? (
                        <div className="flex items-center gap-1 mb-1">
                          <input
                            type="text"
                            value={tempName}
                            onChange={(e) => setTempName(e.target.value)}
                            className="border border-gray-300 rounded px-1.5 py-0.5 text-sm outline-none w-28 font-bold"
                            autoFocus
                          />
                          <button
                            onClick={saveName}
                            className="bg-green-500 text-white text-[10px] px-1.5 py-1 rounded font-bold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <h3 className="text-lg font-extrabold text-gray-900 leading-none mb-1">
                          {userName}
                        </h3>
                      )}
                      {!isEditingName && (
                        <button
                          onClick={() => setIsEditingName(true)}
                          className="text-gray-400 hover:text-purple-600 text-xs ml-2 cursor-pointer"
                        >
                          ✏️
                        </button>
                      )}
                    </div>

                    {!isEditingName && (
                      <p className="text-[10px] font-bold text-gray-400 mb-1.5 truncate">
                        {userEmail}
                      </p>
                    )}
                    {!isEditingName && (
                      <span className="inline-block bg-[#eef0fc] text-[#4f5ee3] text-[10px] font-extrabold px-3 py-1 rounded-full">
                        {subscription.plan}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 w-full mt-2">
                  <div className="flex-1 border border-gray-100 rounded-xl py-2 flex flex-col items-center justify-center">
                    <span className="text-purple-600 mb-1 text-lg">📥</span>
                    <h4 className="font-extrabold text-gray-900 text-sm leading-none">
                      {userStats.downloads}
                    </h4>
                    <p className="text-[9px] text-gray-500 font-bold mt-1">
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
                    className="flex-1 border border-gray-100 hover:border-amber-200 hover:bg-amber-50/40 rounded-xl py-2 flex flex-col items-center justify-center transition cursor-pointer"
                  >
                    <span className="text-[#ff4757] mb-1 text-lg">⭐</span>
                    <h4 className="font-extrabold text-gray-900 text-sm leading-none">
                      {userStats.reviews}
                    </h4>
                    <p className="text-[9px] text-gray-500 font-bold mt-1">
                      Reviews
                    </p>
                  </button>
                  <div className="flex-1 border border-gray-100 rounded-xl py-2 flex flex-col items-center justify-center">
                    <span className="text-[#ff4757] mb-1 text-lg">🎁</span>
                    <h4 className="font-extrabold text-gray-900 text-sm leading-none">
                      {userStats.points}
                    </h4>
                    <p className="text-[9px] text-gray-500 font-bold mt-1">
                      Points
                    </p>
                  </div>
                </div>
              </div>

              {/* CLEAN MY ACCOUNT BUTTON + QUICK ACTIONS */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_15px_rgba(0,0,0,0.02)] p-4 flex flex-col gap-3 flex-1 justify-between">
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRightSidebarOpen(false);
                      router.push("/profile");
                    }}
                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-2xl py-3.5 px-4 flex items-center justify-between shadow-md transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-extrabold">
                      <span className="text-lg">👤</span>
                      My Account
                    </span>
                    <span className="text-xs font-extrabold bg-white/20 px-2.5 py-0.5 rounded-full">
                      Open →
                    </span>
                  </button>

                  <p className="text-[11px] text-gray-500 font-medium px-1 leading-relaxed">
                    Profile details, Wishlist, Saved Books, Study History aur
                    Membership status ek jagah dekhein.
                  </p>
                </div>

                <div className="flex flex-col gap-2 border-t border-gray-100 pt-4 pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setReviewModalMode("normal");
                      setShowReviewModal(true);
                    }}
                    className="bg-amber-50 text-amber-700 border border-amber-100 rounded-2xl p-2.5 flex items-center justify-center gap-2 text-xs font-extrabold hover:bg-amber-100 transition-colors w-full cursor-pointer"
                  >
                    <span>⭐</span>{" "}
                    {hasReviewed ? "Update My Rating" : "Rate BodhSetu (+20 Pts)"}
                  </button>
                  <button
                    onClick={handleLogoutClick}
                    className="bg-red-50 text-red-600 rounded-2xl p-2.5 flex items-center justify-center gap-3 text-sm font-bold hover:bg-red-100 transition-colors w-full shadow-sm cursor-pointer"
                  >
                    <span className="text-base">🚪</span> Logout Securely
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ======= POPUP-BLOCKED FALLBACK BANNER ======= */}
      {resumeBanner && (
        <div className="fixed bottom-4 right-4 z-50 bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 text-xs font-bold max-w-sm">
          <span className="truncate">
            ✅ Login done! Ready: {resumeBanner.title}
          </span>
          <a
            href={resumeBanner.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setResumeBanner(null)}
            className="bg-white text-emerald-700 px-3 py-1.5 rounded-lg font-extrabold shrink-0"
          >
            Open PDF ↗
          </a>
          <button
            type="button"
            onClick={() => setResumeBanner(null)}
            className="text-white/80 hover:text-white font-bold cursor-pointer"
          >
            ✕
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
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowLoginModal(false)}
        >
          <div
            className="bg-white p-6 md:p-8 rounded-3xl shadow-2xl max-w-sm w-full relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl cursor-pointer"
            >
              ✕
            </button>
            <div className="text-center mb-6">
              <div className="w-10 h-10 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center mx-auto mb-3 text-xl">
                🔐
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-1">
                Login to BodhSetu
              </h2>
            </div>

            <div className="space-y-3 mb-4">
              <button
                onClick={() => {
                  window.location.href = `${API_BASE}/api/auth/google/login?origin=${encodeURIComponent(
                    window.location.origin
                  )}`;
                }}
                className="w-full flex items-center justify-center gap-3 border border-gray-300 p-3 rounded-xl hover:bg-gray-50 font-bold text-sm md:text-base text-gray-700 transition cursor-pointer"
              >
                <img
                  src="https://www.svgrepo.com/show/475656/google-color.svg"
                  className="w-5 h-5"
                  alt="Google"
                />{" "}
                Continue with Google
              </button>
              <button
                onClick={() => {
                  window.location.href = `${API_BASE}/api/auth/facebook/login?origin=${encodeURIComponent(
                    window.location.origin
                  )}`;
                }}
                className="w-full flex items-center justify-center gap-3 bg-[#1877F2] text-white p-3 rounded-xl hover:bg-[#166fe5] font-bold text-sm md:text-base transition cursor-pointer"
              >
                <img
                  src="https://www.svgrepo.com/show/475647/facebook-color.svg"
                  className="w-5 h-5 filter brightness-0 invert"
                  alt="Facebook"
                />{" "}
                Continue with Facebook
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======= ADMIN BOOK UPLOAD MODAL ======= */}
      {showBookUploadModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-2xl max-w-md w-full relative">
            <button
              onClick={() => setShowBookUploadModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl cursor-pointer"
            >
              ✕
            </button>
            <h2 className="text-2xl font-extrabold text-gray-900 mb-3">
              Upload New Book
            </h2>

            <form onSubmit={handleAdminBookUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Book Title
                </label>
                <input
                  name="title"
                  required
                  type="text"
                  placeholder="e.g. Psychology of Money"
                  className="w-full border border-gray-200 rounded-xl p-2.5 outline-none focus:border-blue-500 text-sm font-bold text-gray-800"
                />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    name="category"
                    required
                    className="w-full border border-gray-200 rounded-xl p-2.5 outline-none focus:border-blue-500 text-sm font-bold text-gray-800 bg-white"
                  >
                    <option value="Psychology">Psychology</option>
                    <option value="Self Growth">Self Growth</option>
                    <option value="Finance">Finance</option>
                    <option value="Love & Relationships">Love &amp; Relationships</option>
                    <option value="Hindi Novels">Hindi Novels</option>
                    <option value="English Novels">English Novels</option>
                    <option value="Short Stories">Short Stories</option>
                    <option value="Spirituality & Philosophy">Spirituality &amp; Philosophy</option>
                    <option value="Biography">Biography</option>
                    <option value="Mystery & Thriller">Mystery &amp; Thriller</option>
                    <option value="Poetry & Shayari">Poetry &amp; Shayari</option>
                    <option value="History & Mythology">History &amp; Mythology</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Price (₹)
                  </label>
                  <input
                    name="price"
                    required
                    type="number"
                    min="0"
                    defaultValue="0"
                    className="w-full border border-gray-200 rounded-xl p-2.5 outline-none focus:border-blue-500 text-sm font-bold text-gray-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Cover Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={bookThumbnailUrl}
                  onChange={(e) => setBookThumbnailUrl(e.target.value)}
                  placeholder="https://... (ya neeche image upload karein)"
                  className="w-full border border-gray-200 rounded-xl p-2.5 outline-none focus:border-blue-500 text-xs font-semibold text-gray-800"
                />
              </div>

              <div className="flex gap-3">
                <div className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors">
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
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <span className="text-2xl mb-1">🖼️</span>
                    <span className="text-[10px] font-extrabold text-blue-600 line-clamp-1">
                      {bookThumbnailFile
                        ? bookThumbnailFile.name
                        : "Cover Image"}
                    </span>
                  </label>
                </div>
                <div className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors">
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
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <span className="text-2xl mb-1">📄</span>
                    <span className="text-[10px] font-extrabold text-red-600 line-clamp-1">
                      {bookUploadFile ? bookUploadFile.name : "Book PDF"}
                    </span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={isUploading}
                className="w-full bg-blue-600 text-white font-bold p-3 rounded-xl hover:bg-blue-700 transition shadow-md cursor-pointer"
              >
                {isUploading ? "Uploading..." : "Upload Book"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ======= ADMIN BOOK EDIT MODAL (✏️ PENCIL) ======= */}
      {editingBook && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setEditingBook(null)}
        >
          <div
            className="bg-white p-6 md:p-8 rounded-3xl shadow-2xl max-w-md w-full relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setEditingBook(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl cursor-pointer"
            >
              ✕
            </button>
            <h2 className="text-2xl font-extrabold text-gray-900 mb-1 flex items-center gap-2">
              ✏️ Edit Book
            </h2>
            <p className="text-xs text-gray-500 font-medium mb-4">
              Thumbnail, Title, Category ya PDF update karein (saved
              permanently).
            </p>

            <form onSubmit={handleAdminBookUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Book Title
                </label>
                <input
                  required
                  type="text"
                  value={editBookTitle}
                  onChange={(e) => setEditBookTitle(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-2.5 outline-none focus:border-purple-500 text-sm font-bold text-gray-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Category
                </label>
                <select
                  value={editBookCategory}
                  onChange={(e) => setEditBookCategory(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-2.5 outline-none focus:border-purple-500 text-sm font-bold text-gray-800 bg-white"
                >
                  <option value="Psychology">Psychology</option>
                  <option value="Self Growth">Self Growth</option>
                  <option value="Finance">Finance</option>
                  <option value="Love & Relationships">Love &amp; Relationships</option>
                  <option value="Hindi Novels">Hindi Novels</option>
                  <option value="English Novels">English Novels</option>
                  <option value="Short Stories">Short Stories</option>
                  <option value="Spirituality & Philosophy">Spirituality &amp; Philosophy</option>
                  <option value="Biography">Biography</option>
                  <option value="Mystery & Thriller">Mystery &amp; Thriller</option>
                  <option value="Poetry & Shayari">Poetry &amp; Shayari</option>
                  <option value="History & Mythology">History &amp; Mythology</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Direct Cover Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={editBookThumbUrl}
                  onChange={(e) => setEditBookThumbUrl(e.target.value)}
                  placeholder="https://... (ya neeche nayi photo chunein)"
                  className="w-full border border-gray-200 rounded-xl p-2.5 outline-none focus:border-purple-500 text-xs font-semibold text-gray-800"
                />
              </div>

              <div className="flex gap-3">
                <div className="flex-1 border-2 border-dashed border-purple-200 rounded-xl p-4 text-center hover:bg-purple-50/40 transition-colors">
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
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <span className="text-2xl mb-1">🖼️</span>
                    <span className="text-[10px] font-extrabold text-purple-700 line-clamp-1">
                      {editBookThumbFile
                        ? editBookThumbFile.name
                        : "New Cover Photo"}
                    </span>
                  </label>
                </div>
                <div className="flex-1 border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors">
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
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <span className="text-2xl mb-1">📄</span>
                    <span className="text-[10px] font-extrabold text-gray-600 line-clamp-1">
                      {editBookPdfFile
                        ? editBookPdfFile.name
                        : "Replace PDF (Opt.)"}
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="flex-1 bg-gray-100 text-gray-700 font-bold p-3 rounded-xl hover:bg-gray-200 transition text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingBook}
                  className="flex-1 bg-purple-600 text-white font-bold p-3 rounded-xl hover:bg-purple-700 transition shadow-md text-sm cursor-pointer"
                >
                  {isUpdatingBook ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}