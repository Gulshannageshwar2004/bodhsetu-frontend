"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowUpRight,
  ArrowsClockwise,
  BookOpen,
  Check,
  CheckCircle,
  Clock,
  Copy,
  Eye,
  EyeSlash,
  FileText,
  Globe,
  LockSimple,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  ShieldCheck,
  Trash,
  Users,
  Wallet,
  WarningCircle,
  X,
} from "@phosphor-icons/react";

const SAFE_HANDLE_RE = /^[a-z0-9_]{3,28}$/;

export interface TiptapMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface TiptapNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: TiptapMark[];
  content?: TiptapNode[];
}

export interface TopicArticleRow {
  id: number;
  title: string;
  slug: string;
  summary: string;
  department_slug: string;
  subject_slug: string;
  subject_title: string;
  unit_number: number;
  difficulty: string;
  reading_time_mins: number;
  status: string;
  review_note: string;
  views_count: number;
  helpful_count: number;
  published_at: string | null;
  updated_at: string | null;
  author?: {
    handle: string;
    display_name: string;
  } | null;
  content_json?: TiptapNode;
}

interface AdminCreatorRow {
  id: number;
  email: string;
  handle: string;
  display_name: string;
  status: string;
  is_verified: boolean;
  profile_visits?: number;
  upi_configured: boolean;
  upi_masked: string;
  in_48h_hold: boolean;
  hold_until?: string | null;
}

interface AdminPendingPayout {
  ledger_id: number;
  month_key: string;
  creator_handle: string;
  creator_name: string;
  creator_email: string;
  verified_views: number;
  creator_share_70_inr: number;
  status: string;
  account_holder_name: string;
  upi_id: string | null;
  upi_masked: string;
  in_48h_hold: boolean;
  hold_until: string | null;
}

export interface AdminTopicsStats {
  pending: number;
  published: number;
  total: number;
  creators: number;
  pendingPayoutInr: number;
}

interface AdminTopicsPanelProps {
  apiBase: string;
  adminToken: string;
  isDark: boolean;
  onStatsChange?: (stats: AdminTopicsStats) => void;
}

type TopicsSubTab = "queue" | "guides" | "creators" | "payouts";

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "published", label: "Published" },
  { id: "pending_review", label: "Pending" },
  { id: "draft", label: "Draft" },
  { id: "changes_requested", label: "Changes" },
  { id: "rejected", label: "Rejected" },
] as const;

type StatusFilterId = (typeof STATUS_FILTERS)[number]["id"];

