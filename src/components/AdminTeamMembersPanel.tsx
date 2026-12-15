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
}

export default function AdminTeamMembersPanel({
  apiBase,
  adminToken,
}: {
  apiBase: string;
  adminToken: string;
}) {
  const [members, setMembers] = useState<TeamMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadMembers = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/members`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setMembers(data);
      }
    } catch {
      setStatusMsg({ type: "err", text: "Members load nahi ho paye. Dobara try karein." });
    } finally {
      setLoading(false);
    }
  }, [apiBase, adminToken]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const generateStrongPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#";
    let pwd = "";
    for (let i = 0; i < 10; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(pwd);
    setShowPass(true);
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!name.trim() || !email.trim() || password.trim().length < 6) {
      setStatusMsg({
        type: "err",
        text: "Valid Name, Email aur kam se kam 6 characters ka Password dalein.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/members`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg({ type: "ok", text: data.message || "Member added successfully!" });
        setName("");
        setEmail("");
        setPassword("");
        await loadMembers();
      } else {
        setStatusMsg({ type: "err", text: data.detail || data.error || "Member add nahi hua." });
      }
    } catch {
      setStatusMsg({ type: "err", text: "Server error. Dobara try karein." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (member: TeamMemberItem) => {
    const action = member.is_active ? "BLOCK" : "UNBLOCK";
    if (!confirm(`${member.name} (${member.email}) ko ${action} karein?`)) return;
    setBusyId(member.id);
    try {
      const res = await fetch(`${apiBase}/api/admin/members/${member.id}/toggle`, {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        await loadMembers();
      } else {
        alert("Status update failed");
      }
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
    setBusyId(member.id);
    try {
      const res = await fetch(`${apiBase}/api/admin/members/${member.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        await loadMembers();
      } else {
        alert("Delete failed");
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Security Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-xs text-blue-900 space-y-1">
        <p className="font-extrabold text-sm text-[#0A1944]">
          🔒 PYQ-Only Team Access (Backend Locked)
        </p>
        <p>
          <strong>Allowed:</strong> Member <code>/admin</code> par apne email-password se login karke sirf{" "}
          <strong>PYQ upload</strong> aur <strong>apne upload kiye PYQ edit</strong> kar sakte hain.
        </p>
        <p>
          <strong>Strictly Blocked:</strong> PYQ Delete, Notes, Books, Users, Premium Controls, Revenue, aur Analytics
          backend par 403 locked hain. <strong>Block</strong> dabate hi unka session turant band ho jayega.
        </p>
      </div>

      {/* Add New Member Form */}
      <form
        onSubmit={handleAddMember}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <h3 className="text-base font-extrabold text-[#0A1944]">
          + Add PYQ Uploader Member
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Member Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Verma"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Login Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="member@gmail.com"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm font-semibold outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-gray-700">Password (min 6 chars)</label>
              <button
                type="button"
                onClick={generateStrongPassword}
                className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Auto-generate
              </button>
            </div>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Strong password"
                className="w-full border border-gray-200 rounded-xl p-2.5 pr-14 text-sm font-semibold outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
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
          disabled={submitting}
          className="bg-[#1A65F1] hover:bg-blue-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
        >
          {submitting ? "Adding Member..." : "+ Add Member (PYQ-Only Access)"}
        </button>
      </form>

      {/* Members List */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-extrabold text-[#0A1944]">
            Team Members ({members.length})
          </h3>
          <button
            type="button"
            onClick={loadMembers}
            className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-xs font-semibold text-gray-500 py-6 text-center">Loading members...</p>
        ) : members.length === 0 ? (
          <p className="text-xs font-semibold text-gray-500 py-6 text-center">
            Abhi koi team member add nahi kiya gaya hai.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-extrabold text-slate-500 uppercase">
                  <th className="py-2.5 pr-3">Member</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">PYQs Uploaded</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3">
                      <p className="font-extrabold text-[#0A1944]">{m.name}</p>
                      <p className="text-[11px] text-slate-500">{m.email}</p>
                      {m.created_at && (
                        <p className="text-[10px] text-slate-400">Added: {m.created_at}</p>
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
                        disabled={busyId === m.id}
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
                        disabled={busyId === m.id}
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
    </div>
  );
}