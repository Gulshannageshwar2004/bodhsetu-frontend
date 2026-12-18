"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  ClipboardText,
  Crown,
  FileText,
  House,
  WarningCircle,
} from "@phosphor-icons/react";

const BRANCH_NAME_MAP: Record<string, string> = {
  // Engineering
  cse: "Computer Science (CSE)",
  "cse-ds": "CSE-DS",
  "cse-aiml": "CSE-AIML",
  me: "Mechanical Engineering",
  ce: "Civil Engineering",
  ece: "Electronics (ECE)",
  it: "Information Technology (IT)",
  ee: "Electrical Engineering (EE)",

  // Polytechnic (Diploma)
  "poly-cse": "Diploma CSE (Polytechnic)",
  "poly-me": "Diploma Mechanical (Polytechnic)",
  "poly-ce": "Diploma Civil (Polytechnic)",
  "poly-ee": "Diploma Electrical (Polytechnic)",
  "poly-ece": "Diploma Electronics (Polytechnic)",
  "poly-it": "Diploma IT (Polytechnic)",

  // Pharmacy
  "b-pharm": "B.Pharm (Pharmacy)",
  "d-pharm": "D.Pharm (Pharmacy)",
  "m-pharm": "M.Pharm (Pharmacy)",
  pharmaceutics: "Pharmaceutics",
  pharmacology: "Pharmacology",
  "pharm-chem": "Pharmaceutical Chemistry",

  // MBA
  "mba-core": "MBA Core (1st Year)",
  "mba-marketing": "MBA — Marketing Management",
  "mba-finance": "MBA — Finance Management",
  "mba-hr": "MBA — Human Resource (HR)",
  "mba-operations": "MBA — Operations & Supply Chain",
  "mba-analytics": "MBA — Business Analytics / IT",

  // M.Tech
  "mtech-cse": "M.Tech CSE",
  "mtech-ds-ai": "M.Tech Data Science & AI",
  "mtech-vlsi": "M.Tech VLSI & Embedded",
  "mtech-me": "M.Tech Mechanical / Thermal",
  "mtech-ce": "M.Tech Structural / Civil",
  "mtech-ee": "M.Tech Power Systems (EE)",

  // Nursing
  "bsc-nursing": "B.Sc Nursing",
  "gnm-nursing": "GNM Nursing",
  "anm-nursing": "ANM Nursing",
  "pb-bsc-nursing": "Post Basic B.Sc Nursing",
  "msc-nursing": "M.Sc Nursing",
};