function isSafeHttpUrl(url?: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function getStatusBadgeCls(status: string, isDark: boolean): string {
  switch (status) {
    case "published":
    case "paid":
    case "active":
      return isDark
        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/25"
        : "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "pending_review":
    case "ready_to_pay":
    case "invited":
      return isDark
        ? "bg-amber-500/15 text-amber-300 border-amber-500/25"
        : "bg-amber-50 text-amber-900 border-amber-200";
    case "changes_requested":
    case "hold_48h":
      return isDark
        ? "bg-orange-500/15 text-orange-300 border-orange-500/25"
        : "bg-orange-50 text-orange-800 border-orange-200";
    case "rejected":
    case "suspended":
      return isDark
        ? "bg-red-500/15 text-red-300 border-red-500/25"
        : "bg-red-50 text-red-700 border-red-200";
    default:
      return isDark
        ? "bg-zinc-800 text-zinc-300 border-zinc-700"
        : "bg-[#F2F2EE] text-[#52524E] border-[#E4E4E0]";
  }
}

// XSS-Safe Recursive Previewer for Tiptap JSON (Zero dangerouslySetInnerHTML)
function renderTextMarks(
  text: string,
  marks: TiptapMark[] | undefined,
  key: string,
  isDark: boolean
): React.ReactNode {
  let node: React.ReactNode = text;
  if (!marks || marks.length === 0) return node;

  marks.forEach((mark, idx) => {
    const k = `${key}-m-${idx}`;
    if (mark.type === "bold") {
      node = (
        <strong key={k} className="font-semibold">
          {node}
        </strong>
      );
    } else if (mark.type === "italic") {
      node = (
        <em key={k} className="italic">
          {node}
        </em>
      );
    } else if (mark.type === "underline") {
      node = (
        <u key={k} className="underline">
          {node}
        </u>
      );
    } else if (mark.type === "code") {
      node = (
        <code
          key={k}
          className={`rounded px-1 py-0.5 font-mono text-[11px] ${
            isDark ? "bg-zinc-800 text-teal-300" : "bg-[#EFEFEC] text-[#00796B]"
          }`}
        >
          {node}
        </code>
      );
    } else if (mark.type === "link" && isSafeHttpUrl(mark.attrs?.href)) {
      node = (
        <a
          key={k}
          href={mark.attrs!.href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="text-teal-500 underline underline-offset-2"
        >
          {node}
        </a>
      );
    }
  });
  return node;
}

function renderTiptapPreview(
  node: TiptapNode | undefined,
  key: string,
  isDark: boolean
): React.ReactNode {
  if (!node) return null;
  if (node.type === "text") {
    return renderTextMarks(node.text || "", node.marks, key, isDark);
  }
  if (node.type === "hardBreak") {
    return <br key={key} />;
  }

  const children = Array.isArray(node.content)
    ? node.content.map((child, idx) =>
        renderTiptapPreview(child, `${key}-${idx}`, isDark)
      )
    : null;

  switch (node.type) {
    case "doc":
      return (
        <div key={key} className="space-y-2.5">
          {children}
        </div>
      );
    case "heading": {
      const level = Number(node.attrs?.level || 2);
      return level <= 2 ? (
        <h4
          key={key}
          className={`text-sm font-bold pt-1.5 ${
            isDark ? "text-zinc-100" : "text-[#141413]"
          }`}
        >
          {children}
        </h4>
      ) : (
        <h5
          key={key}
          className={`text-xs font-bold pt-1 ${
            isDark ? "text-zinc-200" : "text-[#141413]"
          }`}
        >
          {children}
        </h5>
      );
    }
    case "paragraph":
      return (
        <p
          key={key}
          className={`text-xs leading-relaxed ${
            isDark ? "text-zinc-300" : "text-[#3B3B37]"
          }`}
        >
          {children}
        </p>
      );
    case "bulletList":
      return (
        <ul
          key={key}
          className={`list-disc pl-4 space-y-1 text-xs ${
            isDark ? "text-zinc-300" : "text-[#3B3B37]"
          }`}
        >
          {children}
        </ul>
      );
    case "orderedList":
      return (
        <ol
          key={key}
          className={`list-decimal pl-4 space-y-1 text-xs ${
            isDark ? "text-zinc-300" : "text-[#3B3B37]"
          }`}
        >
          {children}
        </ol>
      );
    case "listItem":
      return <li key={key}>{children}</li>;
    case "blockquote":
      return (
        <blockquote
          key={key}
          className={`border-l-2 pl-3 py-1.5 text-xs rounded-r-lg ${
            isDark
              ? "border-teal-500 bg-teal-500/10 text-zinc-200"
              : "border-[#00796B] bg-[#F7F7F5] text-[#4A4A46]"
          }`}
        >
          {children}
        </blockquote>
      );
    case "codeBlock":
      return (
        <pre
          key={key}
          className={`overflow-x-auto rounded-lg p-3 font-mono text-[11px] leading-relaxed border ${
            isDark
              ? "bg-[#090B0E] border-[#22252B] text-teal-200"
              : "bg-[#18181B] border-zinc-800 text-zinc-100"
          }`}
        >
          <code>{children}</code>
        </pre>
      );
    case "horizontalRule":
      return (
        <hr
          key={key}
          className={isDark ? "border-[#22252B]" : "border-[#E4E4E0]"}
        />
      );
    default:
      return <div key={key}>{children}</div>;
  }
}

export default function AdminTopicsPanel({
  apiBase,
  adminToken,
  isDark,
  onStatsChange,
}: AdminTopicsPanelProps) {
  const [subTab, setSubTab] = useState<TopicsSubTab>("queue");
  const [loading, setLoading] = useState(true);
  const [justSynced, setJustSynced] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [reviewQueue, setReviewQueue] = useState<TopicArticleRow[]>([]);
  const [allGuides, setAllGuides] = useState<TopicArticleRow[]>([]);
  const [creators, setCreators] = useState<AdminCreatorRow[]>([]);
  const [pendingPayouts, setPendingPayouts] = useState<AdminPendingPayout[]>([]);

  // Quick Inspect & Review State
  const [selectedGuide, setSelectedGuide] = useState<TopicArticleRow | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewBusyId, setReviewBusyId] = useState<number | null>(null);

  // Guides Manager Filter & Actions
  const [guideQuery, setGuideQuery] = useState("");
  const [guideStatusFilter, setGuideStatusFilter] = useState<StatusFilterId>("all");
  const [busyGuideId, setBusyGuideId] = useState<number | null>(null);
  const [confirmDeleteGuideId, setConfirmDeleteGuideId] = useState<number | null>(null);

  // Creators Whitelist & Actions
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteHandle, setInviteHandle] = useState("");
  const [inviting, setInviting] = useState(false);
  const [busyCreatorId, setBusyCreatorId] = useState<number | null>(null);

  // AdSense Pool & UPI Settlement
  const [poolMonth, setPoolMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [poolRevenue, setPoolRevenue] = useState("");
  const [calculatingPool, setCalculatingPool] = useState(false);
  const [utrMap, setUtrMap] = useState<Record<number, string>>({});
  const [copiedLedgerId, setCopiedLedgerId] = useState<number | null>(null);
  const [settlingLedgerId, setSettlingLedgerId] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  // Dual-token secure fetch
  const topicsFetch = useCallback(
    async (path: string, init: RequestInit = {}) => {
      const makeRequest = (tok: string) => {
        const headers = new Headers(init.headers);
        headers.set("Authorization", `Bearer ${tok}`);
        return fetch(`${apiBase}${path}`, {
          ...init,
          headers,
          cache: "no-store",
        });
      };

      let res = await makeRequest(adminToken);
      if (res.status === 401 || res.status === 403) {
        let oauthToken: string | null = null;
        try {
          oauthToken = localStorage.getItem("bodhsetu_auth_token");
        } catch {
          oauthToken = null;
        }
        if (oauthToken && oauthToken !== adminToken) {
          const retry = await makeRequest(oauthToken);
          if (retry.status !== 401 && retry.status !== 403) {
            return retry;
          }
          res = retry;
        }
      }
      return res;
    },
    [apiBase, adminToken]
  );

  const loadTopicsDesk = useCallback(
    async (manual = false) => {
      setLoading(true);
      try {
        const [queueRes, allRes, creatorsRes, payoutsRes] = await Promise.all([
          topicsFetch("/api/admin/articles/review-queue"),
          topicsFetch("/api/admin/articles/all?limit=150"),
          topicsFetch("/api/admin/creators/list"),
          topicsFetch("/api/admin/payouts/pending"),
        ]);

        if (
          queueRes.status === 401 ||
          queueRes.status === 403 ||
          allRes.status === 401 ||
          allRes.status === 403
        ) {
          setAuthNotice(
            "Topics API abhi Google Admin OAuth session verify kar raha hai. Backend latest deploy check karein ya ek baar Admin Gmail se sign-in karke Sync dabayein."
          );
          return;
        }

        setAuthNotice(null);

        const [queueData, allData, creatorsData, payoutsData] = await Promise.all([
          queueRes.ok ? queueRes.json().catch(() => null) : Promise.resolve(null),
          allRes.ok ? allRes.json().catch(() => null) : Promise.resolve(null),
          creatorsRes.ok ? creatorsRes.json().catch(() => null) : Promise.resolve(null),
          payoutsRes.ok ? payoutsRes.json().catch(() => null) : Promise.resolve(null),
        ]);

        const nextQueue: TopicArticleRow[] = queueData?.queue || [];
        const nextAll: TopicArticleRow[] = allData?.articles || [];
        const nextCreators: AdminCreatorRow[] = creatorsData?.creators || [];
        const nextPayouts: AdminPendingPayout[] = payoutsData?.pending_payouts || [];

        setReviewQueue(nextQueue);
        setAllGuides(nextAll);
        setCreators(nextCreators);
        setPendingPayouts(nextPayouts);

        setSelectedGuide((prev) => {
          if (prev) {
            const stillInQueue = nextQueue.find((g) => g.id === prev.id);
            if (stillInQueue) return stillInQueue;
          }
          return nextQueue[0] || null;
        });

        onStatsChange?.({
          pending: nextQueue.length,
          published: nextAll.filter((a) => a.status === "published").length,
          total: nextAll.length,
          creators: nextCreators.length,
          pendingPayoutInr: nextPayouts.reduce(
            (acc, p) => acc + (Number(p.creator_share_70_inr) || 0),
            0
          ),
        });

        if (manual) {
          setJustSynced(true);
          if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
          syncTimerRef.current = setTimeout(() => setJustSynced(false), 1800);
        }
      } catch {
        toast.error("BodhSetu Topics data load nahi ho paya.");
      } finally {
        setLoading(false);
      }
    },
    [topicsFetch, onStatsChange]
  );

  useEffect(() => {
    loadTopicsDesk(false);
  }, [loadTopicsDesk]);

  const handleInspectGuide = async (guide: TopicArticleRow) => {
    setSelectedGuide(guide);
    setReviewNote(guide.review_note || "");
    if (guide.content_json) return;

    setInspectLoading(true);
    try {
      const res = await topicsFetch(`/api/admin/articles/${guide.id}`);
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        setSelectedGuide(data);
      }
    } catch {
      // Keep summary card visible even if full JSON fetch fails
    } finally {
      setInspectLoading(false);
    }
  };

  const handleReviewDecision = async (
    articleId: number,
    decision: "approve" | "changes_requested" | "reject"
  ) => {
    if (
      (decision === "changes_requested" || decision === "reject") &&
      reviewNote.trim().length < 4
    ) {
      toast.warning("Request Changes ya Reject ke liye short review note zaroor likhein.");
      return;
    }

    setReviewBusy(true);
    setReviewBusyId(articleId);
    try {
      const res = await topicsFetch(`/api/admin/articles/${articleId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, review_note: reviewNote.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.detail || "Editorial decision save nahi ho paya.");
        return;
      }
      setReviewNote("");
      toast.success(
        decision === "approve"
          ? "Guide approved & published live."
          : data?.message || "Editorial decision saved."
      );
      await loadTopicsDesk(false);
    } catch {
      toast.error("Network error while saving editorial decision.");
    } finally {
      setReviewBusy(false);
      setReviewBusyId(null);
    }
  };

  const handleChangeGuideStatus = async (
    articleId: number,
    status: "published" | "draft" | "rejected"
  ) => {
    setBusyGuideId(articleId);
    try {
      const res = await topicsFetch(`/api/admin/articles/${articleId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, review_note: "" }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.detail || "Guide status update failed.");
        return;
      }
      toast.success(data?.message || `Guide updated to ${status}.`);
      await loadTopicsDesk(false);
    } catch {
      toast.error("Network error updating guide status.");
    } finally {
      setBusyGuideId(null);
    }
  };

  const handleDeleteGuide = async (articleId: number) => {
    setBusyGuideId(articleId);
    try {
      const res = await topicsFetch(`/api/admin/articles/${articleId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.detail || "Could not delete guide.");
        return;
      }
      setConfirmDeleteGuideId(null);
      if (selectedGuide?.id === articleId) setSelectedGuide(null);
      toast.success("Guide permanently deleted.");
      await loadTopicsDesk(false);
    } catch {
      toast.error("Network error deleting guide.");
    } finally {
      setBusyGuideId(null);
    }
  };

  const handleInviteCreator = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHandle = inviteHandle.trim().toLowerCase().replace(/^@/, "");
    if (cleanHandle && !SAFE_HANDLE_RE.test(cleanHandle)) {
      toast.warning("Handle 3–28 lowercase characters (a-z, 0-9, _) hona chahiye.");
      return;
    }

    setInviting(true);
    try {
      const res = await topicsFetch("/api/admin/creators/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail.trim().toLowerCase(),
          display_name: inviteName.trim(),
          handle: cleanHandle || null,
          is_verified: true,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.detail || "Could not whitelist creator.");
        return;
      }
      setInviteEmail("");
      setInviteName("");
      setInviteHandle("");
      toast.success(data?.message || "Creator enrolled successfully.");
      await loadTopicsDesk(false);
    } catch {
      toast.error("Network error while inviting creator.");
    } finally {
      setInviting(false);
    }
  };

  const handleManageCreator = async (
    creatorId: number,
    patch: { is_verified?: boolean; status?: "active" | "suspended" }
  ) => {
    setBusyCreatorId(creatorId);
    try {
      const res = await topicsFetch(`/api/admin/creators/${creatorId}/manage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.detail || "Could not update creator.");
        return;
      }
      toast.success(data?.message || "Creator status updated.");
      await loadTopicsDesk(false);
    } catch {
      toast.error("Network error updating creator.");
    } finally {
      setBusyCreatorId(null);
    }
  };

  const handleCalculatePool = async (e: React.FormEvent) => {
    e.preventDefault();
    const rev = Number(poolRevenue);
    if (!Number.isFinite(rev) || rev < 0) {
      toast.warning("Valid AdSense net revenue (₹) enter karein.");
      return;
    }

    setCalculatingPool(true);
    try {
      const res = await topicsFetch("/api/admin/monetization/calculate-pool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month_key: poolMonth,
          total_adsense_inr: rev,
          notes: "Finalized monthly AdSense 70% creator pool",
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.detail || "Pool calculation failed.");
        return;
      }
      toast.success(
        `${data.month_key} computed: Effective RPM ₹${data.effective_rpm} across ${data.total_verified_views} verified reads.`
      );
      await loadTopicsDesk(false);
    } catch {
      toast.error("Network error computing 70% pool.");
    } finally {
      setCalculatingPool(false);
    }
  };

  const handleCopyUpi = async (ledgerId: number, upi: string) => {
    try {
      await navigator.clipboard.writeText(upi);
      setCopiedLedgerId(ledgerId);
      setTimeout(() => setCopiedLedgerId(null), 1700);
    } catch {
      toast.error("Could not copy UPI ID.");
    }
  };

  const handleMarkPaid = async (ledgerId: number) => {
    const utr = (utrMap[ledgerId] || "").trim();
    if (utr.length < 6) {
      toast.warning("Valid UTR / Transaction ID (min 6 characters) likhein.");
      return;
    }

    setSettlingLedgerId(ledgerId);
    try {
      const res = await topicsFetch(`/api/admin/payouts/${ledgerId}/mark-paid`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ utr_reference: utr }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.detail || "Could not mark payout as paid.");
        return;
      }
      toast.success(`Payout marked paid with UTR ${utr}.`);
      await loadTopicsDesk(false);
    } catch {
      toast.error("Network error settling payout.");
    } finally {
      setSettlingLedgerId(null);
    }
  };

  const publishedGuidesCount = useMemo(
    () => allGuides.filter((a) => a.status === "published").length,
    [allGuides]
  );

  const totalVerifiedReads = useMemo(
    () => allGuides.reduce((acc, a) => acc + (Number(a.views_count) || 0), 0),
    [allGuides]
  );

  const totalPendingPoolInr = useMemo(
    () =>
      pendingPayouts.reduce(
        (acc, p) => acc + (Number(p.creator_share_70_inr) || 0),
        0
      ),
    [pendingPayouts]
  );

  const filteredGuides = useMemo(() => {
    const q = guideQuery.trim().toLowerCase();
    return allGuides.filter((g) => {
      if (guideStatusFilter !== "all" && g.status !== guideStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.subject_title.toLowerCase().includes(q) ||
        (g.author?.display_name || "").toLowerCase().includes(q) ||
        (g.author?.handle || "").toLowerCase().includes(q)
      );
    });
  }, [allGuides, guideQuery, guideStatusFilter]);

  // Cohesive Obsidian Gray + Teal Theme Tokens
  const cardCls = isDark
    ? "bg-[#14171C] border-[#22252B] text-zinc-100"
    : "bg-white border-[#E4E4E0] text-[#141413]";
  const subtleSurfaceCls = isDark
    ? "bg-[#0D0F12] border-[#22252B]"
    : "bg-[#FAFAF8] border-[#E4E4E0]";
  const headingCls = isDark ? "text-zinc-50" : "text-[#141413]";
  const subTextCls = isDark ? "text-zinc-400" : "text-[#6B6B66]";
  const inputCls = isDark
    ? "bg-[#0D0F12] border-[#262A32] text-zinc-100 placeholder:text-zinc-500 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
    : "bg-[#FAFAF8] border-[#E4E4E0] text-[#141413] placeholder:text-[#9A9A93] focus:border-[#00796B] focus:bg-white focus:ring-2 focus:ring-teal-600/10";
  const dividerCls = isDark ? "divide-[#22252B]" : "divide-[#EFEFEC]";
  const shimmerCls = isDark ? "bs-shimmer-dark" : "bs-shimmer-light";

  return (
    <div className="space-y-5 bs-fade-up">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className={`text-xl md:text-2xl font-bold tracking-tight ${headingCls}`}>
            BodhSetu Topics
          </h2>
          <p className={`text-xs sm:text-sm font-medium mt-0.5 ${subTextCls}`}>
            Editorial review queue, community study guides, creators &amp; 70% AdSense UPI payouts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadTopicsDesk(true)}
            disabled={loading}
            className={`bs-press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
              justSynced
                ? isDark
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
                : isDark
                ? "bg-[#14171C] hover:bg-[#1B1F26] border-[#22252B] text-zinc-200"
                : "bg-white hover:bg-[#F2F2EE] border-[#E4E4E0] text-[#141413]"
            }`}
          >
            {justSynced ? (
              <>
                <Check size={14} weight="bold" className="bs-pop-tick" />
                <span>Synced</span>
              </>
            ) : (
              <>
                <ArrowsClockwise
                  size={14}
                  weight="bold"
                  className={loading ? "animate-spin" : ""}
                />
                <span>Sync</span>
              </>
            )}
          </button>

          <a
            href="/topics"
            target="_blank"
            rel="noopener noreferrer"
            className={`group bs-press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
              isDark
                ? "bg-[#14171C] hover:bg-[#1B1F26] border-[#22252B] text-zinc-200"
                : "bg-white hover:bg-[#F2F2EE] border-[#E4E4E0] text-[#141413]"
            }`}
          >
            <span>Open Topics Site</span>
            <ArrowUpRight
              size={13}
              weight="bold"
              className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </a>

          <a
            href="/topics/creator-studio"
            target="_blank"
            rel="noopener noreferrer"
            className="bs-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold"
          >
            <Plus size={14} weight="bold" />
            <span>New Guide</span>
          </a>
        </div>
      </div>

      {/* Auth Compatibility Notice */}
      {authNotice && (
        <div
          className={`bs-fade-up rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
            isDark
              ? "bg-amber-500/10 border-amber-500/25 text-amber-200"
              : "bg-amber-50 border-amber-200 text-amber-950"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <WarningCircle
              size={18}
              weight="duotone"
              className="shrink-0 mt-0.5 text-amber-500"
            />
            <p className="leading-relaxed font-medium">{authNotice}</p>
          </div>
          <a
            href="/topics/creator-studio"
            target="_blank"
            rel="noopener noreferrer"
            className="bs-press inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold shrink-0"
          >
            <span>Open Creator Studio</span>
            <ArrowUpRight size={13} weight="bold" />
          </a>
        </div>
      )}

      {/* 4-Column Hairline KPI Strip with Shimmer Loader */}
      <div
        className={`grid grid-cols-2 xl:grid-cols-4 gap-px rounded-2xl border overflow-hidden ${
          isDark
            ? "bg-[#22252B] border-[#22252B]"
            : "bg-[#E4E4E0] border-[#E4E4E0]"
        }`}
      >
        <button
          type="button"
          onClick={() => setSubTab("queue")}
          className={`bs-press p-4 sm:p-5 text-left cursor-pointer ${
            isDark ? "bg-[#14171C] hover:bg-[#191E26]" : "bg-white hover:bg-[#FAFAF8]"
          }`}
        >
          <p className={`text-xs font-semibold ${subTextCls}`}>Pending Review</p>
          {loading ? (
            <div className={`h-8 w-14 rounded-lg mt-1.5 ${shimmerCls}`} />
          ) : (
            <p
              className={`text-2xl sm:text-3xl font-bold tabular-nums mt-1 ${
                reviewQueue.length > 0
                  ? isDark
                    ? "text-amber-400"
                    : "text-amber-700"
                  : headingCls
              }`}
            >
              {reviewQueue.length}
            </p>
          )}
          <p className={`text-[11px] mt-1.5 ${subTextCls}`}>
            {reviewQueue.length > 0 ? "Needs editorial check" : "Queue is clear"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("guides")}
          className={`bs-press p-4 sm:p-5 text-left cursor-pointer ${
            isDark ? "bg-[#14171C] hover:bg-[#191E26]" : "bg-white hover:bg-[#FAFAF8]"
          }`}
        >
          <p className={`text-xs font-semibold ${subTextCls}`}>Published Guides</p>
          {loading ? (
            <div className={`h-8 w-16 rounded-lg mt-1.5 ${shimmerCls}`} />
          ) : (
            <p className={`text-2xl sm:text-3xl font-bold tabular-nums mt-1 ${headingCls}`}>
              {publishedGuidesCount}
            </p>
          )}
          <p className={`text-[11px] mt-1.5 ${subTextCls}`}>
            {allGuides.length} total guides across units
          </p>
        </button>

        <div className={`p-4 sm:p-5 ${isDark ? "bg-[#14171C]" : "bg-white"}`}>
          <p className={`text-xs font-semibold ${subTextCls}`}>Verified Reads</p>
          {loading ? (
            <div className={`h-8 w-20 rounded-lg mt-1.5 ${shimmerCls}`} />
          ) : (
            <p className={`text-2xl sm:text-3xl font-bold tabular-nums mt-1 ${headingCls}`}>
              {totalVerifiedReads.toLocaleString("en-IN")}
            </p>
          )}
          <p className={`text-[11px] mt-1.5 ${isDark ? "text-teal-400" : "text-[#00796B]"}`}>
            {creators.length} enrolled educators
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSubTab("payouts")}
          className={`bs-press p-4 sm:p-5 text-left cursor-pointer ${
            isDark ? "bg-[#14171C] hover:bg-[#191E26]" : "bg-white hover:bg-[#FAFAF8]"
          }`}
        >
          <p className={`text-xs font-semibold ${subTextCls}`}>Pending 70% Pool</p>
          {loading ? (
            <div className={`h-8 w-24 rounded-lg mt-1.5 ${shimmerCls}`} />
          ) : (
            <p
              className={`text-2xl sm:text-3xl font-bold tabular-nums mt-1 ${
                isDark ? "text-emerald-400" : "text-emerald-700"
              }`}
            >
              ₹{totalPendingPoolInr.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
          )}
          <p className={`text-[11px] mt-1.5 ${subTextCls}`}>
            {pendingPayouts.length} UPI settlement{pendingPayouts.length === 1 ? "" : "s"}
          </p>
        </button>
      </div>

      {/* 4-Tab Horizontal Sub-Navigation */}
      <div
        className={`flex items-center gap-1 overflow-x-auto border-b [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          isDark ? "border-[#22252B]" : "border-[#E4E4E0]"
        }`}
      >
        {(
          [
            {
              id: "queue",
              label: "Review Queue",
              count: reviewQueue.length,
              amber: reviewQueue.length > 0,
            },
            { id: "guides", label: "All Guides", count: allGuides.length },
            { id: "creators", label: "Creators", count: creators.length },
            { id: "payouts", label: "AdSense & UPI", count: pendingPayouts.length },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`bs-press relative inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold whitespace-nowrap cursor-pointer border-b-2 -mb-px ${
                active
                  ? isDark
                    ? "border-teal-400 text-zinc-50"
                    : "border-[#00796B] text-[#141413]"
                  : isDark
                  ? "border-transparent text-zinc-400 hover:text-zinc-200"
                  : "border-transparent text-[#6B6B66] hover:text-[#141413]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums transition-colors ${
                  "amber" in tab && tab.amber
                    ? isDark
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-amber-100 text-amber-900"
                    : active
                    ? isDark
                      ? "bg-teal-500/20 text-teal-300"
                      : "bg-teal-50 text-[#00796B]"
                    : isDark
                    ? "bg-zinc-800 text-zinc-400"
                    : "bg-[#EFEFEC] text-[#6B6B66]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ===================== SUB-TAB 1: REVIEW QUEUE + QUICK INSPECT ===================== */}
      {subTab === "queue" && (
        <div
          key="subtab-queue"
          className="bs-fade-up grid grid-cols-1 xl:grid-cols-12 gap-5 items-start"
        >
          {/* Left Column: Pending Submissions */}
          <div className={`xl:col-span-7 rounded-2xl border overflow-hidden ${cardCls}`}>
            <div
              className={`px-5 py-3.5 border-b flex items-center justify-between ${
                isDark ? "border-[#22252B]" : "border-[#EFEFEC]"
              }`}
            >
              <h3 className={`text-sm font-bold ${headingCls}`}>
                Pending Submissions ({reviewQueue.length})
              </h3>
              <span className={`text-[11px] ${subTextCls}`}>
                Click any guide to inspect
              </span>
            </div>

            {loading ? (
              <div className="p-4 sm:px-5 space-y-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`rounded-xl border p-4 space-y-2.5 ${subtleSurfaceCls}`}
                  >
                    <div className={`h-4 w-2/3 rounded ${shimmerCls}`} />
                    <div className={`h-3 w-1/2 rounded ${shimmerCls}`} />
                    <div className="flex gap-2 pt-1">
                      <div className={`h-5 w-20 rounded-md ${shimmerCls}`} />
                      <div className={`h-5 w-24 rounded-md ${shimmerCls}`} />
                    </div>
                  </div>
                ))}
              </div>
            ) : reviewQueue.length === 0 ? (
              <div className="p-10 text-center">
                <CheckCircle
                  size={28}
                  weight="duotone"
                  className="mx-auto text-emerald-500 mb-2"
                />
                <p className={`text-sm font-semibold ${headingCls}`}>
                  All caught up
                </p>
                <p className={`text-xs mt-1 ${subTextCls}`}>
                  No pending creator study guides waiting for editorial approval.
                </p>
              </div>
            ) : (
              <div className={`divide-y ${dividerCls}`}>
                {reviewQueue.map((item) => {
                  const isSelected = selectedGuide?.id === item.id;
                  const isPublishingThis = reviewBusy && reviewBusyId === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleInspectGuide(item)}
                      className={`relative p-4 sm:px-5 transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? isDark
                            ? "bg-teal-500/10"
                            : "bg-teal-50/55"
                          : isDark
                          ? "hover:bg-[#191D24]"
                          : "hover:bg-[#FAFAF8]"
                      }`}
                    >
                      {/* Active Left Indicator Rail */}
                      <span
                        aria-hidden="true"
                        className={`absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full transition-all duration-200 ${
                          isSelected
                            ? "bg-teal-500 opacity-100"
                            : "bg-transparent opacity-0"
                        }`}
                      />

                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className={`text-sm font-bold leading-snug ${headingCls}`}>
                            {item.title}
                          </h4>
                          <p className={`text-xs mt-1 ${subTextCls}`}>
                            Unit {item.unit_number} · {item.subject_title} · by{" "}
                            <span className={`font-semibold ${headingCls}`}>
                              {item.author?.display_name || "Creator"}
                            </span>
                            {item.author?.handle && (
                              <span className="font-mono"> (@{item.author.handle})</span>
                            )}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getStatusBadgeCls(
                                item.status,
                                isDark
                              )}`}
                            >
                              {formatStatusLabel(item.status)}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                                isDark
                                  ? "bg-[#0D0F12] border-[#262A32] text-zinc-300"
                                  : "bg-[#F7F7F5] border-[#E4E4E0] text-[#52524E]"
                              }`}
                            >
                              {item.difficulty} · {item.reading_time_mins} min
                            </span>
                          </div>
                        </div>

                        <div
                          className="flex flex-wrap items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <a
                            href="/topics/creator-studio"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`bs-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
                              isDark
                                ? "bg-[#0D0F12] hover:bg-[#1D2129] border-[#262A32] text-zinc-200"
                                : "bg-white hover:bg-[#F2F2EE] border-[#E4E4E0] text-[#141413]"
                            }`}
                          >
                            <PencilSimple size={12} weight="bold" />
                            Edit in Tiptap
                          </a>
                          <button
                            type="button"
                            disabled={reviewBusy}
                            onClick={() => handleReviewDecision(item.id, "approve")}
                            className="bs-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00796B] hover:bg-[#00695C] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {isPublishingThis ? (
                              <ArrowsClockwise size={12} weight="bold" className="animate-spin" />
                            ) : (
                              <Check size={12} weight="bold" />
                            )}
                            {isPublishingThis ? "Publishing..." : "Publish"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Quick Inspect & Editorial Decision */}
          <div className={`xl:col-span-5 rounded-2xl border overflow-hidden xl:sticky xl:top-20 ${cardCls}`}>
            <div
              className={`px-5 py-3.5 border-b flex items-center justify-between ${
                isDark ? "border-[#22252B]" : "border-[#EFEFEC]"
              }`}
            >
              <h3 className={`text-sm font-bold ${headingCls}`}>
                Quick Inspect &amp; Decision
              </h3>
              {selectedGuide && (
                <button
                  type="button"
                  onClick={() => setSelectedGuide(null)}
                  aria-label="Clear selection"
                  className={`bs-press p-1 rounded-lg cursor-pointer ${subTextCls}`}
                >
                  <X size={14} weight="bold" />
                </button>
              )}
            </div>

            {selectedGuide ? (
              <div key={selectedGuide.id} className="bs-fade-up p-5 space-y-4">
                <div>
                  <h4 className={`text-sm font-bold leading-snug ${headingCls}`}>
                    {selectedGuide.title}
                  </h4>
                  <p className={`text-xs mt-1 ${subTextCls}`}>
                    {selectedGuide.subject_title} · Unit {selectedGuide.unit_number} · by{" "}
                    {selectedGuide.author?.handle
                      ? `@${selectedGuide.author.handle}`
                      : selectedGuide.author?.display_name || "Creator"}
                  </p>
                </div>

                {/* Live Content Preview Box */}
                <div
                  className={`rounded-xl border p-4 max-h-72 overflow-y-auto ${subtleSurfaceCls}`}
                >
                  {inspectLoading ? (
                    <div className="space-y-2.5">
                      <div className={`h-4 w-3/4 rounded ${shimmerCls}`} />
                      <div className={`h-3 w-full rounded ${shimmerCls}`} />
                      <div className={`h-3 w-5/6 rounded ${shimmerCls}`} />
                      <div className={`h-14 w-full rounded-lg mt-2 ${shimmerCls}`} />
                    </div>
                  ) : selectedGuide.content_json ? (
                    renderTiptapPreview(selectedGuide.content_json, "inspect", isDark)
                  ) : (
                    <p className={`text-xs leading-relaxed ${subTextCls}`}>
                      {selectedGuide.summary ||
                        "Click Edit in Tiptap to inspect the complete rich-text document."}
                    </p>
                  )}
                </div>

                {/* Feedback / Note Input */}
                <div>
                  <label className={`block text-[11px] font-semibold mb-1.5 ${subTextCls}`}>
                    Review Note / Feedback (Required for Changes or Reject)
                  </label>
                  <textarea
                    rows={2}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Write short feedback for the creator..."
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none resize-none transition ${inputCls}`}
                  />
                </div>

                {/* Decision Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={reviewBusy}
                    onClick={() => handleReviewDecision(selectedGuide.id, "reject")}
                    className={`bs-press px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                      isDark
                        ? "bg-red-500/15 border-red-500/30 text-red-300 hover:bg-red-600 hover:text-white"
                        : "bg-red-50 border-red-200 text-red-700 hover:bg-red-600 hover:text-white"
                    }`}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={reviewBusy}
                    onClick={() =>
                      handleReviewDecision(selectedGuide.id, "changes_requested")
                    }
                    className={`bs-press px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                      isDark
                        ? "bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-600 hover:text-white"
                        : "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-600 hover:text-white"
                    }`}
                  >
                    Request Changes
                  </button>
                  <button
                    type="button"
                    disabled={reviewBusy}
                    onClick={() => handleReviewDecision(selectedGuide.id, "approve")}
                    className="bs-press flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {reviewBusy && reviewBusyId === selectedGuide.id ? (
                      <ArrowsClockwise size={14} weight="bold" className="animate-spin" />
                    ) : (
                      <CheckCircle size={14} weight="bold" />
                    )}
                    <span>Approve &amp; Publish Live</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-10 text-center">
                <BookOpen
                  size={24}
                  weight="duotone"
                  className={`mx-auto mb-2 ${subTextCls}`}
                />
                <p className={`text-xs font-medium ${subTextCls}`}>
                  Select any guide from the queue to inspect its content and publish or request
                  changes.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== SUB-TAB 2: ALL GUIDES MANAGER ===================== */}
      {subTab === "guides" && (
        <div
          key="subtab-guides"
          className={`bs-fade-up rounded-2xl border overflow-hidden ${cardCls}`}
        >
          <div
            className={`p-4 sm:px-5 border-b space-y-3 ${
              isDark ? "border-[#22252B]" : "border-[#EFEFEC]"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className={`text-sm font-bold ${headingCls}`}>
                All Platform Guides ({filteredGuides.length})
              </h3>
              <div className="relative w-full sm:w-72">
                <MagnifyingGlass
                  size={14}
                  weight="bold"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  type="text"
                  value={guideQuery}
                  onChange={(e) => setGuideQuery(e.target.value)}
                  placeholder="Search title, subject, or @handle..."
                  className={`w-full rounded-xl border pl-8 pr-3 py-2 text-xs font-medium outline-none transition ${inputCls}`}
                />
              </div>
            </div>

            <div className="flex flex-nowrap overflow-x-auto gap-1.5 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setGuideStatusFilter(f.id)}
                  className={`bs-press px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    guideStatusFilter === f.id
                      ? "bg-[#00796B] text-white"
                      : isDark
                      ? "bg-[#0D0F12] text-zinc-400 hover:text-zinc-200 border border-[#22252B]"
                      : "bg-[#F7F7F5] text-[#52524E] hover:text-[#141413] border border-[#E4E4E0]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredGuides.length === 0 ? (
            <div className="p-10 text-center">
              <FileText size={24} weight="duotone" className={`mx-auto mb-2 ${subTextCls}`} />
              <p className={`text-xs font-medium ${subTextCls}`}>
                No guides match the selected filter.
              </p>
            </div>
          ) : (
            <div className={`divide-y ${dividerCls}`}>
              {filteredGuides.map((g) => {
                const isBusy = busyGuideId === g.id;
                const confirmingDelete = confirmDeleteGuideId === g.id;
                return (
                  <div
                    key={g.id}
                    className={`p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors duration-150 ${
                      isDark ? "hover:bg-[#181C22]" : "hover:bg-[#FAFAF8]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getStatusBadgeCls(
                            g.status,
                            isDark
                          )}`}
                        >
                          {formatStatusLabel(g.status)}
                        </span>
                        <span className={`text-[11px] font-medium ${subTextCls}`}>
                          {g.subject_title} · Unit {g.unit_number}
                        </span>
                      </div>
                      <h4 className={`text-sm font-bold mt-1 line-clamp-1 ${headingCls}`}>
                        {g.title}
                      </h4>
                      <div
                        className={`mt-1 flex flex-wrap items-center gap-3 text-[11px] tabular-nums ${subTextCls}`}
                      >
                        <span>
                          by{" "}
                          <strong className={headingCls}>
                            {g.author?.display_name || "Creator"}
                          </strong>
                          {g.author?.handle ? ` (@${g.author.handle})` : ""}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye size={12} weight="bold" />
                          {g.views_count.toLocaleString("en-IN")} reads
                        </span>
                        <span>{g.helpful_count} helpful</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {g.status === "published" && (
                        <a
                          href={`/topics/guide/${g.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`group bs-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
                            isDark
                              ? "bg-[#0D0F12] hover:bg-[#1D2129] border-[#262A32] text-zinc-200"
                              : "bg-white hover:bg-[#F2F2EE] border-[#E4E4E0] text-[#141413]"
                          }`}
                        >
                          <span>Live</span>
                          <ArrowUpRight
                            size={12}
                            weight="bold"
                            className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSubTab("queue");
                          handleInspectGuide(g);
                        }}
                        className={`bs-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          isDark
                            ? "bg-[#0D0F12] hover:bg-[#1D2129] border-[#262A32] text-zinc-200"
                            : "bg-[#FAFAF8] hover:bg-[#EFEFEC] border-[#E4E4E0] text-[#141413]"
                        }`}
                      >
                        Inspect
                      </button>

                      {g.status === "published" ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleChangeGuideStatus(g.id, "draft")}
                          className={`bs-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                            isDark
                              ? "bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-600 hover:text-white"
                              : "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-600 hover:text-white"
                          }`}
                        >
                          <EyeSlash size={12} weight="bold" />
                          Unpublish
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleChangeGuideStatus(g.id, "published")}
                          className="bs-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00796B] hover:bg-[#00695C] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <Globe size={12} weight="bold" />
                          Publish
                        </button>
                      )}

                      {confirmingDelete ? (
                        <div className="bs-fade-up inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteGuide(g.id)}
                            className="bs-press px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteGuideId(null)}
                            className={`bs-press px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                              isDark
                                ? "bg-[#0D0F12] border-[#262A32] text-zinc-300"
                                : "bg-white border-[#E4E4E0] text-[#52524E]"
                            }`}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteGuideId(g.id)}
                          aria-label="Delete guide"
                          className={`bs-press inline-flex items-center justify-center p-1.5 rounded-lg border cursor-pointer disabled:opacity-50 ${
                            isDark
                              ? "bg-red-500/15 border-red-500/30 text-red-300 hover:bg-red-600 hover:text-white"
                              : "bg-red-50 border-red-200 text-red-700 hover:bg-red-600 hover:text-white"
                          }`}
                        >
                          <Trash size={13} weight="bold" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== SUB-TAB 3: CREATORS MANAGER ===================== */}
      {subTab === "creators" && (
        <div key="subtab-creators" className="bs-fade-up space-y-5">
          <form
            onSubmit={handleInviteCreator}
            className={`rounded-2xl border p-5 space-y-3.5 ${cardCls}`}
          >
            <div className="flex items-center gap-2">
              <Users size={17} weight="duotone" className="text-teal-500" />
              <h3 className={`text-sm font-bold ${headingCls}`}>
                Whitelist / Enroll Educator
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="educator@gmail.com"
                className={`rounded-xl border px-3 py-2 text-xs font-medium outline-none transition ${inputCls}`}
              />
              <input
                required
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Full Display Name"
                className={`rounded-xl border px-3 py-2 text-xs font-medium outline-none transition ${inputCls}`}
              />
              <input
                type="text"
                value={inviteHandle}
                onChange={(e) =>
                  setInviteHandle(
                    e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")
                  )
                }
                placeholder="handle (optional)"
                className={`rounded-xl border px-3 py-2 text-xs font-mono outline-none transition ${inputCls}`}
              />
            </div>
            <button
              type="submit"
              disabled={inviting}
              className="bs-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {inviting ? (
                <ArrowsClockwise size={13} weight="bold" className="animate-spin" />
              ) : (
                <Plus size={13} weight="bold" />
              )}
              {inviting ? "Enrolling..." : "Whitelist Creator"}
            </button>
          </form>

          <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
            <div
              className={`px-5 py-3.5 border-b ${
                isDark ? "border-[#22252B]" : "border-[#EFEFEC]"
              }`}
            >
              <h3 className={`text-sm font-bold ${headingCls}`}>
                Enrolled Creators ({creators.length})
              </h3>
            </div>

            {creators.length === 0 ? (
              <p className={`p-8 text-center text-xs ${subTextCls}`}>
                No creators enrolled yet.
              </p>
            ) : (
              <div className={`divide-y ${dividerCls}`}>
                {creators.map((c) => {
                  const busy = busyCreatorId === c.id;
                  const safeHandle = SAFE_HANDLE_RE.test(c.handle) ? c.handle : null;
                  return (
                    <div
                      key={c.id}
                      className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-150 ${
                        isDark ? "hover:bg-[#181C22]" : "hover:bg-[#FAFAF8]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-sm font-bold ${headingCls}`}>
                            {c.display_name}
                          </span>
                          {safeHandle && (
                            <a
                              href={`/topics/creator/${safeHandle}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`font-mono text-xs font-semibold hover:underline ${
                                isDark ? "text-teal-400" : "text-[#00796B]"
                              }`}
                            >
                              @{safeHandle}
                            </a>
                          )}
                          {c.is_verified && (
                            <CheckCircle
                              size={14}
                              weight="fill"
                              className="text-emerald-500"
                            />
                          )}
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getStatusBadgeCls(
                              c.status,
                              isDark
                            )}`}
                          >
                            {formatStatusLabel(c.status)}
                          </span>
                        </div>
                        <div
                          className={`mt-1 flex flex-wrap items-center gap-3 text-[11px] tabular-nums ${subTextCls}`}
                        >
                          <span>{c.email}</span>
                          <span>
                            {(c.profile_visits ?? 0).toLocaleString("en-IN")} profile visits
                          </span>
                          <span>
                            UPI: {c.upi_configured ? c.upi_masked : "Not configured"}
                          </span>
                          {c.in_48h_hold && (
                            <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                              <Clock size={12} weight="bold" />
                              48h Hold
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleManageCreator(c.id, {
                              is_verified: !c.is_verified,
                            })
                          }
                          className={`bs-press px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                            isDark
                              ? "bg-[#0D0F12] hover:bg-[#1D2129] border-[#262A32] text-zinc-200"
                              : "bg-[#FAFAF8] hover:bg-[#EFEFEC] border-[#E4E4E0] text-[#141413]"
                          }`}
                        >
                          {c.is_verified ? "Remove Badge" : "Verify"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleManageCreator(c.id, {
                              status: c.status === "suspended" ? "active" : "suspended",
                            })
                          }
                          className={`bs-press px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                            c.status === "suspended"
                              ? isDark
                                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                                : "bg-emerald-50 border-emerald-200 text-emerald-800"
                              : isDark
                              ? "bg-red-500/15 border-red-500/30 text-red-300 hover:bg-red-600 hover:text-white"
                              : "bg-red-50 border-red-200 text-red-700 hover:bg-red-600 hover:text-white"
                          }`}
                        >
                          {c.status === "suspended" ? "Reactivate" : "Suspend"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== SUB-TAB 4: ADSENSE 70% POOL & UPI PAYOUTS ===================== */}
      {subTab === "payouts" && (
        <div key="subtab-payouts" className="bs-fade-up space-y-5">
          <form
            onSubmit={handleCalculatePool}
            className={`rounded-2xl border p-5 space-y-3.5 ${cardCls}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className={`text-sm font-bold flex items-center gap-2 ${headingCls}`}>
                  <Wallet size={17} weight="duotone" className="text-emerald-500" />
                  Month-End 70% AdSense Pool Calculator
                </h3>
                <p className={`text-xs mt-0.5 ${subTextCls}`}>
                  Enter finalized AdSense net revenue for the month to distribute 70% across
                  verified human reads.
                </p>
              </div>
              <LockSimple size={16} weight="duotone" className={subTextCls} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                type="month"
                value={poolMonth}
                onChange={(e) => setPoolMonth(e.target.value)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold outline-none transition ${inputCls}`}
              />
              <input
                required
                type="number"
                min={0}
                step="0.01"
                value={poolRevenue}
                onChange={(e) => setPoolRevenue(e.target.value)}
                placeholder="Final AdSense Net Revenue (₹)"
                className={`sm:col-span-2 rounded-xl border px-3 py-2 text-xs font-semibold outline-none transition ${inputCls}`}
              />
            </div>

            <button
              type="submit"
              disabled={calculatingPool}
              className="bs-press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {calculatingPool ? (
                <ArrowsClockwise size={14} weight="bold" className="animate-spin" />
              ) : (
                <ShieldCheck size={14} weight="bold" />
              )}
              {calculatingPool ? "Computing..." : "Compute 70% Creator Shares"}
            </button>
          </form>

          <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
            <div
              className={`px-5 py-3.5 border-b ${
                isDark ? "border-[#22252B]" : "border-[#EFEFEC]"
              }`}
            >
              <h3 className={`text-sm font-bold ${headingCls}`}>
                Pending UPI Settlements ({pendingPayouts.length})
              </h3>
            </div>

            {pendingPayouts.length === 0 ? (
              <p className={`p-8 text-center text-xs ${subTextCls}`}>
                No pending UPI settlements right now.
              </p>
            ) : (
              <div className={`divide-y ${dividerCls}`}>
                {pendingPayouts.map((p) => {
                  const isCopied = copiedLedgerId === p.ledger_id;
                  return (
                    <div key={p.ledger_id} className="p-4 sm:px-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className={`text-sm font-bold ${headingCls}`}>
                            {p.creator_name}
                          </span>{" "}
                          <span className={`text-xs ${subTextCls}`}>
                            (@{p.creator_handle} · {p.month_key})
                          </span>
                          <p className={`text-[11px] mt-0.5 tabular-nums ${subTextCls}`}>
                            {p.verified_views.toLocaleString("en-IN")} verified reads · Account:{" "}
                            {p.account_holder_name || "—"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p
                            className={`text-base font-bold tabular-nums ${
                              isDark ? "text-emerald-400" : "text-emerald-700"
                            }`}
                          >
                            ₹{p.creator_share_70_inr.toFixed(2)}
                          </p>
                          <span
                            className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getStatusBadgeCls(
                              p.status,
                              isDark
                            )}`}
                          >
                            {formatStatusLabel(p.status)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {p.upi_id ? (
                          <button
                            type="button"
                            onClick={() => handleCopyUpi(p.ledger_id, p.upi_id!)}
                            className={`bs-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs font-semibold cursor-pointer ${
                              isCopied
                                ? isDark
                                  ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                                  : "bg-emerald-50 border-emerald-300 text-emerald-800"
                                : subtleSurfaceCls
                            }`}
                          >
                            <span>{isCopied ? "Copied!" : p.upi_id}</span>
                            {isCopied ? (
                              <Check
                                size={13}
                                weight="bold"
                                className="text-emerald-500 bs-pop-tick"
                              />
                            ) : (
                              <Copy size={13} weight="bold" className={subTextCls} />
                            )}
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-amber-500">
                            {p.in_48h_hold
                              ? "Blocked by 48-hour UPI security hold"
                              : "UPI ID not configured"}
                          </span>
                        )}

                        {!p.in_48h_hold && p.upi_id && (
                          <div className="flex flex-1 min-w-[220px] items-center gap-2">
                            <input
                              type="text"
                              value={utrMap[p.ledger_id] || ""}
                              onChange={(e) =>
                                setUtrMap((prev) => ({
                                  ...prev,
                                  [p.ledger_id]: e.target.value,
                                }))
                              }
                              placeholder="Enter UPI UTR / Transaction ID"
                              className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-mono outline-none transition ${inputCls}`}
                            />
                            <button
                              type="button"
                              disabled={settlingLedgerId === p.ledger_id}
                              onClick={() => handleMarkPaid(p.ledger_id)}
                              className="bs-press px-3.5 py-1.5 rounded-lg bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0"
                            >
                              {settlingLedgerId === p.ledger_id ? "Saving..." : "Mark Paid"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}