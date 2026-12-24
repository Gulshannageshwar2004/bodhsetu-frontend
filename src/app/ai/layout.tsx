import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    absolute:
      "BodhSetu AI – Free Step-by-Step Doubt Solver (Maths, Photo & PDF)",
  },
  description:
    "Ask BodhSetu AI any college, B.Tech, or school doubt. Upload a photo, PDF, or type maths and engineering questions for clear step-by-step exam-ready answers.",
  keywords: [
    "BodhSetu AI",
    "AI doubt solver",
    "free maths step by step solver",
    "BTech engineering doubt solver",
    "photo to solution AI",
    "PDF doubt solver for students",
  ],
  alternates: {
    canonical: "https://bodhsetu.in/ai",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "BodhSetu AI – Free Step-by-Step Doubt Solver",
    description:
      "Solve maths, coding, and university exam doubts step by step using text, photos, or PDFs on BodhSetu AI.",
    url: "https://bodhsetu.in/ai",
    siteName: "BodhSetu",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BodhSetu AI – Free Step-by-Step Doubt Solver",
    description:
      "Solve maths, coding, and university exam doubts step by step using text, photos, or PDFs.",
  },
};

const AI_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "BodhSetu AI",
  url: "https://bodhsetu.in/ai",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "INR",
  },
  description:
    "Free AI doubt solver for students supporting text, maths equations, handwritten photos, PDFs, and code files with step-by-step solutions.",
  publisher: {
    "@type": "Organization",
    name: "BodhSetu",
    url: "https://bodhsetu.in",
  },
};

export default function BodhSetuAILayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(AI_SCHEMA) }}
      />
      {children}
    </>
  );
}