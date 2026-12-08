"use client";
import React from "react";
import Link from "next/link";

export default function PoliciesPage() {
  return (
    <div className="min-h-screen bg-[#F4F7FE] py-8 px-4 md:px-8 font-sans text-gray-800">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">
              BodhSetu — Legal & Policies
            </h1>
            <p className="text-xs text-gray-500 font-medium mt-1">
                Last Updated: December 2026 • Website: https://www.bodhsetu.in
            </p>
          </div>
          <Link
            href="/"
            className="bg-purple-700 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-purple-800 transition"
          >
            ← Back to Home
          </Link>
        </div>

        {/* 1. About Us */}
        <section id="about" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-extrabold text-gray-900 mb-2">1. About Us</h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            <strong>BodhSetu (bodhsetu.in)</strong> is an online digital library and educational platform designed for B.Tech and engineering students. We provide free educational e-books, free short revision notes, and affordable full-length (100–300+ pages) detailed handwritten PDF notes across branches including CSE, CSE-DS, CSE-AIML, IT, ECE, ME, CE, and EE.
          </p>
        </section>

        {/* 2. Contact Us */}
        <section id="contact" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-extrabold text-gray-900 mb-2">2. Contact Us</h2>
          <p className="text-sm text-gray-600 leading-relaxed mb-3">
            For any queries regarding notes, account access, or payments, please reach out to us:
        </p>
        <ul className="text-sm text-gray-700 space-y-1.5 font-medium">
            <li><strong>Platform Name:</strong> BodhSetu Digital Library</li>
            <li><strong>Support Email:</strong> gulasanak094@gmail.com</li>
            <li><strong>Website:</strong> https://www.bodhsetu.in</li>
            <li><strong>Location:</strong> Madhya Pradesh, India</li>
            <li><strong>Support Hours:</strong> Monday to Saturday, 10:00 AM – 6:00 PM IST</li>
        </ul>
        </section>

        {/* 3. Pricing & Digital Delivery */}
        <section id="terms" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-extrabold text-gray-900 mb-2">
            3. Terms & Conditions (Digital Delivery)
        </h2>
        <ul className="text-sm text-gray-600 space-y-2 list-disc pl-5 leading-relaxed">
            <li>All Top Books Library e-books and short revision notes are 100% free for users.</li>
            <li>Paid plans apply exclusively to full-length (100–300+ pages) detailed handwritten PDF notes (₹49 per PDF or ₹499 for the Lifetime All-Branch Detailed Notes Pass).</li>
            <li><strong>Instant Digital Delivery:</strong> Since all products are digital PDF files, no physical shipping is involved. Access is unlocked immediately in the user&apos;s account upon successful payment verification via Razorpay.</li>
            <li>Purchased notes are for personal academic study only. Unauthorized redistribution, reselling, or sharing of paid PDFs is strictly prohibited.</li>
          </ul>
        </section>

        {/* 4. Refund & Cancellation Policy */}
        <section id="refund" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-extrabold text-gray-900 mb-2">
            4. Refund & Cancellation Policy
          </h2>
          <ul className="text-sm text-gray-600 space-y-2 list-disc pl-5 leading-relaxed">
            <li>Because BodhSetu provides instant access to downloadable digital PDF study material, orders cannot be cancelled or refunded once the PDF or Premium Pass has been unlocked.</li>
            <li><strong>Failed / Duplicate Payments:</strong> If an amount is deducted from your bank account/UPI but the content is not unlocked, or in case of a duplicate transaction, please email <strong>gulasanak094@gmail.com</strong> with your Razorpay Payment ID within 48 hours.</li>
            <li>Verified duplicate or failed-delivery transactions will either be unlocked manually within 24 hours or refunded to the original payment method within 5–7 business days.</li>
          </ul>
        </section>

        {/* 5. Privacy Policy */}
        <section id="privacy" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-extrabold text-gray-900 mb-2">5. Privacy Policy</h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            We collect only basic account information (name and email address via Google/Facebook OAuth) required to maintain your library profile, download history, and unlocked notes. All payments are processed securely through Razorpay; BodhSetu does not store your card, UPI, or banking credentials. We never sell or share user data with third parties.
          </p>
        </section>
      </div>
    </div>
  );
}   