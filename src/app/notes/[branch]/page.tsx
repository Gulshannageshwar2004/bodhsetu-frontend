"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SelectNotesType({ params }: { params: { branch: string } }) {
  const router = useRouter();
  const branchSlug = params.branch.toLowerCase();
  const formatBranchName = (slug: string) => {
    const map: Record<string, string> = {
      cse: "Computer Science (CSE)",
      "cse-ds": "CSE-DS",
      "cse-aiml": "CSE-AIML",
      me: "Mechanical",
      ce: "Civil",
      ece: "Electronics (ECE)",
      it: "IT",
      ee: "Electrical (EE)",
    };
    return map[slug] || slug.toUpperCase();
  };
  const displayName = formatBranchName(branchSlug);

  return (
    <div className="min-h-screen bg-[#F4F7FE] flex flex-col items-center justify-center p-4 relative">
      <button
        onClick={() => router.push("/")}
        className="absolute top-4 left-4 bg-white w-10 h-10 rounded-full flex items-center justify-center shadow text-gray-600 font-bold text-lg"
      >
        ←
      </button>

      <div className="text-center mb-6 mt-12">
        <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-2">
          {displayName}
        </h1>
        <p className="text-gray-500 text-xs md:text-sm">Select study material type</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xl justify-center">
        <Link href={`/notes/${branchSlug}/premium`} className="flex-1">
          <div className="p-5 md:p-6 bg-gradient-to-br from-purple-600 to-indigo-800 text-white rounded-2xl shadow-lg flex flex-col items-center justify-center text-center relative overflow-hidden group">
            <div className="text-4xl mb-2 group-hover:scale-110 transition-transform">👑</div>
            <h2 className="text-xl font-bold mb-1">Premium Notes</h2>
            <p className="text-indigo-100 text-[11px] leading-tight">
              Deep research &amp; detailed full 100++ pages PDF material
            </p>
          </div>
        </Link>

        <Link href={`/notes/${branchSlug}/free`} className="flex-1">
          <div className="p-5 md:p-6 bg-white text-gray-800 border border-gray-200 rounded-2xl shadow-md flex flex-col items-center justify-center text-center group">
            <div className="text-4xl mb-2 group-hover:scale-110 transition-transform">📄</div>
            <h2 className="text-xl font-bold mb-1">Free Notes</h2>
            <p className="text-gray-500 text-[11px] leading-tight">
              Quick revision &amp; short summaries
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}