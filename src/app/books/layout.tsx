import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Engineering PDF Books | BodhSetu",
  description:
    "Read and download free engineering textbooks, reference PDFs, and exam preparation books on BodhSetu.",
};

export default function BooksLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
