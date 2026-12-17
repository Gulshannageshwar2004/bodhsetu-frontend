import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Engineering Branch Notes PDF | BodhSetu",
  description:
    "Access unit-wise handwritten and structured BTech engineering notes for CSE, CSE-DS, AIML, IT, ECE, ME, CE, and EE.",
};

export default function NotesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
