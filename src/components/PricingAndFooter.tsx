"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle,
  Crown,
  EnvelopeSimple,
  FileText,
  ShieldCheck,
} from "@phosphor-icons/react";
import { getYearlyPricing, type YearlyPricing } from "../utils/pricing";

interface PricingAndFooterProps {
  onGetPremium: () => void;
  onExploreNotes: () => void;
}

export default function PricingAndFooter({
  onGetPremium,
  onExploreNotes,
}: PricingAndFooterProps) {
  const [pricing, setPricing] = useState<YearlyPricing>(() =>
    getYearlyPricing()
  );

  useEffect(() => {
    setPricing(getYearlyPricing());
  }, []);

  return (
    <div className="flex flex-col gap-6 sm:gap-8 mt-2">
      {/* ======= STUDY PLANS & PRICING ======= */}
      <section className="bg-white rounded-2xl md:rounded-3xl p-4 sm:p-7 md:p-9 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="max-w-2xl mb-6 sm:mb-8">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center bg-blue-50 text-blue-700 border border-blue-100 text-[11px] font-semibold px-2.5 py-1 rounded-md">
              Simple Student Pricing
            </span>

            {pricing.isOfferActive && (
              <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200/80 text-[11px] font-semibold px-2.5 py-1 rounded-md tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                {pricing.offerLabel} · {pricing.discountPercent}% Off Yearly Pass
              </span>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-950 leading-tight">
            Books &amp; PYQs are always free. Pay only for full HD notes.
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-2 font-medium leading-relaxed">
            Browse the entire Books Library, PYQ archive, and short revision PDFs
            at zero cost. Unlock complete unit-wise handwritten notes per subject
            or with one yearly pass.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
          {/* Plan 1: Free Access */}
          <div className="rounded-2xl p-5 sm:p-6 flex flex-col bg-slate-50/70 border border-slate-200/85">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 text-emerald-600 flex items-center justify-center shrink-0">
                <BookOpen size={20} weight="duotone" />
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 rounded-md">
                Always Free
              </span>
            </div>

            <h3 className="text-base font-bold text-slate-950">
              Books, PYQs &amp; Short Notes
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Everything you need for daily reading and quick exam revision.
            </p>

            <div className="mt-5 mb-5 pb-5 border-b border-slate-200/80 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold tracking-tight text-slate-950 tabular-nums">
                ₹0
              </span>
              <span className="text-xs text-slate-500 font-medium">
                / forever
              </span>
            </div>

            <ul className="text-xs text-slate-600 space-y-2.5 mb-6 font-medium flex-1">
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-emerald-600 shrink-0 mt-0.5"
                />
                <span>Full access to Top Books Library PDFs</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-emerald-600 shrink-0 mt-0.5"
                />
                <span>Previous year question papers (RGPV &amp; MP colleges)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-emerald-600 shrink-0 mt-0.5"
                />
                <span>Short revision &amp; quick summary notes</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={onExploreNotes}
              className="w-full py-3 sm:py-2.5 px-4 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold text-xs sm:text-sm hover:bg-slate-100 hover:border-slate-400 transition cursor-pointer"
            >
              Browse Free Notes
            </button>
          </div>

          {/* Plan 2: Single HD Detailed PDF (₹19) */}
          <div className="rounded-2xl p-5 sm:p-6 flex flex-col bg-white border border-blue-600/35 ring-1 ring-blue-600/10 shadow-sm relative">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <FileText size={20} weight="duotone" />
              </div>
              <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 rounded-md">
                Most Popular
              </span>
            </div>

            <h3 className="text-base font-bold text-slate-950">
              Single Subject HD Notes
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Ideal when you only need detailed notes for specific exam subjects.
            </p>

            <div className="mt-5 mb-5 pb-5 border-b border-slate-100 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold tracking-tight text-slate-950 tabular-nums">
                ₹19
              </span>
              <span className="text-xs text-slate-500 font-medium">
                / per detailed PDF
              </span>
            </div>

            <ul className="text-xs text-slate-600 space-y-2.5 mb-6 font-medium flex-1">
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-blue-600 shrink-0 mt-0.5"
                />
                <span>Full-length (100–300+ pages) HD handwritten PDF</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-blue-600 shrink-0 mt-0.5"
                />
                <span>Complete unit-wise syllabus coverage</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-blue-600 shrink-0 mt-0.5"
                />
                <span>Clean diagrams, derivations &amp; solved numericals</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-blue-600 shrink-0 mt-0.5"
                />
                <span>Instant unlock &amp; lifetime access in your account</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={onExploreNotes}
              className="w-full py-3 sm:py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm transition cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <span>View Detailed Notes</span>
              <ArrowRight size={14} weight="bold" />
            </button>
          </div>

          {/* Plan 3: Yearly All-Branch Pass (Auto-Reverting New Year Offer) */}
          <div
            className={`rounded-2xl p-5 sm:p-6 flex flex-col bg-slate-900 text-white shadow-md relative overflow-hidden border ${
              pricing.isOfferActive
                ? "border-slate-700/90 ring-1 ring-amber-400/25"
                : "border-slate-800"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center shrink-0">
                <Crown size={20} weight="duotone" />
              </div>

              {pricing.isOfferActive ? (
                <span className="text-[11px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 rounded-md tabular-nums">
                  {pricing.offerLabel} · {pricing.discountPercent}% Off
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 rounded-md">
                  Best Value · Yearly
                </span>
              )}
            </div>

            <h3 className="text-base font-bold text-white">
              Yearly All-Branch Pass
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              One plan for both semesters — unlock every HD PDF across all streams.
            </p>

            {/* Clean Editorial Price Block */}
            <div className="mt-5 mb-5 pb-5 border-b border-slate-800">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="text-3xl sm:text-[34px] leading-none font-extrabold tracking-tight text-white tabular-nums">
                  ₹{pricing.activePrice}
                </span>

                {pricing.isOfferActive && (
                  <span className="text-base sm:text-lg font-semibold text-slate-400 line-through decoration-slate-400/90 decoration-[1.5px] tabular-nums">
                    ₹{pricing.basePrice}
                  </span>
                )}

                <span className="text-xs text-slate-400 font-medium">
                  / 12 months
                </span>
              </div>

              {pricing.isOfferActive && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center rounded-md bg-emerald-500/15 border border-emerald-400/25 px-2 py-0.5 font-semibold text-emerald-300 tabular-nums">
                    Save ₹{pricing.savings}
                  </span>
                  <span className="text-slate-400 font-medium">
                    Valid till {pricing.validUntilLabel}
                  </span>
                </div>
              )}
            </div>

            <ul className="text-xs text-slate-300 space-y-2.5 mb-6 font-medium flex-1">
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-amber-400 shrink-0 mt-0.5"
                />
                <span>Unlimited access to every HD detailed note PDF</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-amber-400 shrink-0 mt-0.5"
                />
                <span>
                  Covers B.Tech, Polytechnic, Pharmacy, MBA, M.Tech &amp; Nursing
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-amber-400 shrink-0 mt-0.5"
                />
                <span>All upcoming semester uploads included automatically</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="text-amber-400 shrink-0 mt-0.5"
                />
                <span>No per-PDF checkout — instant one-tap downloads</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={onGetPremium}
              className="w-full py-3 sm:py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 active:scale-[0.99] text-slate-950 font-bold text-xs sm:text-sm transition cursor-pointer inline-flex items-center justify-center gap-1.5 tabular-nums"
            >
              <span>
                {pricing.isOfferActive
                  ? `Get Yearly Pass — ₹${pricing.activePrice}`
                  : "Get Yearly Pass"}
              </span>
              <ArrowRight size={14} weight="bold" />
            </button>
          </div>
        </div>
      </section>

      {/* ======= CLEAN STRUCTURED FOOTER ======= */}
      <footer className="bg-white rounded-2xl md:rounded-3xl p-5 sm:p-6 md:p-8 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-6 sm:gap-8 pb-6 sm:pb-7 border-b border-slate-100">
          {/* Brand & Support Column */}
          <div className="col-span-2 md:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icon.png"
                alt="BodhSetu"
                className="w-10 h-10 rounded-xl object-cover shrink-0"
              />
              <div>
                <h4 className="font-extrabold text-slate-950 text-base leading-none">
                  BodhSetu
                </h4>
                <span className="text-[11px] font-medium text-slate-500">
                  Digital Library &amp; Study Hub
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
              Free e-books, previous year papers, and handwritten notes across
              B.Tech, Polytechnic, Pharmacy, MBA, M.Tech, and Nursing programs.
            </p>

            <a
              href="mailto:bodhsetusupport@gmail.com"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600 transition"
            >
              <EnvelopeSimple
                size={15}
                weight="duotone"
                className="text-blue-600 shrink-0"
              />
              bodhsetusupport@gmail.com
            </a>
          </div>

          {/* Study Resources Links */}
          <div className="col-span-1 md:col-span-3 space-y-2.5">
            <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Study Material
            </h5>
            <ul className="space-y-2 text-xs font-semibold text-slate-600">
              <li>
                <Link href="/pyq" className="hover:text-blue-600 transition">
                  PYQ Papers
                </Link>
              </li>
              <li>
                <Link href="/notes" className="hover:text-blue-600 transition">
                  Branch Notes
                </Link>
              </li>
              <li>
                <Link href="/books" className="hover:text-blue-600 transition">
                  Free Books Library
                </Link>
              </li>
              <li>
                <a href="/topics" className="hover:text-blue-600 transition">
                  Topics &amp; Guides
                </a>
              </li>
            </ul>
          </div>

          {/* Legal & Compliance Links */}
          <div className="col-span-1 md:col-span-4 space-y-2.5">
            <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Company &amp; Policies
            </h5>
            <ul className="space-y-2 md:space-y-0 md:grid md:grid-cols-2 md:gap-y-2 md:gap-x-4 text-xs font-semibold text-slate-600">
              <li>
                <Link
                  href="/policies#about"
                  className="hover:text-blue-600 transition"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/policies#contact"
                  className="hover:text-blue-600 transition"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  href="/policies#privacy"
                  className="hover:text-blue-600 transition"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies#terms"
                  className="hover:text-blue-600 transition"
                >
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link
                  href="/policies#refund"
                  className="hover:text-blue-600 transition"
                >
                  Refund Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400 font-medium text-center sm:text-left">
          <span>
            © {new Date().getFullYear()} BodhSetu (bodhsetu.in). All rights
            reserved.
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <ShieldCheck
              size={14}
              weight="duotone"
              className="text-emerald-600"
            />
            Secured Payments via Razorpay
          </span>
        </div>
      </footer>
    </div>
  );
}