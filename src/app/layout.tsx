import React from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import AnalyticsTracker from "../components/AnalyticsTracker";
import BodhSetuAIButton from "../components/BodhSetuAIButton";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://bodhsetu.in"),
  icons: {
    icon: [{ url: "/icon.png", type: "image/png" }],
    shortcut: "/icon.png",
    apple: "/icon.png",
  },
  title: {
    default: "BodhSetu — Free & Premium Engineering Notes, Books & Study Material",
    template: "%s | BodhSetu",
  },
  description:
    "BodhSetu is an online study platform offering free and premium BTech & engineering branch notes, PDF books, and exam study material.",
  keywords: [
    "BodhSetu",
    "bodhsetu.in",
    "engineering notes pdf",
    "BTech notes free download",
    "previous year question papers",
    "BTech PYQ pdf",
    "engineering book pdf",
    "handwritten notes pdf",
    "CSE notes pdf",
    "semester exam notes",
    "love story books",
    "psychology books",
    "emotional books",
    "RGPV notes",
    "RGPV PYQ btech",
    "free ebook online download",
  ],
  alternates: {
    canonical: "https://bodhsetu.in",
  },
  openGraph: {
    title: "BodhSetu — Engineering Notes & Books",
    description:
      "Access free and premium engineering branch notes, PDF books, and study material on BodhSetu.",
    url: "https://bodhsetu.in",
    siteName: "BodhSetu",
    type: "website",
    images: [
      {
        url: "/icon.png",
        width: 512,
        height: 512,
        alt: "BodhSetu Logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "BodhSetu — Engineering Notes & Books",
    description:
      "Access free and premium engineering branch notes, PDF books, and study material on BodhSetu.",
    images: ["/icon.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://bodhsetu.in/#organization",
      name: "BodhSetu",
      url: "https://bodhsetu.in",
      logo: {
        "@type": "ImageObject",
        url: "https://bodhsetu.in/icon.png",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://bodhsetu.in/#website",
      name: "BodhSetu",
      url: "https://bodhsetu.in",
      publisher: {
        "@id": "https://bodhsetu.in/#organization",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body
        className={`${jakarta.className} bg-[#F8FAFC] text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AnalyticsTracker />
        {children}
        <BodhSetuAIButton />
        <Toaster
          position="bottom-right"
          richColors
          closeButton
          toastOptions={{
            style: {
              fontFamily: "var(--font-jakarta), sans-serif",
              borderRadius: "14px",
            },
          }}
        />
      </body>
    </html>
  );
}
