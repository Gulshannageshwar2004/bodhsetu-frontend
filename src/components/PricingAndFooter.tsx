"use client";
import React from "react";
import Link from "next/link";

interface PricingAndFooterProps {
  onGetPremium: () => void;
  onExploreNotes: () => void;
}

export default function PricingAndFooter({
  onGetPremium,
  onExploreNotes,
}: PricingAndFooterProps) {
  return (
    <div className="flex flex-col gap-10 mt-4">
      {/* ======= PRODUCTS & PRICING SECTION ======= */}
      <section className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <span className="inline-block bg-purple-100 text-purple-700 text-xs font-extrabold px-3 py-1 rounded-full mb-2">
            TRANSPARENT STUDY PLANS
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900">
            Free Books & HD Detailed Handwritten Notes Pricing
          </h2>
          <p className="text-sm text-gray-500 mt-2 font-medium">
            All Top Books Library E-Books and short revision notes are Free. Payment applies only to HD full-length (100–300+ pages) detailed handwritten notes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Plan 1: Always Free */}
          <div className="border border-gray-200 rounded-2xl p-6 flex flex-col bg-gray-50/50">
            <span className="text-xs font-extrabold text-green-700 bg-green-100 px-3 py-1 rounded-full w-max mb-3">
              FREE ACCESS
            </span>
            <h3 className="text-lg font-extrabold text-gray-900">
              All Books & Short Revision Notes
            </h3>
            <div className="mt-3 mb-4">
              <span className="text-3xl font-extrabold text-gray-900">₹0</span>
              <span className="text-xs text-gray-500 font-bold"> / Always Free</span>
            </div>
            <ul className="text-xs text-gray-600 space-y-2.5 mb-6 font-medium flex-1">
              <li>✓ Complete Top Books Library (Free)</li>
              <li>✓ Short revision & quick summary PDFs</li>
              <li>✓ Instant download without payment</li>
            </ul>
            <button
              onClick={onExploreNotes}
              className="w-full py-2.5 rounded-xl border border-gray-300 text-gray-800 font-bold text-sm hover:bg-gray-100 transition cursor-pointer"
            >
              Browse Notes
            </button>
          </div>

          {/* Plan 2: Single HD Detailed Notes PDF (₹19) */}
          <div className="border-2 border-indigo-500 rounded-2xl p-6 flex flex-col bg-white shadow-md relative">
            <span className="text-xs font-extrabold text-indigo-700 bg-indigo-100 px-3 py-1 rounded-full w-max mb-3">
              MOST POPULAR
            </span>
            <h3 className="text-lg font-extrabold text-gray-900">
              HD Full Detailed Handwritten Notes
            </h3>
            <div className="mt-3 mb-4">
              <span className="text-3xl font-extrabold text-gray-900">₹19</span>
              <span className="text-xs text-gray-500 font-bold"> / per Detailed PDF</span>
            </div>
            <ul className="text-xs text-gray-600 space-y-2.5 mb-6 font-medium flex-1">
              <li>✓ HD full-length Detailed pages handwritten PDF</li>
              <li>✓ Complete unit-wise B.Tech syllabus coverage</li>
              <li>✓ Clear diagrams & solved numericals included</li>
              <li>✓ Instant online unlock after payment</li>
            </ul>
            <button
              onClick={onExploreNotes}
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 transition shadow-sm cursor-pointer"
            >
              View Detailed Notes →
            </button>
          </div>

          {/* Plan 3: Yearly All-Branch Pass (₹499 / Year) */}
          <div className="border border-purple-200 rounded-2xl p-6 flex flex-col bg-gradient-to-br from-purple-600 to-indigo-800 text-white shadow-md">
            <span className="text-xs font-extrabold text-purple-900 bg-white px-3 py-1 rounded-full w-max mb-3">
              YEARLY PASS
            </span>
            <h3 className="text-lg font-extrabold">
              Yearly All-Branch Detailed Notes Plan
            </h3>
            <div className="mt-3 mb-4">
              <span className="text-3xl font-extrabold">₹499</span>
              <span className="text-xs text-purple-200 font-bold"> / Year</span>
            </div>
            <ul className="text-xs text-purple-100 space-y-2.5 mb-6 font-medium flex-1">
              <li>✓ Unlock ALL fully HD detailed notes</li>
              <li>✓ CSE, CSE-DS, CSE-AIML, IT, ECE, ME, CE, EE</li>
              <li>✓ Unlimited detailed PDF downloads for 1 Year</li>
              <li>✓ All new semester detailed notes included</li>
            </ul>
            <button
              onClick={onGetPremium}
              className="w-full py-2.5 rounded-xl bg-white text-purple-700 font-extrabold text-sm hover:bg-gray-100 transition shadow-sm cursor-pointer"
            >
              Get Yearly Plan →
            </button>
          </div>
        </div>
      </section>

      {/* ======= COMPLIANCE FOOTER ======= */}
      <footer className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm text-center md:text-left">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex flex-col md:flex-row items-center gap-3">
            <img
              src="/icon.png"
              alt="BodhSetu"
              className="w-10 h-10 rounded-xl object-contain bg-white border border-gray-100 p-1 shadow-sm shrink-0"
            />
            <div>
              <h4 className="font-extrabold text-gray-900 text-base">BodhSetu Digital Library</h4>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Free E-Books &amp; HD Detailed Handwritten Engineering Notes and other • Support: bodhsetusupport@gmail.com
              </p>
            </div>
        </div>

          <div className="flex flex-wrap justify-center gap-4 text-xs font-bold text-purple-700">
            <Link href="/pyq" className="hover:underline">PYQ Papers</Link>
            <Link href="/notes" className="hover:underline">Branch Notes</Link>
            <Link href="/books" className="hover:underline">Free Books</Link>

            <Link href="/policies#about" className="hover:underline">About Us</Link>
            <Link href="/policies#contact" className="hover:underline">Contact Us</Link>
            <Link href="/policies#privacy" className="hover:underline">Privacy Policy</Link>
            <Link href="/policies#terms" className="hover:underline">Terms & Conditions</Link>
            <Link href="/policies#refund" className="hover:underline">Refund Policy</Link>
          </div>
        </div>
        <div className="border-t border-gray-100 mt-4 pt-4 text-[11px] text-gray-400 font-medium text-center">
          © {new Date().getFullYear()} BodhSetu (bodhsetu.in). All rights reserved.
        </div>
      </footer>
    </div>
  );
}