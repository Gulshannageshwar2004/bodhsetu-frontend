export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-[#F7F7F5] px-3.5 py-3.5 sm:p-6 md:p-8 text-[#141413]">
      {/* Live Top Teal Progress Bar */}
      <div className="fixed top-0 inset-x-0 z-50 h-[3px] overflow-hidden bg-teal-600/15">
        <div className="bs-topbar-slide h-full w-1/3 rounded-full bg-[#00796B]" />
      </div>

      <div className="max-w-4xl mx-auto space-y-4 bs-fade-up">
        {/* Top Bar + Live Status Pill */}
        <div className="flex items-center justify-between py-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bs-shimmer-light" />
            <div className="space-y-1.5">
              <div className="h-4 w-24 rounded bs-shimmer-light" />
              <div className="h-2.5 w-40 rounded bs-shimmer-light" />
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-[11px] font-semibold text-[#00796B]">
            <span className="h-2 w-2 rounded-full bg-[#00796B] animate-ping" />
            <span>Opening Profile...</span>
          </div>
        </div>

        {/* Profile Identity Card Skeleton */}
        <div className="rounded-2xl bg-white border border-[#E4E4E0] overflow-hidden">
          <div className="p-4 sm:p-6 flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bs-shimmer-light shrink-0" />
            <div className="flex-1 space-y-2.5">
              <div className="h-5 w-44 rounded bs-shimmer-light" />
              <div className="h-3 w-56 rounded bs-shimmer-light" />
              <div className="h-3 w-36 rounded bs-shimmer-light" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#E4E4E0] border-t border-[#E4E4E0]">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-[#FAFAF8] px-4 py-3 space-y-1.5">
                <div className="h-2.5 w-14 rounded bs-shimmer-light" />
                <div className="h-5 w-10 rounded bs-shimmer-light" />
              </div>
            ))}
          </div>
        </div>

        {/* Creator Studio Bar Skeleton */}
        <div className="h-16 rounded-2xl bg-white border border-[#E4E4E0] p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bs-shimmer-light" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-28 rounded bs-shimmer-light" />
              <div className="h-2.5 w-44 rounded bs-shimmer-light" />
            </div>
          </div>
          <div className="h-8 w-24 rounded-xl bs-shimmer-light" />
        </div>

        {/* Tabs Skeleton */}
        <div className="h-12 rounded-2xl bg-white border border-[#E4E4E0] p-1.5 grid grid-cols-5 gap-1.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl bs-shimmer-light" />
          ))}
        </div>
      </div>
    </div>
  );
}