export default function SelectNotesType({
  params,
}: {
  params: { branch: string };
}) {
  const router = useRouter();

  // Safe URL decoding + strict slug validation
  let decodedBranch = "";
  try {
    decodedBranch = decodeURIComponent(params.branch || "").toLowerCase().trim();
  } catch {
    decodedBranch = "";
  }

  const isValidBranch = /^[a-z0-9-]+$/.test(decodedBranch);
  const branchSlug = isValidBranch ? decodedBranch : "";
  const displayName =
    BRANCH_NAME_MAP[branchSlug] ||
    branchSlug.replace(/-/g, " ").toUpperCase();

  if (!isValidBranch) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center text-slate-900">
        <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm max-w-md w-full">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center mx-auto mb-3.5">
            <WarningCircle size={24} weight="duotone" />
          </div>
          <h1 className="text-lg font-bold text-slate-950 mb-1.5">
            Invalid Branch Link
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mb-5 leading-relaxed">
            Ye branch page exist nahi karta. Dashboard par wapas jaakar apna
            course aur branch select karein.
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 bg-slate-900 text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
          >
            <ArrowLeft size={14} weight="bold" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col p-4 sm:p-6 md:p-8">
      {/* Top Navigation Bar */}
      <header className="w-full max-w-3xl mx-auto flex items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            aria-label="Go back"
            onClick={() => router.back()}
            className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-200/80 hover:text-slate-950 transition cursor-pointer shrink-0"
          >
            <ArrowLeft size={17} weight="bold" />
          </button>
          <img
            src="/icon.png"
            alt="BodhSetu"
            className="w-8 h-8 rounded-lg object-cover shrink-0"
          />
          <span className="text-sm font-bold text-slate-950 truncate">
            BodhSetu Notes
          </span>
        </div>

        <button
          type="button"
          onClick={() => router.push("/")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 transition cursor-pointer shrink-0"
        >
          <House size={15} weight="duotone" className="text-blue-600" />
          <span>Dashboard</span>
        </button>
      </header>

      {/* Main Centered Selection Area */}
      <main className="flex-1 flex flex-col items-center justify-center w-full max-w-3xl mx-auto py-10">
        <div className="text-center mb-8">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-0.5 rounded-md mb-2.5">
            Handwritten Study Material
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
            {displayName}
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1.5">
            Choose between complete chapter-wise HD notes or free quick revision PDFs
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 w-full">
          {/* Premium HD Notes Card */}
          <Link href={`/notes/${branchSlug}/premium`} className="group block">
            <div className="h-full p-6 bg-slate-900 hover:bg-slate-800/95 text-white rounded-2xl border border-slate-800 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Crown size={22} weight="duotone" />
                  </div>
                  <span className="text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-md">
                    ₹19 / PDF · Yearly Pass
                  </span>
                </div>

                <h2 className="text-lg font-bold tracking-tight text-white">
                  Premium HD Notes
                </h2>
                <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                  Complete unit-wise detailed handwritten notes for full semester exam preparation.
                </p>

                <ul className="mt-4 space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle size={15} weight="duotone" className="text-amber-400 shrink-0" />
                    <span>All units with clean diagrams &amp; examples</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={15} weight="duotone" className="text-amber-400 shrink-0" />
                    <span>High-resolution printable PDF quality</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs font-semibold text-white">
                <span>Browse Premium Notes</span>
                <ArrowRight
                  size={15}
                  weight="bold"
                  className="text-amber-400 group-hover:translate-x-1 transition-transform"
                />
              </div>
            </div>
          </Link>

          {/* Free Notes Card */}
          <Link href={`/notes/${branchSlug}/free`} className="group block">
            <div className="h-full p-6 bg-white hover:border-blue-400 text-slate-900 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <FileText size={22} weight="duotone" />
                  </div>
                  <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 px-2.5 py-0.5 rounded-md">
                    Free Access
                  </span>
                </div>

                <h2 className="text-lg font-bold tracking-tight text-slate-950">
                  Free Short Notes
                </h2>
                <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                  Concise summaries, definitions, and key formulas for quick revision before exams.
                </p>

                <ul className="mt-4 space-y-2 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle size={15} weight="duotone" className="text-emerald-600 shrink-0" />
                    <span>Fast last-minute revision material</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={15} weight="duotone" className="text-emerald-600 shrink-0" />
                    <span>Instant view &amp; PDF download</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-800 group-hover:text-blue-700">
                <span>Browse Free Notes</span>
                <ArrowRight
                  size={15}
                  weight="bold"
                  className="text-blue-600 group-hover:translate-x-1 transition-transform"
                />
              </div>
            </div>
          </Link>
        </div>

        {/* Subtle Cross-Link to Free PYQs */}
        <Link
          href="/pyq"
          className="mt-6 w-full bg-white hover:border-slate-300 border border-slate-200/80 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs transition group"
        >
          <span className="flex items-center gap-2.5 text-slate-600 font-medium">
            <ClipboardText size={17} weight="duotone" className="text-blue-600 shrink-0" />
            <span>
              Looking for previous year exam papers?{" "}
              <strong className="text-slate-900">Free RGPV &amp; MP PYQs</strong> are available.
            </span>
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-blue-600 shrink-0">
            Open PYQs
            <ArrowRight
              size={13}
              weight="bold"
              className="group-hover:translate-x-0.5 transition-transform"
            />
          </span>
        </Link>
      </main>
    </div>
  );
}
