"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  CircleNotch,
  Crown,
  FileText,
  LockSimple,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import { getYearlyPricing, type YearlyPricing } from "../../utils/pricing";

const API_BASE = "https://api.bodhsetu.in";

type PaymentStage =
  | "idle"
  | "creating_order"
  | "checkout_open"
  | "verifying"
  | "success";

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayFailureResponse) => void
  ) => void;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
}

function getSafeReturnUrl(raw: string | null): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  return "/";
}

function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return (
    trimmed.length >= 5 &&
    trimmed.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
  );
}

function parseServerPricing(
  raw: unknown,
  fallback: YearlyPricing
): YearlyPricing {
  if (!raw || typeof raw !== "object") return fallback;
  const data = raw as Record<string, unknown>;

  const basePrice = Number(data.base_price);
  const activePrice = Number(data.active_price);
  const discountPercent = Number(data.discount_percent);
  const isOfferActive = Boolean(data.is_offer_active);

  if (
    !Number.isFinite(basePrice) ||
    !Number.isFinite(activePrice) ||
    basePrice <= 0 ||
    activePrice <= 0 ||
    activePrice > basePrice
  ) {
    return fallback;
  }

  return {
    basePrice: Math.round(basePrice),
    activePrice: Math.round(activePrice),
    discountPercent:
      isOfferActive &&
      Number.isFinite(discountPercent) &&
      discountPercent > 0 &&
      discountPercent <= 90
        ? Math.round(discountPercent)
        : 0,
    savings: Math.max(0, Math.round(basePrice - activePrice)),
    isOfferActive: isOfferActive && activePrice < basePrice,
    offerLabel:
      typeof data.offer_label === "string" && data.offer_label.trim()
        ? data.offer_label.trim().slice(0, 40)
        : fallback.offerLabel,
    validUntilLabel:
      typeof data.valid_until_display === "string" &&
      data.valid_until_display.trim()
        ? data.valid_until_display.trim().slice(0, 24)
        : fallback.validUntilLabel,
    endDateIso:
      typeof data.valid_until_iso === "string" && data.valid_until_iso.trim()
        ? data.valid_until_iso.trim()
        : fallback.endDateIso,
  };
}

function PaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawType = (searchParams.get("type") || "note").trim().toLowerCase();
  const isPremium = rawType === "premium";
  const itemType = isPremium ? "premium" : "note";

  const rawTitle = (searchParams.get("title") || "").trim();
  const itemTitle =
    rawTitle ||
    (isPremium ? "Yearly All-Branch Pass (12 Months)" : "HD Detailed Notes PDF");

  const rawNoteAmount = Number(searchParams.get("amount"));
  const safeNoteAmount =
    Number.isFinite(rawNoteAmount) && rawNoteAmount > 0 && rawNoteAmount <= 5000
      ? Math.round(rawNoteAmount)
      : 19;

  const emailParam = (searchParams.get("email") || "").trim();
  const returnUrl = getSafeReturnUrl(searchParams.get("returnUrl"));

  const [pricing, setPricing] = useState<YearlyPricing>(() =>
    getYearlyPricing()
  );
  const [isSyncingPrice, setIsSyncingPrice] = useState<boolean>(isPremium);
  const [accountEmail, setAccountEmail] = useState<string>(emailParam);
  const [stage, setStage] = useState<PaymentStage>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedPaymentId, setConfirmedPaymentId] = useState<string | null>(
    null
  );

  // Resolve logged-in email safely on client
  useEffect(() => {
    if (isValidEmail(emailParam)) {
      setAccountEmail(emailParam);
      return;
    }
    try {
      const stored = (localStorage.getItem("bodhsetu_user_email") || "").trim();
      if (isValidEmail(stored)) {
        setAccountEmail(stored);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, [emailParam]);

  // Sync authoritative yearly pricing from backend for premium checkout
  useEffect(() => {
    if (!isPremium) {
      setIsSyncingPrice(false);
      return;
    }

    const localPricing = getYearlyPricing();
    setPricing(localPricing);
    setIsSyncingPrice(true);

    const controller = new AbortController();
    fetch(`${API_BASE}/api/pricing/current`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setPricing(parseServerPricing(data, localPricing));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsSyncingPrice(false);
        }
      });

    return () => controller.abort();
  }, [isPremium]);

  const payableAmount = isPremium ? pricing.activePrice : safeNoteAmount;
  const isBusy =
    stage === "creating_order" ||
    stage === "checkout_open" ||
    stage === "verifying";

  const loadRazorpay = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if ((window as unknown as RazorpayWindow).Razorpay) {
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

  const handlePayNow = async () => {
    if (isBusy || stage === "success") return;
    setErrorMessage(null);

    let resolvedEmail = accountEmail;
    if (!isValidEmail(resolvedEmail)) {
      try {
        resolvedEmail = (
          localStorage.getItem("bodhsetu_user_email") || ""
        ).trim();
      } catch {
        resolvedEmail = "";
      }
    }

    if (!isValidEmail(resolvedEmail)) {
      setErrorMessage("Please sign in to your BodhSetu account first.");
      router.push("/?login=1");
      return;
    }

    setStage("creating_order");

    try {
      const loaded = await loadRazorpay();
      if (!loaded) {
        setErrorMessage(
          "Could not load Razorpay checkout. Please check your internet connection and retry."
        );
        setStage("idle");
        return;
      }

      const orderRes = await fetch(
        `${API_BASE}/api/payment/create-order/?email=${encodeURIComponent(
          resolvedEmail
        )}&amount=${encodeURIComponent(
          String(payableAmount)
        )}&item_type=${encodeURIComponent(
          itemType
        )}&item_title=${encodeURIComponent(itemTitle)}`,
        { method: "POST", cache: "no-store" }
      );

      const orderData = await orderRes.json().catch(() => null);

      if (
        !orderRes.ok ||
        !orderData ||
        orderData.error ||
        !orderData.order_id ||
        !orderData.key_id
      ) {
        setErrorMessage(
          orderData?.error ||
            orderData?.detail ||
            "Could not initialize payment order. Please try again."
        );
        setStage("idle");
        return;
      }

      const RazorpayCtor = (window as unknown as RazorpayWindow).Razorpay;
      if (!RazorpayCtor) {
        setErrorMessage("Payment gateway unavailable. Please refresh and retry.");
        setStage("idle");
        return;
      }

      const options: Record<string, unknown> = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: "INR",
        name: "BodhSetu",
        description: isPremium
          ? "Yearly All-Branch Pass (12 Months)"
          : `Unlock ${itemTitle}`,
        order_id: orderData.order_id,
        handler: async (response: RazorpaySuccessResponse) => {
          setStage("verifying");
          setErrorMessage(null);
          try {
            const verifyRes = await fetch(`${API_BASE}/api/payment/verify/`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: resolvedEmail,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                item_title: itemTitle,
                item_type: itemType,
              }),
            });

            const verifyData = await verifyRes.json().catch(() => null);

            if (!verifyRes.ok || !verifyData || verifyData.error) {
              setErrorMessage(
                verifyData?.error ||
                  verifyData?.detail ||
                  "Verification failed. If money was deducted, contact bodhsetusupport@gmail.com with your Payment ID."
              );
              setStage("idle");
              return;
            }

            setConfirmedPaymentId(response.razorpay_payment_id);
            setStage("success");
            setTimeout(() => {
              router.replace(returnUrl);
            }, 1400);
          } catch {
            setErrorMessage(
              `Network error during verification. Contact bodhsetusupport@gmail.com with Payment ID: ${response.razorpay_payment_id}`
            );
            setStage("idle");
          }
        },
        modal: {
          ondismiss: () => {
            setStage((prev) => (prev === "checkout_open" ? "idle" : prev));
          },
        },
        prefill: { email: resolvedEmail },
        theme: { color: "#0F172A" },
      };

      const rzp = new RazorpayCtor(options);
      rzp.on("payment.failed", (resp: RazorpayFailureResponse) => {
        setErrorMessage(
          resp?.error?.description ||
            "Payment was declined or cancelled. No amount was unlocked."
        );
        setStage("idle");
      });

      setStage("checkout_open");
      rzp.open();
    } catch {
      setErrorMessage(
        "Unable to reach BodhSetu payment server. Please try again in a moment."
      );
      setStage("idle");
    }
  };

  const buttonLabel =
    stage === "creating_order"
      ? "Preparing secure order..."
      : stage === "checkout_open"
      ? "Waiting for Razorpay..."
      : stage === "verifying"
      ? "Verifying payment..."
      : `Pay ₹${payableAmount} Securely`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-3.5 py-6 sm:p-6">
      <div className="w-full max-w-md overflow-hidden rounded-2xl sm:rounded-3xl bg-white border border-slate-200/85 shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
        {/* Subtle Top Accent Bar */}
        <div
          className={`h-1 w-full ${
            isPremium && pricing.isOfferActive ? "bg-amber-500" : "bg-slate-900"
          }`}
        />

        <div className="p-5 sm:p-7">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2 mb-5">
            <button
              type="button"
              disabled={stage === "verifying"}
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition cursor-pointer disabled:opacity-40"
            >
              <ArrowLeft size={14} weight="bold" />
              Back
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              <LockSimple size={13} weight="duotone" className="text-emerald-600" />
              Secure Checkout
            </span>
          </div>

          {/* Success State View */}
          {stage === "success" ? (
            <div className="py-6 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600">
                <CheckCircle size={32} weight="duotone" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-950">
                  Payment Successful
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  {isPremium
                    ? "Your Yearly All-Branch Pass is now active."
                    : `"${itemTitle}" is unlocked in your account.`}
                </p>
                {confirmedPaymentId && (
                  <p className="mt-2 text-[11px] font-mono text-slate-400">
                    ID: {confirmedPaymentId}
                  </p>
                )}
              </div>

              <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
                <CircleNotch size={15} className="animate-spin text-blue-600" />
                Redirecting you back...
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => router.replace(returnUrl)}
                  className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
                >
                  Continue Now
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Title */}
              <div className="flex items-start gap-3 mb-5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    isPremium
                      ? "bg-amber-50 border-amber-200/80 text-amber-600"
                      : "bg-blue-50 border-blue-100 text-blue-600"
                  }`}
                >
                  {isPremium ? (
                    <Crown size={20} weight="duotone" />
                  ) : (
                    <FileText size={20} weight="duotone" />
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-950 leading-tight">
                    Order Summary
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {isPremium
                      ? "Instant activation across all courses & branches for 12 months."
                      : "Instant digital PDF unlock immediately after verification."}
                  </p>
                </div>
              </div>

              {/* Verifying Status Banner */}
              {stage === "verifying" && (
                <div className="mb-4 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900">
                  <CircleNotch
                    size={18}
                    weight="bold"
                    className="animate-spin text-blue-600 shrink-0 mt-0.5"
                  />
                  <div>
                    <p className="font-bold">Verifying your payment...</p>
                    <p className="text-[11px] text-blue-700 mt-0.5">
                      Please wait a few seconds and do not close or refresh this
                      page.
                    </p>
                  </div>
                </div>
              )}

              {/* Error Alert Banner */}
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs text-rose-800"
                >
                  <WarningCircle
                    size={17}
                    weight="duotone"
                    className="text-rose-600 shrink-0 mt-0.5"
                  />
                  <p className="font-medium leading-relaxed">{errorMessage}</p>
                </div>
              )}

              {/* Offer Strip (Auto-reverts after 22 Jan) */}
              {isPremium && pricing.isOfferActive && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-amber-900 tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                    {pricing.offerLabel} · {pricing.discountPercent}% Off
                  </span>
                  <span className="text-[11px] font-semibold text-amber-800/90">
                    Valid till {pricing.validUntilLabel}
                  </span>
                </div>
              )}

              {/* Summary Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 space-y-3 mb-5">
                <div className="flex items-start justify-between gap-3 text-xs sm:text-sm">
                  <span className="text-slate-500 font-medium shrink-0">
                    Item
                  </span>
                  <span className="font-bold text-slate-900 text-right leading-snug">
                    {itemTitle}
                  </span>
                </div>

                {accountEmail && (
                  <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <span className="text-slate-500 font-medium shrink-0">
                      Account
                    </span>
                    <span className="font-semibold text-slate-700 truncate max-w-[68%]">
                      {accountEmail}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                  <span className="text-slate-500 font-medium shrink-0">
                    Access
                  </span>
                  <span className="font-semibold text-emerald-700">
                    {isPremium ? "Instant · 12 Months" : "Instant Online PDF"}
                  </span>
                </div>

                {isPremium && pricing.isOfferActive && (
                  <div className="border-t border-slate-200/80 pt-3 space-y-1.5 text-xs tabular-nums">
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Standard Yearly Price</span>
                      <span className="line-through">₹{pricing.basePrice}</span>
                    </div>
                    <div className="flex items-center justify-between font-semibold text-emerald-700">
                      <span>
                        {pricing.offerLabel} ({pricing.discountPercent}% Off)
                      </span>
                      <span>-₹{pricing.savings}</span>
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-200 pt-3 flex items-baseline justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-slate-700">
                    Total Payable
                  </span>

                  <div className="flex items-baseline gap-2 tabular-nums">
                    {isSyncingPrice && (
                      <CircleNotch
                        size={14}
                        className="animate-spin text-slate-400 self-center"
                      />
                    )}
                    {isPremium && pricing.isOfferActive && (
                      <span className="text-sm font-semibold text-slate-400 line-through">
                        ₹{pricing.basePrice}
                      </span>
                    )}
                    <span className="text-2xl font-extrabold tracking-tight text-slate-950">
                      ₹{payableAmount}
                    </span>
                  </div>
                </div>
              </div>

              {/* Primary Pay Button */}
              <button
                type="button"
                onClick={handlePayNow}
                disabled={isBusy}
                className="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-bold text-sm transition shadow-sm cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 tabular-nums"
              >
                {isBusy ? (
                  <>
                    <CircleNotch size={17} weight="bold" className="animate-spin" />
                    <span>{buttonLabel}</span>
                  </>
                ) : (
                  <>
                    <span>{buttonLabel}</span>
                    <ArrowRight size={15} weight="bold" />
                  </>
                )}
              </button>

              {/* Trust & Policy Footer */}
              <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-col items-center gap-2 text-center">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <ShieldCheck
                    size={14}
                    weight="duotone"
                    className="text-emerald-600"
                  />
                  UPI, Cards &amp; NetBanking secured by Razorpay
                </span>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  By paying, you agree to our{" "}
                  <Link
                    href="/policies#terms"
                    className="font-medium text-slate-600 underline hover:text-blue-600"
                  >
                    Terms
                  </Link>{" "}
                  &amp;{" "}
                  <Link
                    href="/policies#refund"
                    className="font-medium text-slate-600 underline hover:text-blue-600"
                  >
                    Refund Policy
                  </Link>
                  .
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 p-4">
          <CircleNotch size={30} weight="bold" className="animate-spin text-slate-900" />
          <p className="text-xs font-semibold text-slate-500">
            Loading secure checkout...
          </p>
        </div>
      }
    >
      <PaymentContent />
    </Suspense>
  );
}