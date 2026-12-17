"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

const API_BASE = "https://api.bodhsetu.in";
const ADMIN_TOKEN_KEY = "bodhsetu_admin_token";

function InviteAcceptContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
    const getConsolePath = () => {
    if (typeof window === "undefined") return "/";
    return window.location.pathname.replace(/\/invite\/?$/, "") || "/";
  };

  const token = (searchParams.get("token") || "").trim();

  const [checking, setChecking] = useState(true);
  const [valid, setValid] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [inviteLabel, setInviteLabel] = useState("");
  const [lockedEmail, setLockedEmail] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!token) {
      setVerifyError("Invite token missing hai. Admin se poora invite link maangein.");
      setChecking(false);
      return;
    }

    fetch(`${API_BASE}/api/admin/invite/verify?token=${encodeURIComponent(token)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.valid) {
          setValid(true);
          setInviteLabel(data.label || "");
          setExpiresAt(data.expires_at || "");
          if (data.invited_email) {
            setLockedEmail(data.invited_email);
            setEmail(data.invited_email);
          }
        } else {
          setVerifyError(data?.detail || "Ye invite link invalid ya expire ho chuka hai.");
        }
      })
      .catch(() => {
        setVerifyError("Server se connect nahi ho paya. Thodi der baad refresh karein.");
      })
      .finally(() => setChecking(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (name.trim().length < 2) {
      setSubmitError("Apna poora naam dalein.");
      return;
    }
    if (!email.trim().includes("@")) {
      setSubmitError("Valid Gmail / Email address dalein.");
      return;
    }
    if (password.trim().length < 6) {
      setSubmitError("Password kam se kam 6 characters ka hona chahiye.");
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError("Dono password match nahi kar rahe hain.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/invite/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data?.authenticated && data?.token) {
        localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
        router.push(getConsolePath());
      } else {
        setSubmitError(data?.detail || data?.error || "Account activate nahi ho paya.");
      }
    } catch {
      setSubmitError("Server error. Dobara try karein.");
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#0A1944] flex flex-col items-center justify-center p-4 text-white">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-400 mb-3" />
        <p className="text-sm font-bold text-blue-200">Verifying Invite Link...</p>
      </div>
    );
  }

  if (!valid) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#061133] via-[#0D2159] to-[#08153B] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-7 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-3xl mx-auto">
            ⛔
          </div>
          <h1 className="text-xl font-extrabold text-[#0A1944]">Invite Link Invalid / Expired</h1>
          <p className="text-xs font-semibold text-slate-600">{verifyError}</p>
          <button
            type="button"
            onClick={() =>router.push(getConsolePath())}

            className="w-full bg-[#1A65F1] hover:bg-blue-700 text-white font-extrabold py-3 rounded-xl text-sm cursor-pointer"
          >
            Go to Staff Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#061133] via-[#0D2159] to-[#08153B] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-7 sm:p-8 border border-blue-100">
        <div className="text-center mb-5">
          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-blue-100 p-1.5 overflow-hidden">
            <img src="/icon.png" alt="BodhSetu Logo" className="w-full h-full object-contain" />
          </div>

          <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-extrabold mb-2">
            BodhSetu PYQ Team Invite
          </span>
          <h1 className="text-2xl font-extrabold text-[#0B1B4D]">Join as PYQ Uploader</h1>
          {inviteLabel && (
            <p className="text-xs font-bold text-slate-500 mt-1">Invite: {inviteLabel}</p>
          )}
          {expiresAt && (
            <p className="text-[11px] font-semibold text-amber-600 mt-0.5">
              Valid till: {expiresAt} (Single-use link)
            </p>
          )}
        </div>

        <div className="mb-4 bg-blue-50 border border-blue-200 rounded-xl p-3 text-[11px] font-semibold text-blue-900">
          🔒 Apna Gmail ID aur BodhSetu ke liye ek <strong>naya password</strong> set karein.
          (Apna asli Google/Gmail password yahan na dalein.)
        </div>

        {submitError && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-xs font-bold p-3 rounded-xl">
            ⚠️ {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5" autoComplete="off">
          <div>
            <label className="block text-xs font-extrabold text-gray-700 mb-1">
              Your Full Name
            </label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Verma"
              className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-gray-900 outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-gray-700 mb-1">
              Your Gmail / Email ID
            </label>
            <input
              required
              type="email"
              value={email}
              disabled={Boolean(lockedEmail)}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="yourname@gmail.com"
              className={`w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-blue-600 ${
                lockedEmail ? "bg-slate-100 text-slate-600 cursor-not-allowed" : "text-gray-900"
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-gray-700 mb-1">
              Set BodhSetu Password (min 6 chars)
            </label>
            <div className="relative">
              <input
                required
                minLength={6}
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Naya password banayein"
                autoComplete="new-password"
                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 pr-14 text-sm font-semibold text-gray-900 outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500 hover:text-blue-700 cursor-pointer"
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-gray-700 mb-1">
              Confirm Password
            </label>
            <input
              required
              minLength={6}
              type={showPass ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Password dobara dalein"
              autoComplete="new-password"
              className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-gray-900 outline-none focus:border-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-sm shadow-md transition cursor-pointer"
          >
            {submitting ? "Activating Account..." : "✅ Accept Invite & Open PYQ Panel"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminInvitePage() {
    return (
        <Suspense
        fallback={
            <div className="min-h-screen bg-[#0A1944] flex items-center justify-center text-white text-sm font-bold">
            Loading Invite...
            </div>
        }
        >
        <InviteAcceptContent />
        </Suspense>
    );
}