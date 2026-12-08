import React from "react";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://bodhsetu.in"),
  title: {
    default: "BodhSetu — Free & Premium Engineering Notes, Books & Study Material",
    template: "%s | BodhSetu",
  },
  description:
    "BodhSetu is an online study platform offering free and premium BTech & engineering branch notes, PDF books, and exam study material.",
  keywords: [
    "BodhSetu",
    "bodhsetu.in",
    "BodhSetu notes",
    "BTech notes PDF",
    "engineering notes",
    "premium notes and books",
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
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "BodhSetu",
  url: "https://bodhsetu.in",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}