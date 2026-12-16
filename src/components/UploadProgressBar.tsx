"use client";

import React from "react";
import type { UploadProgressState } from "../utils/uploadWithProgress";

export default function UploadProgressBar({
  progress,
  color = "blue",
}: {
  progress: UploadProgressState;
  color?: "blue" | "green";
}) {
  const isProcessing = progress.phase === "processing";
  const barColor = color === "green" ? "bg-green-600" : "bg-[#1A65F1]";
  const boxStyle =
    color === "green"
      ? "bg-green-50 border-green-200 text-green-900"
      : "bg-blue-50 border-blue-200 text-blue-900";
  const badgeColor = color === "green" ? "text-green-700" : "text-blue-700";

  return (
    <div className={`rounded-xl border p-3 space-y-2 ${boxStyle}`}>
      <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
        <span className="flex items-center gap-2">
          <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
          {isProcessing ? "Server par save ho raha hai..." : "Uploading file..."}
        </span>
        <span className={`font-black ${badgeColor}`}>{progress.percent}%</span>
      </div>

      <div className="w-full h-2.5 bg-white/90 rounded-full overflow-hidden border border-black/5">
        <div
          className={`h-full rounded-full transition-all duration-200 ${barColor} ${
            isProcessing ? "animate-pulse" : ""
          }`}
          style={{ width: `${Math.max(progress.percent, 4)}%` }}
        />
      </div>

      <p className="text-[11px] font-semibold opacity-80">
        {isProcessing
          ? "100% upload complete — PDF & image database mein save ho rahi hai, page close na karein."
          : `${progress.loadedMB} MB / ${progress.totalMB} MB uploaded`}
      </p>
    </div>
  );
}
