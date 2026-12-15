"use client";

import React, { useState, useEffect, useCallback } from "react";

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

  // Invite Form State (No password field!)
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
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadData = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${adminToken}` };
      const [mRes, iRes] = await Promise.all([
        fetch(`${apiBase}/api/admin/members`, { headers }),
        fetch(`${apiBase}/api/admin/invites`, { headers }),
      ]);
      const [mData, iData] = await Promise.all([
        mRes.json().catch(() => []),
        iRes.json().catch(() => []),
      ]);
      if (mRes.ok && Array.isArray(mData)) setMembers(mData);
      if (iRes.ok && Array.isArray(iData)) setInvites(iData);
    } catch {
      setStatusMsg({ type: "err", text: "Team data load nahi ho paya. Dobara try karein." });
    } finally {
      setLoading(false);
    }
  }, [apiBase, adminToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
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
      const data = await res.json();
      if (res.ok && data?.invite_url) {
        setGeneratedLink({
          url: data.invite_url,
          label: data.label || "PYQ Invite",
          expires_at: data.expires_at || "",
        });
        setInviteLabel("");
        setInviteEmail("");
        setStatusMsg({
          type: "ok",
          text: "One-Time Invite Link ready hai! Niche se copy ya WhatsApp par bhej dein.",
        });
        await loadData();
      } else {
        setStatusMsg({ type: "err", text: data.detail || data.error || "Invite link nahi ban paya." });
      }
    } catch {
      setStatusMsg({ type: "err", text: "Server error. Dobara try karein." });
    } finally {
      setCreating(false);
    }
  };

  const handleCopyLink = async () => {
    if (!generatedLink?.url) return;
    try {
      await navigator.clipboard.writeText(generatedLink.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      prompt("Copy this invite link:", generatedLink.url);
    }
  };

  const handleShareWhatsApp = () => {
    if (!generatedLink?.url) return;
    const msg = `BodhSetu PYQ Team Invite 📝\n\nIs link par click karke apna Name, Gmail aur naya password set karein (sirf PYQ upload access):\n${generatedLink.url}\n\nNote: Ye single-use link hai (valid till ${generatedLink.expires_at}).`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  const handleRevokeInvite = async (invite: TeamInviteItem) => {
    if (!confirm(`"${invite.label}" ka invite link cancel/delete karein?`)) return;
    setBusyId(`inv-${invite.id}`);
    try {
      const res = await fetch(`${apiBase}/api/admin/invites/${invite.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) await loadData();
      else alert("Revoke failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (member: TeamMemberItem) => {
    const action = member.is_active ? "BLOCK" : "UNBLOCK";
    if (!confirm(`${member.name} (${member.email}) ko ${action} karein?`)) return;
    setBusyId(`mem-${member.id}`);
    try {
      const res = await fetch(`${apiBase}/api/admin/members/${member.id}/toggle`, {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) await loadData();
      else alert("Status update failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteMember = async (member: TeamMemberItem) => {
    if (
      !confirm(
        `${member.name} (${member.email}) ko permanently remove karein? Unke upload kiye hue PYQs safe rahenge.`
      )
    ) {
      return;
    }
    setBusyId(`mem-${member.id}`);
    try {
      const res = await fetch(`${apiBase}/api/admin/members/${member.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) await loadData();
      else alert("Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const pendingInvitesCount = invites.filter((i) => i.status === "pending").length;

  return (
    <div className="space-y-6">
      {/* Security Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-xs text-blue-900 space-y-1">
        <p className="font-extrabold text-sm text-[#0A1944]">
          🔗 Secure Invite-Only PYQ Team (Zero Password Sharing)
        </p>
        <p>
          <strong>Kaise kaam karta hai:</strong> Niche se <strong>One-Time Invite Link</strong> banayein aur
          WhatsApp/Email par bhejein. Member khud us link par apna Gmail aur naya password set karega —
          accept hote hi link automatically expire ho jayega aur unki poori detail niche table mein dikhegi.
        </p>
        <p>
          <strong>Strict Lock:</strong> Member ko sirf <strong>PYQ Upload &amp; apne PYQ Edit</strong> ka access
          milta hai. Delete, Notes, Books, Users, Revenue, aur Analytics backend par 403 locked hain.
        </p>
      </div>

      {/* Generate Invite Link Card */}
      <form
        onSubmit={handleCreateInvite}
        autoComplete="off"
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <h3 className="text-base font-extrabold text-[#0A1944]">
          ✉️ Invite New PYQ Uploader Member
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Member Name / Note
            </label>
            <input
              type="text"
              required
              name="invite_label_field"
              autoComplete="off"
              value={inviteLabel}
              onChange={(e) => setInviteLabel(e.target.value)}
              placeholder="e.g. Rahul - CSE PYQ"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Lock to Gmail (Optional — Recommended)
            </label>
            <input
              type="email"
              name="invite_email_field"
              autoComplete="off"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Khali chhodoge toh member khud dalega"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Link Validity</label>
            <select
              value={expiresHours}
              onChange={(e) => setExpiresHours(e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-bold bg-white outline-none focus:border-blue-500"
            >
              <option value="24">24 Hours</option>
              <option value="48">48 Hours (Recommended)</option>
              <option value="168">7 Days</option>
            </select>
          </div>
        </div>

        {statusMsg && (
          <p
            className={`text-xs font-bold px-3 py-2 rounded-xl ${
              statusMsg.type === "ok"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {statusMsg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={creating}
          className="bg-[#1A65F1] hover:bg-blue-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
        >
          {creating ? "Generating Secure Link..." : "🔗 Generate One-Time Invite Link"}
        </button>

        {/* Generated Link Share Box */}
        {generatedLink && (
          <div className="mt-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-emerald-900">
                ✅ Invite Link Ready ({generatedLink.label})
              </p>
              <span className="text-[11px] font-bold text-emerald-700">
                Expires: {generatedLink.expires_at}
              </span>
            </div>

            <div className="bg-white border border-emerald-200 rounded-xl p-2.5 text-xs font-mono text-slate-700 break-all select-all">
              {generatedLink.url}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
              >
                {copied ? "✅ Link Copied!" : "📋 Copy Invite Link"}
              </button>
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-extrabold cursor-pointer"
              >
                💬 Share on WhatsApp
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Active / Joined Team Members Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-extrabold text-[#0A1944]">
            👥 Joined Team Members ({members.length})
          </h3>
          <button
            type="button"
            onClick={loadData}
            className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
          >
            🔄 Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-xs font-semibold text-gray-500 py-6 text-center">Loading members...</p>
        ) : members.length === 0 ? (
          <p className="text-xs font-semibold text-gray-500 py-6 text-center">
            Abhi kisi member ne invite accept nahi kiya hai.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-extrabold text-slate-500 uppercase">
                  <th className="py-2.5 pr-3">Member Details</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">PYQs Uploaded</th>
                  <th className="py-2.5 px-3">Last Login</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3">
                      <p className="font-extrabold text-[#0A1944]">{m.name}</p>
                      <p className="text-[11px] text-slate-600">{m.email}</p>
                      {m.created_at && (
                        <p className="text-[10px] text-slate-400">Joined: {m.created_at}</p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[11px]">
                        PYQ Only
                      </span>
                    </td>
                    <td className="py-3 px-3 font-extrabold text-slate-800">
                      {m.pyq_count} PDFs
                    </td>
                    <td className="py-3 px-3 text-[11px] font-semibold text-slate-600">
                      {m.last_login_at || "Never"}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full font-extrabold text-[11px] ${
                          m.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {m.is_active ? "Active" : "Blocked"}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busyId === `mem-${m.id}`}
                        onClick={() => handleToggleActive(m)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                          m.is_active
                            ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        {m.is_active ? "Block" : "Unblock"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `mem-${m.id}`}
                        onClick={() => handleDeleteMember(m)}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                      >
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
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-extrabold text-[#0A1944] mb-3">
          🔗 Invite Links History ({pendingInvitesCount} Pending)
        </h3>

        {invites.length === 0 ? (
          <p className="text-xs font-semibold text-gray-500 py-4 text-center">
            Abhi koi invite link generate nahi kiya gaya hai.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-extrabold text-slate-500 uppercase">
                  <th className="py-2 pr-3">Label</th>
                  <th className="py-2 px-3">Email / Accepted By</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Expires</th>
                  <th className="py-2 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invites.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-extrabold text-slate-800">
                      {inv.label}
                      <p className="text-[10px] font-semibold text-slate-400">
                        Created: {inv.created_at}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] font-semibold text-slate-600">
                      {inv.used_by_email
                        ? `Joined: ${inv.used_by_email}`
                        : inv.invited_email
                        ? `Locked: ${inv.invited_email}`
                        : "Open single-use link"}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          inv.status === "pending"
                            ? "bg-amber-50 text-amber-700"
                            : inv.status === "used"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-500">{inv.expires_at}</td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === `inv-${inv.id}`}
                        onClick={() => handleRevokeInvite(inv)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                      >
                        {inv.status === "pending" ? "Revoke Link" : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}