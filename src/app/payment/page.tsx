"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

const API_BASE = "https://bodhsetu-backend.onrender.com";

function PaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const itemType = searchParams.get("type") || "note";
  const itemTitle = searchParams.get("title") || "HD Detailed Notes PDF";
  const amount = Number(searchParams.get("amount") || (itemType === "premium" ? 499 : 49));
  const emailParam = searchParams.get("email") || "";
  const returnUrl = searchParams.get("returnUrl") || "/";

  const [isProcessing, setIsProcessing] = useState(false);

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayNow = async () => {
    const userEmail = emailParam || localStorage.getItem("bodhsetu_user_email") || "";
    if (!userEmail) {
      alert("Please login from the dashboard first.");
      router.push("/");
      return;
    }

    setIsProcessing(true);
    try {
      const loaded = await loadRazorpay();
      if (!loaded) {
        alert("Razorpay SDK failed to load. Please check your internet connection.");
        setIsProcessing(false);
        return;
      }

      const orderRes = await fetch(
        `${API_BASE}/api/payment/create-order/?email=${encodeURIComponent(userEmail)}&amount=${amount}&item_type=${encodeURIComponent(itemType)}&item_title=${encodeURIComponent(itemTitle)}`,
        { method: "POST" }
      );
      const orderData = await orderRes.json();

      if (orderData.error) {
        alert("Could not create order: " + orderData.error);
        setIsProcessing(false);
        return;
      }

      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: "INR",
        name: "BodhSetu Digital Library",
        description: `Unlock ${itemTitle}`,
        order_id: orderData.order_id,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch(`${API_BASE}/api/payment/verify/`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: userEmail,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                item_title: itemTitle,
                item_type: itemType,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyData.error) {
              alert(verifyData.error);
            } else {
              alert(`Payment Successful! "${itemTitle}" is now unlocked.`);
              router.push(returnUrl);
            }
          } catch {
            alert("Payment verification failed. Contact support with your Payment ID.");
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
            ondismiss: function () {
            setIsProcessing(false);
        },
        },
        prefill: { email: userEmail },
        theme: { color: "#7638ff" },
    };

        const rzp = new (window as any).Razorpay(options);
        rzp.open();
    } catch {
        alert("Something went wrong while starting payment.");
        setIsProcessing(false);
    }
};

  return (
    <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-lg border border-gray-100 max-w-md w-full p-6 md:p-8">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.back()}
            className="text-xs font-bold text-gray-500 hover:text-purple-700 cursor-pointer"
          >
            ← Back
          </button>
          <span className="text-[11px] font-extrabold bg-purple-100 text-purple-700 px-3 py-1 rounded-full">
            SECURE CHECKOUT
          </span>
        </div>

        <h1 className="text-xl font-extrabold text-gray-900 mb-1">Order Summary</h1>
        <p className="text-xs text-gray-500 mb-6">
            Instant digital PDF unlock immediately after payment verification.
        </p>

        <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-3 mb-6">
            <div className="flex justify-between text-sm">
                <span className="text-gray-500 font-medium">Item</span>
                <span className="font-bold text-gray-900 text-right max-w-[65%]">{itemTitle}</span>
            </div>
            <div className="flex justify-between text-sm">
                <span className="text-gray-500 font-medium">Delivery</span>
                <span className="font-bold text-green-700">Instant Online PDF</span>
            </div>
            <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                <span className="text-sm font-bold text-gray-700">Total Payable</span>
                <span className="text-2xl font-extrabold text-indigo-700">₹{amount}</span>
            </div>
        </div>

        <button
            onClick={handlePayNow}
            disabled={isProcessing}
            className="w-full bg-indigo-600 text-white font-extrabold py-3.5 rounded-xl hover:bg-indigo-700 transition shadow-md text-sm cursor-pointer disabled:opacity-60"
            >
            {isProcessing ? "Connecting to Razorpay..." : `Pay ₹${amount} Securely →`}
        </button>

        <p className="text-[11px] text-gray-400 text-center mt-4 leading-relaxed">
            By paying, you agree to our{" "}
            <Link href="/policies#terms" className="text-purple-600 underline">
                Terms
            </Link>{" "}
            &{" "}
            <Link href="/policies#refund" className="text-purple-600 underline">
                Refund Policy
            </Link>
            .
            </p>
        </div>
        </div>
    );
}

export default function PaymentPage() {
    return (
        <Suspense
        fallback={
            <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-700"></div>
            </div>
        }
        >
            <PaymentContent />
        </Suspense>
    );
}