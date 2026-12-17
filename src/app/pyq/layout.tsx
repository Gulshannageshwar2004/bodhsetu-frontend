import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free PYQ Papers (RGPV & MP Colleges) | BodhSetu",
  description:
    "Download free BTech previous year question papers (PYQs) for RGPV Bhopal and Madhya Pradesh engineering colleges branch-wise and semester-wise.",
};

export default function PyqLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
