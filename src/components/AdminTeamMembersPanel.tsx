"use client";

import React, { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  ArrowsClockwise,
  Check,
  CheckCircle,
  Clock,
  Copy,
  LinkSimple,
  LockSimple,
  Prohibit,
  ShareNetwork,
  ShieldCheck,
  Trash,
  UserPlus,
  Users,
  WarningCircle,
  X,
} from "@phosphor-icons/react";

interface TeamMemberItem {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  pyq_count: number;
  created_at: string;
  last_login_at?: string;
}

interface TeamInviteItem {
  id: number;
  label: string;
  invited_email: string;
  used_by_email: string;
  status: "pending" | "used" | "expired" | "revoked";
  created_at: string;
  expires_at: string;
}

type ConfirmAction =
  | { kind: "revoke_invite"; invite: TeamInviteItem }
  | { kind: "toggle_member"; member: TeamMemberItem }
  | { kind: "delete_member"; member: TeamMemberItem };

function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

export default function AdminTeamMembersPanel({
  apiBase,
  adminToken,
}: {
  apiBase: string;
  adminToken: string;
}) {
  const [members, setMembers] = useState<TeamMemberItem[]>([]);
  const [invites, setInvites] = useState<TeamInviteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Invite Form State (No password field)
  const [inviteLabel, setInviteLabel] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [expiresHours, setExpiresHours] = useState("48");
  const [creating, setCreating] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<{
    url: string;
    label: string;
    expires_at: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const loadData = useCallback(
    async (silent = false) => {
      if (!adminToken) return;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const headers = { Authorization: `Bearer ${adminToken}` };
        const [mRes, iRes] = await Promise.all([
          fetch(`${apiBase}/api/admin/members`, { headers, cache: "no-store" }),
          fetch(`${apiBase}/api/admin/invites`, { headers, cache: "no-store" }),
        ]);

        if (mRes.status === 401 || mRes.status === 403 || iRes.status === 401 || iRes.status === 403) {
          setFetchError("Admin session expired. Please sign in again.");
          return;
        }

        const [mData, iData] = await Promise.all([
          mRes.json().catch(() => []),
          iRes.json().catch(() => []),
        ]);
        if (mRes.ok && Array.isArray(mData)) setMembers(mData);
        if (iRes.ok && Array.isArray(iData)) setInvites(iData);
        setFetchError(null);
      } catch {
        setFetchError("Team data load nahi ho paya. Dobara try karein.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiBase, adminToken]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isConfirming) {
        setConfirmAction(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isConfirming]);

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteLabel.trim()) {
      toast.warning("Please enter a member name or note.");
      return;
    }

    setGeneratedLink(null);
    setCopied(false);
    setCreating(true);

    try {
      const res = await fetch(`${apiBase}/api/admin/invites`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          label: inviteLabel.trim(),
          email: inviteEmail.trim().toLowerCase(),
          expires_hours: Number(expiresHours) || 48,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && isSafeHttpUrl(data?.invite_url)) {
        setGeneratedLink({
          url: data.invite_url,
          label: data.label || "PYQ Invite",
          expires_at: data.expires_at || "",
        });
        setInviteLabel("");
        setInviteEmail("");
        toast.success("One-time invite link generated.");
        await loadData(true);
      } else {
        toast.error(data.detail || data.error || "Invite link nahi ban paya.");
      }
    } catch {
      toast.error("Server error. Dobara try karein.");
    } finally {
      setCreating(false);
    }
  };

  const handleCopyLink = async () => {
    if (!generatedLink?.url) return;
    try {
      await navigator.clipboard.writeText(generatedLink.url);
      setCopied(true);
      toast.success("Invite link copied to clipboard.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = generatedLink.url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setCopied(true);
        toast.success("Invite link copied.");
        setTimeout(() => setCopied(false), 2500);
      } catch {
        toast.info("Please select and copy the link manually from the box above.");
      }
    }
  };

  const handleShareWhatsApp = () => {
    if (!generatedLink?.url || !isSafeHttpUrl(generatedLink.url)) return;
    const msg = `BodhSetu PYQ Team Invite\n\nIs link par click karke apna Name, Gmail aur naya password set karein (sirf PYQ upload access):\n${generatedLink.url}\n\nNote: Ye single-use link hai${
      generatedLink.expires_at ? ` (valid till ${generatedLink.expires_at})` : ""
    }.`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction || !adminToken) return;
    setIsConfirming(true);

    try {
      if (confirmAction.kind === "revoke_invite") {
        const { invite } = confirmAction;
        setBusyId(`inv-${invite.id}`);
        const res = await fetch(`${apiBase}/api/admin/invites/${invite.id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
          setConfirmAction(null);
          await loadData(true);
          toast.success(
            invite.status === "pending" ? "Invite link revoked." : "Invite record deleted."
          );
        } else {
          const data = await res.json().catch(() => ({}));
          toast.error(data.detail || data.error || "Revoke failed.");
        }
      } else if (confirmAction.kind === "toggle_member") {
        const { member } = confirmAction;
        setBusyId(`mem-${member.id}`);
        const res = await fetch(`${apiBase}/api/admin/members/${member.id}/toggle`, {
          method: "POST",
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
          setConfirmAction(null);
          await loadData(true);
          toast.success(
            member.is_active
              ? `${member.name} blocked. Access revoked immediately.`
              : `${member.name} unblocked.`
          );
        } else {
          const data = await res.json().catch(() => ({}));
          toast.error(data.detail || data.error || "Status update failed.");
        }
      } else if (confirmAction.kind === "delete_member") {
        const { member } = confirmAction;
        setBusyId(`mem-${member.id}`);
        const res = await fetch(`${apiBase}/api/admin/members/${member.id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
          setConfirmAction(null);
          await loadData(true);
          toast.success(`${member.name} removed. Their uploaded PYQs remain intact.`);
        } else {
          const data = await res.json().catch(() => ({}));
          toast.error(data.detail || data.error || "Delete failed.");
        }
      }
    } catch {
      toast.error("Server error. Please try again.");
    } finally {
      setIsConfirming(false);
      setBusyId(null);
    }
  };

  const pendingInvitesCount = invites.filter((i) => i.status === "pending").length;

  return (
    <div className="space-y-5">
      {/* Compact Role-Lock Info Strip (Dark & Light Mode Safe) */}
      <div className="bg-blue-500/10 border border-blue-500/25 rounded-2xl p-4 text-xs space-y-1.5">
        <div className="flex items-center gap-2 font-bold text-sm text-[#0A1944]">
          <ShieldCheck size={18} weight="duotone" className="text-blue-500 shrink-0" />
          <span>Invite-Only PYQ Team (Zero Password Sharing)</span>
        </div>
        <p className="text-slate-500 leading-relaxed">
          <span className="font-semibold text-[#0A1944]">How it works:</span> Generate a one-time
          invite link below and share it over WhatsApp or Email. The member sets their own Gmail
          and password — the link expires immediately after signup.
        </p>
        <p className="text-slate-500 leading-relaxed flex items-start gap-1.5">
          <LockSimple size={14} weight="duotone" className="text-blue-500 shrink-0 mt-0.5" />
          <span>
            <span className="font-semibold text-[#0A1944]">Role Lock:</span> Members can only upload
            PYQs and edit their own uploads. Delete, Notes, Books, Users, Revenue, and Analytics
            remain locked (HTTP 403).
          </span>
        </p>
      </div>

      {fetchError && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-500 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <WarningCircle size={16} weight="duotone" className="shrink-0" />
            {fetchError}
          </span>
          <button
            type="button"
            onClick={() => loadData(false)}
            className="bg-red-600 text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-red-700 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Generate Invite Link Card */}
      <form
        onSubmit={handleCreateInvite}
        autoComplete="off"
        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-[#0A1944] flex items-center gap-2">
            <UserPlus size={18} weight="duotone" className="text-blue-500" />
            Invite New PYQ Uploader
          </h3>
          <span className="text-[11px] font-semibold text-slate-400">Single-use link</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Member Name / Label
            </label>
            <input
              type="text"
              required
              name="invite_label_field"
              autoComplete="off"
              value={inviteLabel}
              onChange={(e) => setInviteLabel(e.target.value)}
              placeholder="e.g. Rahul - CSE PYQ"
              className="w-full bg-white border border-slate-200/80 rounded-xl px-3 py-2.5 text-sm font-medium outline-none focus:border-blue-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Lock to Gmail (Optional)
            </label>
            <input
              type="email"
              name="invite_email_field"
              autoComplete="off"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Leave blank to let member enter"
              className="w-full bg-white border border-slate-200/80 rounded-xl px-3 py-2.5 text-sm font-medium outline-none focus:border-blue-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Link Validity
            </label>
            <select
              value={expiresHours}
              onChange={(e) => setExpiresHours(e.target.value)}
              className="w-full bg-white border border-slate-200/80 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 transition"
            >
              <option value="24">24 Hours</option>
              <option value="48">48 Hours (Recommended)</option>
              <option value="168">7 Days</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
        >
          <LinkSimple size={15} weight="bold" />
          {creating ? "Generating Secure Link..." : "Generate One-Time Invite Link"}
        </button>

        {/* Generated Link Share Box (Dark & Light Mode Safe) */}
        {generatedLink && (
          <div className="mt-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-emerald-500 inline-flex items-center gap-1.5">
                <CheckCircle size={16} weight="duotone" />
                Invite Link Ready — {generatedLink.label}
              </p>
              {generatedLink.expires_at && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                  <Clock size={12} weight="bold" />
                  Expires: {generatedLink.expires_at}
                </span>
              )}
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-2.5 text-xs font-mono text-slate-600 break-all select-all">
              {generatedLink.url}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5"
              >
                {copied ? (
                  <>
                    <Check size={14} weight="bold" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy size={14} weight="bold" />
                    Copy Invite Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5"
              >
                <ShareNetwork size={14} weight="bold" />
                Share on WhatsApp
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Active / Joined Team Members Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-sm sm:text-base font-bold text-[#0A1944] flex items-center gap-2">
            <Users size={18} weight="duotone" className="text-blue-500" />
            Joined Team Members
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-500/15 text-slate-400 tabular-nums">
              {members.length}
            </span>
          </h3>
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="text-xs font-semibold text-blue-500 hover:text-blue-400 transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <ArrowsClockwise
              size={14}
              weight="bold"
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-blue-600" />
            <p className="text-xs font-medium text-slate-400">Loading members...</p>
          </div>
        ) : members.length === 0 ? (
          <p className="text-xs font-medium text-slate-400 py-8 text-center">
            Abhi kisi member ne invite accept nahi kiya hai.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 pr-3">Member Details</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">PYQs Uploaded</th>
                  <th className="py-2.5 px-3">Last Login</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 text-xs">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/60">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-[#0A1944]">{m.name}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{m.email}</p>
                      {m.created_at && (
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Joined: {m.created_at}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-blue-500/15 text-blue-500 border border-blue-500/20 font-semibold text-[11px]">
                        PYQ Only
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#0A1944] tabular-nums">
                      {m.pyq_count} PDFs
                    </td>
                    <td className="py-3 px-3 text-[11px] font-medium text-slate-500 tabular-nums">
                      {m.last_login_at || "Never"}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-semibold text-[11px] border ${
                          m.is_active
                            ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/25"
                            : "bg-red-500/15 text-red-500 border-red-500/25"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            m.is_active ? "bg-emerald-500" : "bg-red-500"
                          }`}
                        />
                        {m.is_active ? "Active" : "Blocked"}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busyId === `mem-${m.id}`}
                        onClick={() =>
                          setConfirmAction({ kind: "toggle_member", member: m })
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1 ${
                          m.is_active
                            ? "bg-amber-500/15 text-amber-500 hover:bg-amber-500 hover:text-white"
                            : "bg-emerald-500/15 text-emerald-500 hover:bg-emerald-600 hover:text-white"
                        }`}
                      >
                        <Prohibit size={12} weight="bold" />
                        {m.is_active ? "Block" : "Unblock"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `mem-${m.id}`}
                        onClick={() =>
                          setConfirmAction({ kind: "delete_member", member: m })
                        }
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-red-500/15 text-red-500 hover:bg-red-600 hover:text-white transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                      >
                        <Trash size={12} weight="bold" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pending / Past Invite Links Log */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <h3 className="text-sm sm:text-base font-bold text-[#0A1944] flex items-center gap-2">
            <LinkSimple size={18} weight="duotone" className="text-blue-500" />
            Invite Links History
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-500 tabular-nums">
              {pendingInvitesCount} Pending
            </span>
          </h3>
        </div>

        {invites.length === 0 ? (
          <p className="text-xs font-medium text-slate-400 py-6 text-center">
            Abhi koi invite link generate nahi kiya gaya hai.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 pr-3">Label</th>
                  <th className="py-2.5 px-3">Email / Accepted By</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Expires</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {invites.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 pr-3 font-semibold text-[#0A1944]">
                      {inv.label}
                      <p className="text-[10px] font-medium text-slate-400 mt-0.5">
                        Created: {inv.created_at}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] font-medium text-slate-500">
                      {inv.used_by_email
                        ? `Joined: ${inv.used_by_email}`
                        : inv.invited_email
                        ? `Locked: ${inv.invited_email}`
                        : "Open single-use link"}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase border ${
                          inv.status === "pending"
                            ? "bg-amber-500/15 text-amber-500 border-amber-500/25"
                            : inv.status === "used"
                            ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/25"
                            : "bg-slate-500/15 text-slate-400 border-slate-500/20"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                      {inv.expires_at}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === `inv-${inv.id}`}
                        onClick={() =>
                          setConfirmAction({ kind: "revoke_invite", invite: inv })
                        }
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-red-500/15 text-red-500 hover:bg-red-600 hover:text-white transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                      >
                        <Trash size={12} weight="bold" />
                        {inv.status === "pending" ? "Revoke" : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Unified In-App Confirmation Modal */}
      {confirmAction && (
        <div
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => !isConfirming && setConfirmAction(null)}
        >
          <div
            className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xl max-w-sm w-full space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={isConfirming}
              aria-label="Close modal"
              onClick={() => setConfirmAction(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-500/15 text-slate-400 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <X size={16} weight="bold" />
            </button>

            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center ${
                confirmAction.kind === "toggle_member" && !confirmAction.member.is_active
                  ? "bg-emerald-500/15 border-emerald-500/25 text-emerald-500"
                  : confirmAction.kind === "toggle_member"
                  ? "bg-amber-500/15 border-amber-500/25 text-amber-500"
                  : "bg-red-500/15 border-red-500/25 text-red-500"
              }`}
            >
              {confirmAction.kind === "toggle_member" ? (
                <Prohibit size={20} weight="duotone" />
              ) : (
                <Trash size={20} weight="duotone" />
              )}
            </div>

            <div>
              <h3 className="text-base font-bold text-[#0A1944]">
                {confirmAction.kind === "revoke_invite" &&
                  (confirmAction.invite.status === "pending"
                    ? "Revoke invite link?"
                    : "Delete invite record?")}
                {confirmAction.kind === "toggle_member" &&
                  (confirmAction.member.is_active
                    ? "Block team member?"
                    : "Unblock team member?")}
                {confirmAction.kind === "delete_member" && "Remove team member?"}
              </h3>

              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {confirmAction.kind === "revoke_invite" && (
                  <>
                    <span className="font-semibold text-[#0A1944]">
                      {confirmAction.invite.label}
                    </span>{" "}
                    ka invite link cancel/remove ho jayega.
                  </>
                )}
                {confirmAction.kind === "toggle_member" && (
                  <>
                    <span className="font-semibold text-[#0A1944]">
                      {confirmAction.member.name} ({confirmAction.member.email})
                    </span>{" "}
                    {confirmAction.member.is_active
                      ? "ka PYQ console access turant suspend ho jayega."
                      : "ko PYQ console access dobara mil jayega."}
                  </>
                )}
                {confirmAction.kind === "delete_member" && (
                  <>
                    <span className="font-semibold text-[#0A1944]">
                      {confirmAction.member.name} ({confirmAction.member.email})
                    </span>{" "}
                    permanently remove ho jayenge. Unke upload kiye hue PYQs safe rahenge.
                  </>
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isConfirming}
                onClick={() => setConfirmAction(null)}
                className="bg-slate-500/15 hover:bg-slate-500/25 text-slate-500 font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConfirming}
                onClick={executeConfirmedAction}
                className={`py-2.5 rounded-xl text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60 ${
                  confirmAction.kind === "toggle_member" && !confirmAction.member.is_active
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : confirmAction.kind === "toggle_member"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {isConfirming
                  ? "Processing..."
                  : confirmAction.kind === "revoke_invite"
                  ? confirmAction.invite.status === "pending"
                    ? "Revoke"
                    : "Delete"
                  : confirmAction.kind === "toggle_member"
                  ? confirmAction.member.is_active
                    ? "Block"
                    : "Unblock"
                  : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
