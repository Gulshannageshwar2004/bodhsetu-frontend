"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";

const API_BASE = "https://api.bodhsetu.in";

type AnalyticsWindow = 1 | 7 | 30 | 60 | 90;

const WINDOW_OPTIONS: { days: AnalyticsWindow; label: string; short: string }[] = [
  { days: 1, label: "Live (Today)", short: "Today" },
  { days: 7, label: "7 Days", short: "7d" },
  { days: 30, label: "1 Month", short: "1M" },
  { days: 60, label: "2 Months", short: "2M" },
  { days: 90, label: "3 Months", short: "3M" },
];

interface DailyPoint {
  date: string;
  label: string;
  visits: number;
  clicks: number;
  downloads: number;
  revenue: number;
}

interface MonthlyPoint {
  month: string;
  label: string;
  visits: number;
  clicks: number;
  downloads: number;
  revenue: number;
}

interface AnalyticsPayload {
  days: number;
  range_label?: string;
  server_time_ist?: string;
  summary: {
    total_visits: number;
    unique_visitors: number;
    active_now?: number;
    total_clicks: number;
    total_downloads: number;
    real_revenue: number;
    real_orders: number;
    today_visits: number;
    today_clicks: number;
    today_downloads: number;
    today_revenue: number;
  };
  daily_series: DailyPoint[];
  monthly_series?: MonthlyPoint[];
  section_breakdown: { name: string; count: number }[];
  device_stats: { name: string; count: number }[];
  browser_stats: { name: string; count: number }[];
  top_items: { title: string; clicks: number; downloads: number }[];
  recent_logs: {
    id: number;
    type: string;
    page: string;
    title: string;
    amount: number;
    email: string;
    device: string;
    browser: string;
    time: string;
  }[];
}

interface AdminAnalyticsViewProps {
  adminToken: string;
  totalUsers: number;
  premiumUsers: number;
  branchStats: {
    label: string;
    totalNotes: number;
    premiumNotes: number;
    pyqs: number;
  }[];
}

// Mini Sparkline SVG (Safe at 0 and 1-day Live mode!)
function MiniSparkline({ values, color }: { values: number[]; color: string }) {
  const w = 120;
  const h = 38;
  const maxVal = Math.max(1, ...values);

  let linePath = `M 0,${h - 4} L ${w},${h - 4}`;
  if (values.length === 1) {
    const y = h - 4 - (values[0] / maxVal) * (h - 10);
    linePath = `M 0,${y.toFixed(1)} L ${w},${y.toFixed(1)}`;
  } else if (values.length > 1) {
    const pts = values.map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 4 - (v / maxVal) * (h - 10);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    linePath = `M ${pts.join(" L ")}`;
  }
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-28 h-10 overflow-visible shrink-0">
      <path d={areaPath} fill={color} fillOpacity="0.16" />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Clean SVG Donut Chart (Safe at 0!)
function DonutChart({
  segments,
  centerTitle,
  centerSub,
}: {
  segments: { label: string; value: number; color: string }[];
  centerTitle: string;
  centerSub: string;
}) {
  const total = segments.reduce((acc, s) => acc + s.value, 0);
  const r = 54;
  const circ = 2 * Math.PI * r;
  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={r}
            fill="none"
            stroke="#E2E8F0"
            strokeOpacity="0.45"
            strokeWidth="18"
          />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.value <= 0) return null;
              const frac = seg.value / total;
              const dash = frac * circ;
              const offset = -cumulative * circ;
              cumulative += frac;
              return (
                <circle
                  key={seg.label}
                  cx="70"
                  cy="70"
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${dash} ${circ}`}
                  strokeDashoffset={offset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-extrabold text-[#0A1944] tabular-nums">
            {centerTitle}
          </span>
          <span className="text-[10px] font-bold text-slate-400">
            {centerSub}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.label}
              className="flex items-center justify-between text-xs font-bold"
            >
              <span className="flex items-center gap-2 text-slate-700">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                {seg.label}
              </span>
              <span className="text-slate-900 tabular-nums">
                {seg.value}{" "}
                <span className="text-slate-400 font-semibold">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminAnalyticsView({
  adminToken,
  totalUsers,
  premiumUsers,
  branchStats,
}: AdminAnalyticsViewProps) {
  const [days, setDays] = useState<AnalyticsWindow>(30);
  const [logLimit, setLogLimit] = useState<15 | 30 | 50>(15);
  const [isLiveAuto, setIsLiveAuto] = useState<boolean>(true);
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [scrubIdx, setScrubIdx] = useState<number | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Series toggles for Main Graph
  const [showVisits, setShowVisits] = useState(true);
  const [showClicks, setShowClicks] = useState(true);
  const [showDownloads, setShowDownloads] = useState(true);

  const fetchAnalytics = useCallback(
    async (silent = false) => {
      if (!adminToken) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await fetch(
          `${API_BASE}/api/admin/analytics?days=${days}&limit=${logLimit}`,
          {
            headers: { Authorization: `Bearer ${adminToken}` },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (res.status === 401 || res.status === 403) {
          setFetchError("Admin session expired. Please re-login.");
          return;
        }

        if (!res.ok) {
          setFetchError(`Analytics load failed (${res.status}). Retry karein.`);
          return;
        }

        const json: AnalyticsPayload = await res.json();
        setData(json);
        setFetchError(null);
      } catch (e: unknown) {
        if ((e as { name?: string })?.name !== "AbortError") {
          setFetchError("Network issue! Live analytics sync nahi ho paya.");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [adminToken, days, logLimit]
  );

  // Reset hover & scrub cleanly when switching window (1d/7d/1M/2M/3M)
  useEffect(() => {
    setHoveredIdx(null);
    setScrubIdx(null);
  }, [days]);

  // Fetch on range or limit change
  useEffect(() => {
    fetchAnalytics(false);
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchAnalytics]);

  // Live Auto-Refresh every 15 seconds (pauses when tab is hidden OR while inspecting history)
  useEffect(() => {
    if (!isLiveAuto || scrubIdx !== null) return;

    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchAnalytics(true);
      }
    }, 15000);

    return () => clearInterval(timer);
  }, [isLiveAuto, scrubIdx, fetchAnalytics]);

  // Derived Series & Safe Timeline Scrubber State (declared strictly AFTER data)
  const series = data?.daily_series || [];
  const monthlySeries = data?.monthly_series || [];
  const activeOption =
    WINDOW_OPTIONS.find((w) => w.days === days) || WINDOW_OPTIONS[2];

  const safeScrubIdx =
    scrubIdx !== null && scrubIdx >= 0 && scrubIdx < series.length
      ? scrubIdx
      : null;
  const activeScrubPoint = safeScrubIdx !== null ? series[safeScrubIdx] : null;
  const sparklineSeries =
    safeScrubIdx !== null ? series.slice(0, safeScrubIdx + 1) : series;

  const activeReadoutIdx =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < series.length
      ? hoveredIdx
      : safeScrubIdx;

  const handleBackToLive = () => {
    setScrubIdx(null);
    setHoveredIdx(null);
    fetchAnalytics(true);
  };

  const summary = data?.summary || {
    total_visits: 0,
    unique_visitors: 0,
    active_now: 0,
    total_clicks: 0,
    total_downloads: 0,
    real_revenue: 0,
    real_orders: 0,
    today_visits: 0,
    today_clicks: 0,
    today_downloads: 0,
    today_revenue: 0,
  };

  // Multi-Line Main SVG Chart Calculations (Safe when all values are 0 or 90 days)
  const chartGeom = useMemo(() => {
    const W = 760;
    const H = 250;
    const padL = 42;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const allVals: number[] = [];
    series.forEach((d) => {
      if (showVisits) allVals.push(d.visits);
      if (showClicks) allVals.push(d.clicks);
      if (showDownloads) allVals.push(d.downloads);
    });
    const rawMax = allVals.length ? Math.max(...allVals) : 0;
    const yMax = rawMax <= 0 ? 4 : Math.ceil(rawMax * 1.25);

    const xAt = (i: number) =>
      series.length <= 1
        ? padL + plotW / 2
        : padL + (i / (series.length - 1)) * plotW;
    const yAt = (val: number) => padT + plotH - (val / yMax) * plotH;

    const buildPath = (key: "visits" | "clicks" | "downloads") => {
      if (!series.length) return { line: "", area: "" };
      const coords = series.map(
        (d, i) => `${xAt(i).toFixed(1)},${yAt(d[key]).toFixed(1)}`
      );
      const line = `M ${coords.join(" L ")}`;
      const area = `${line} L ${xAt(series.length - 1).toFixed(1)},${(
        padT + plotH
      ).toFixed(1)} L ${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
      return { line, area };
    };

    const labelStep =
      days <= 7 ? 1 : days <= 30 ? 5 : days <= 60 ? 9 : 14;

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      yMax,
      rawMax,
      labelStep,
      xAt,
      yAt,
      visitsPath: buildPath("visits"),
      clicksPath: buildPath("clicks"),
      downloadsPath: buildPath("downloads"),
    };
  }, [series, showVisits, showClicks, showDownloads, days]);

  const sectionColors: Record<string, string> = {
    Home: "#2563EB",
    Notes: "#10B981",
    Books: "#8B5CF6",
    PYQ: "#F59E0B",
    Topics: "#06B6D4",
    Other: "#94A3B8",
  };

  const sectionSegments = (data?.section_breakdown || []).map((s) => ({
    label: s.name,
    value: s.count,
    color: sectionColors[s.name] || "#64748B",
  }));

  const freeUsers = Math.max(0, totalUsers - premiumUsers);
  const studentSegments = [
    { label: "Yearly Premium (₹499)", value: premiumUsers, color: "#F59E0B" },
    { label: "Free Registered", value: freeUsers, color: "#2563EB" },
  ];

  const totalDeviceHits = (data?.device_stats || []).reduce(
    (a, b) => a + b.count,
    0
  );
  const totalBrowserHits = (data?.browser_stats || []).reduce(
    (a, b) => a + b.count,
    0
  );
  const maxBranchTotal = Math.max(
    1,
    ...branchStats.map((b) => b.totalNotes + b.pyqs)
  );

  const kpiHighlightCls = activeScrubPoint
    ? "ring-2 ring-amber-400/60"
    : "";

  return (
    <div className={`space-y-6 ${series.length > 1 ? "pb-6" : ""}`}>
      {/* Header Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-extrabold text-[#0A1944]">
              📊 Real-Time Traffic &amp; Analytics
            </h2>
            {activeScrubPoint ? (
              <span className="inline-flex items-center gap-1.5 bg-amber-500/15 border border-amber-400/50 text-amber-600 text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                ⏪ Inspecting: {activeScrubPoint.label}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                <span
                  className={`w-2 h-2 rounded-full bg-emerald-500 ${
                    isLiveAuto ? "animate-ping" : ""
                  }`}
                />
                {summary.active_now ?? 0} Active Now
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            100% live PostgreSQL tracking (IST) —{" "}
            <span className="text-slate-700 font-bold">
              {data?.range_label || activeOption.label}
            </span>
            {data?.server_time_ist ? ` • Synced: ${data.server_time_ist}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Range Switcher: Live / 7D / 1M / 2M / 3M */}
          <div className="flex flex-wrap bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
            {WINDOW_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setDays(opt.days)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  days === opt.days
                    ? "bg-[#1A65F1] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Auto-Live Toggle */}
          <button
            type="button"
            onClick={() => setIsLiveAuto((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold border shadow-sm transition cursor-pointer ${
              isLiveAuto
                ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                : "bg-white border-slate-200 text-slate-500 hover:text-slate-800"
            }`}
            title="Auto refresh every 15 seconds"
          >
            {isLiveAuto ? "🟢 Live ON" : "⏸️ Live OFF"}
          </button>

          {/* Manual Refresh */}
          <button
            type="button"
            onClick={() => fetchAnalytics(true)}
            disabled={refreshing}
            className="bg-white hover:bg-blue-50 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-extrabold text-blue-600 shadow-sm cursor-pointer disabled:opacity-60"
          >
            {refreshing ? "⏳ Syncing..." : "🔄 Refresh"}
          </button>
        </div>
      </div>

      {/* Safe Error Alert (if network/auth issue) */}
      {fetchError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-3">
          <span>⚠️ {fetchError}</span>
          <button
            type="button"
            onClick={() => fetchAnalytics(false)}
            className="bg-red-600 text-white px-3 py-1.5 rounded-lg font-extrabold hover:bg-red-700 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* 1. FOUR SPARKLINE KPI CARDS (Connected to Live Timeline Scrubber) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div
          className={`bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3 transition ${kpiHighlightCls}`}
        >
          <div>
            <p className="text-xs font-bold text-slate-500">
              Page Visits ({activeScrubPoint ? activeScrubPoint.label : activeOption.short})
            </p>
            <h3 className="text-3xl font-extrabold text-[#0A1944] mt-1 tabular-nums">
              {loading
                ? "..."
                : activeScrubPoint
                ? activeScrubPoint.visits
                : summary.total_visits}
            </h3>
            <p className="text-[11px] font-bold text-blue-500 mt-1 tabular-nums">
              {activeScrubPoint
                ? `${activeOption.short} Total: ${summary.total_visits}`
                : `Today: ${summary.today_visits} • Unique: ${summary.unique_visitors}`}
            </p>
          </div>
          <MiniSparkline
            values={sparklineSeries.map((d) => d.visits)}
            color="#2563EB"
          />
        </div>

        <div
          className={`bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3 transition ${kpiHighlightCls}`}
        >
          <div>
            <p className="text-xs font-bold text-slate-500">
              PDF &amp; Button Clicks (
              {activeScrubPoint ? activeScrubPoint.label : activeOption.short})
            </p>
            <h3 className="text-3xl font-extrabold text-[#0A1944] mt-1 tabular-nums">
              {loading
                ? "..."
                : activeScrubPoint
                ? activeScrubPoint.clicks
                : summary.total_clicks}
            </h3>
            <p className="text-[11px] font-bold text-amber-500 mt-1 tabular-nums">
              {activeScrubPoint
                ? `${activeOption.short} Total: ${summary.total_clicks} clicks`
                : `Today: ${summary.today_clicks} clicks`}
            </p>
          </div>
          <MiniSparkline
            values={sparklineSeries.map((d) => d.clicks)}
            color="#F59E0B"
          />
        </div>

        <div
          className={`bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3 transition ${kpiHighlightCls}`}
        >
          <div>
            <p className="text-xs font-bold text-slate-500">
              Logged Downloads (
              {activeScrubPoint ? activeScrubPoint.label : activeOption.short})
            </p>
            <h3 className="text-3xl font-extrabold text-[#0A1944] mt-1 tabular-nums">
              {loading
                ? "..."
                : activeScrubPoint
                ? activeScrubPoint.downloads
                : summary.total_downloads}
            </h3>
            <p className="text-[11px] font-bold text-purple-500 mt-1 tabular-nums">
              {activeScrubPoint
                ? `${activeOption.short} Total: ${summary.total_downloads} dl`
                : `Today: ${summary.today_downloads} downloads`}
            </p>
          </div>
          <MiniSparkline
            values={sparklineSeries.map((d) => d.downloads)}
            color="#8B5CF6"
          />
        </div>

        <div
          className={`bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3 transition ${kpiHighlightCls}`}
        >
          <div>
            <p className="text-xs font-bold text-slate-500">
              Verified Razorpay Revenue (
              {activeScrubPoint ? activeScrubPoint.label : activeOption.short})
            </p>
            <h3 className="text-3xl font-extrabold text-emerald-500 mt-1 tabular-nums">
              {loading
                ? "..."
                : `₹${(activeScrubPoint
                    ? activeScrubPoint.revenue
                    : summary.real_revenue
                  ).toLocaleString("en-IN")}`}
            </h3>
            <p className="text-[11px] font-bold text-emerald-500/90 mt-1 tabular-nums">
              {activeScrubPoint
                ? `${activeOption.short} Total: ₹${summary.real_revenue.toLocaleString("en-IN")}`
                : `${summary.real_orders} real paid orders`}
            </p>
          </div>
          <MiniSparkline
            values={sparklineSeries.map((d) => d.revenue)}
            color="#10B981"
          />
        </div>
      </div>

      {/* 2. MAIN MULTI-LINE AREA CHART */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#0A1944]">
              📈 Daily Visits, Clicks &amp; Downloads Trend ({activeOption.label})
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Hover or click any date point (or drag the timeline bar below) to inspect exact numbers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowVisits((v) => !v)}
              className={`px-3 py-1 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                showVisits
                  ? "bg-blue-500/15 text-blue-600 border-blue-400/50"
                  : "bg-slate-50 text-slate-400 border-slate-200"
              }`}
            >
              ● Visits
            </button>
            <button
              type="button"
              onClick={() => setShowClicks((v) => !v)}
              className={`px-3 py-1 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                showClicks
                  ? "bg-amber-500/15 text-amber-600 border-amber-400/50"
                  : "bg-slate-50 text-slate-400 border-slate-200"
              }`}
            >
              ● Clicks
            </button>
            <button
              type="button"
              onClick={() => setShowDownloads((v) => !v)}
              className={`px-3 py-1 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                showDownloads
                  ? "bg-purple-500/15 text-purple-600 border-purple-400/50"
                  : "bg-slate-50 text-slate-400 border-slate-200"
              }`}
            >
              ● Downloads
            </button>
          </div>
        </div>

        {chartGeom.rawMax === 0 && !loading && (
          <div className="mb-3 bg-blue-500/10 border border-blue-400/30 text-blue-600 text-xs font-bold px-3.5 py-2 rounded-xl">
            ℹ️ Live tracking active hai — selected window ({activeOption.label})
            mein abhi 0 events record hue hain. Jaise hi koi student public
            website open ya download karega, graph automatically upar jayega.
          </div>
        )}

        <div className="relative w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartGeom.W} ${chartGeom.H}`}
            className="w-full min-w-[540px] h-64"
          >
            {/* Horizontal Grid Lines + Y Labels */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
              const val = Math.round(chartGeom.yMax * frac);
              const y =
                chartGeom.padT + chartGeom.plotH - frac * chartGeom.plotH;
              return (
                <g key={idx}>
                  <line
                    x1={chartGeom.padL}
                    y1={y}
                    x2={chartGeom.W - chartGeom.padR}
                    y2={y}
                    stroke="#94A3B8"
                    strokeOpacity="0.25"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chartGeom.padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748B"
                    fontWeight="700"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Area + Line Series */}
            {showVisits && series.length > 0 && (
              <>
                <path
                  d={chartGeom.visitsPath.area}
                  fill="#2563EB"
                  fillOpacity="0.12"
                />
                <path
                  d={chartGeom.visitsPath.line}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
            {showClicks && series.length > 0 && (
              <>
                <path
                  d={chartGeom.clicksPath.area}
                  fill="#F59E0B"
                  fillOpacity="0.12"
                />
                <path
                  d={chartGeom.clicksPath.line}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
            {showDownloads && series.length > 0 && (
              <>
                <path
                  d={chartGeom.downloadsPath.area}
                  fill="#8B5CF6"
                  fillOpacity="0.14"
                />
                <path
                  d={chartGeom.downloadsPath.line}
                  fill="none"
                  stroke="#8B5CF6"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {/* Data Points + X Labels + Hover & Click Scrub Hit Targets */}
            {series.map((pt, i) => {
              const x = chartGeom.xAt(i);
              const isLast = i === series.length - 1;
              const farFromLast =
                series.length - 1 - i >= Math.ceil(chartGeom.labelStep / 2);
              const showLabel =
                days <= 7 ||
                isLast ||
                (i % chartGeom.labelStep === 0 && farFromLast);
              const isHov = hoveredIdx === i;
              const isScrubbed = safeScrubIdx === i;
              const isActive = isHov || isScrubbed;
              const dotRadius =
                days >= 60 ? (isActive ? 5.5 : 0) : isActive ? 5.5 : 3.2;

              return (
                <g key={pt.date}>
                  {isScrubbed && (
                    <line
                      x1={x}
                      y1={chartGeom.padT}
                      x2={x}
                      y2={chartGeom.padT + chartGeom.plotH}
                      stroke="#F59E0B"
                      strokeWidth="1.8"
                      strokeDasharray="4 3"
                    />
                  )}
                  {isHov && !isScrubbed && (
                    <line
                      x1={x}
                      y1={chartGeom.padT}
                      x2={x}
                      y2={chartGeom.padT + chartGeom.plotH}
                      stroke="#94A3B8"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                  )}
                  {showVisits && dotRadius > 0 && (
                    <circle
                      cx={x}
                      cy={chartGeom.yAt(pt.visits)}
                      r={dotRadius}
                      fill="#2563EB"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  )}
                  {showClicks && dotRadius > 0 && (
                    <circle
                      cx={x}
                      cy={chartGeom.yAt(pt.clicks)}
                      r={dotRadius}
                      fill="#F59E0B"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  )}
                  {showDownloads && dotRadius > 0 && (
                    <circle
                      cx={x}
                      cy={chartGeom.yAt(pt.downloads)}
                      r={dotRadius}
                      fill="#8B5CF6"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  )}
                  {showLabel && (
                    <text
                      x={x}
                      y={chartGeom.H - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fill={isScrubbed ? "#F59E0B" : "#64748B"}
                      fontWeight="700"
                    >
                      {pt.label}
                    </text>
                  )}
                  <rect
                    x={x - chartGeom.plotW / Math.max(1, series.length) / 2}
                    y={chartGeom.padT}
                    width={chartGeom.plotW / Math.max(1, series.length)}
                    height={chartGeom.plotH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => {
                      if (series.length > 1) {
                        setScrubIdx(i === series.length - 1 ? null : i);
                      }
                    }}
                  />
                </g>
              );
            })}
          </svg>

          {/* Interactive Hover / Scrubber Readout Bar */}
          {activeReadoutIdx !== null && series[activeReadoutIdx] && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-4 bg-[#0B1120] border border-slate-700/80 text-white text-xs font-bold py-2 px-4 rounded-xl tabular-nums">
              <span className="text-blue-300">
                📅 {series[activeReadoutIdx].label}
              </span>
              <span>🔵 Visits: {series[activeReadoutIdx].visits}</span>
              <span>🟠 Clicks: {series[activeReadoutIdx].clicks}</span>
              <span>🟣 Downloads: {series[activeReadoutIdx].downloads}</span>
              <span>🟢 Revenue: ₹{series[activeReadoutIdx].revenue}</span>
            </div>
          )}
        </div>
      </div>

      {/* 2.5 MONTH-BY-MONTH BREAKDOWN (Automatically shown for 1M / 2M / 3M) */}
      {days >= 30 && monthlySeries.length > 0 && (
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944]">
              🗓️ Month-wise Summary ({activeOption.label})
            </h3>
            <span className="text-[11px] font-bold text-slate-400">
              {monthlySeries.length}{" "}
              {monthlySeries.length === 1 ? "Month" : "Months"}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {monthlySeries.map((m) => (
              <div
                key={m.month}
                className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#0A1944]">
                    {m.label}
                  </span>
                  <span className="text-[11px] font-extrabold text-emerald-600 bg-emerald-500/15 px-2 py-0.5 rounded-full tabular-nums">
                    ₹{m.revenue.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="bg-white rounded-xl py-2 border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400">
                      Visits
                    </p>
                    <p className="text-sm font-extrabold text-blue-600 tabular-nums">
                      {m.visits}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl py-2 border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400">
                      Clicks
                    </p>
                    <p className="text-sm font-extrabold text-amber-500 tabular-nums">
                      {m.clicks}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl py-2 border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400">DL</p>
                    <p className="text-sm font-extrabold text-purple-600 tabular-nums">
                      {m.downloads}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. DONUT CHARTS + DEVICE & BROWSER STATS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Traffic by Section Donut */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944] mb-4">
            🧭 Visits by Website Section
          </h3>
          <DonutChart
            segments={sectionSegments}
            centerTitle={String(summary.total_visits)}
            centerSub="Total Visits"
          />
        </div>

        {/* Premium vs Free Students Donut */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944] mb-4">
            👑 Students Plan Split
          </h3>
          <DonutChart
            segments={studentSegments}
            centerTitle={String(totalUsers)}
            centerSub="Students"
          />
        </div>

        {/* Device & Browser Stats */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944]">
            📱 Device &amp; Browser Stats
          </h3>

          <div className="space-y-2.5">
            {(
              data?.device_stats || [
                { name: "Mobile", count: 0 },
                { name: "Desktop", count: 0 },
              ]
            ).map((d) => {
              const pct =
                totalDeviceHits > 0
                  ? Math.round((d.count / totalDeviceHits) * 100)
                  : 0;
              return (
                <div key={d.name}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-slate-700">
                      {d.name === "Mobile" ? "📱 Mobile" : "💻 Desktop"}
                    </span>
                    <span className="text-slate-900 tabular-nums">
                      {d.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        d.name === "Mobile" ? "bg-emerald-500" : "bg-blue-600"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            {(data?.browser_stats || []).map((b) => {
              const pct =
                totalBrowserHits > 0
                  ? Math.round((b.count / totalBrowserHits) * 100)
                  : 0;
              return (
                <div
                  key={b.name}
                  className="flex items-center justify-between text-xs font-bold"
                >
                  <span className="text-slate-600">{b.name}</span>
                  <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-full text-[11px] tabular-nums">
                    {b.count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. BRANCH CONTENT BAR CHART + TOP ITEMS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Branch Bar Chart */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944] mb-4">
            📚 Branch-wise Content (Notes + PYQs)
          </h3>
          <div className="flex items-end justify-between gap-2 h-44 pt-4">
            {branchStats.map((b) => {
              const total = b.totalNotes + b.pyqs;
              const hPct =
                total === 0
                  ? 4
                  : Math.max(12, Math.round((total / maxBranchTotal) * 100));
              return (
                <div
                  key={b.label}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <span className="text-[11px] font-extrabold text-[#0A1944] tabular-nums">
                    {total}
                  </span>
                  <div className="w-full max-w-[34px] bg-slate-100 rounded-t-xl h-32 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-xl transition-all ${
                        total === 0
                          ? "bg-slate-300/60"
                          : "bg-gradient-to-t from-blue-700 to-indigo-500"
                      }`}
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-extrabold text-slate-600 text-center leading-tight">
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Clicked / Downloaded Items */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944] mb-4">
            🔥 Top Clicked &amp; Downloaded PDFs
          </h3>
          {data?.top_items && data.top_items.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {data.top_items.map((item, idx) => (
                <div
                  key={idx}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-extrabold text-slate-800 truncate">
                    {idx + 1}. {item.title}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="bg-amber-500/15 text-amber-600 font-bold px-2 py-0.5 rounded-full">
                      {item.clicks} clicks
                    </span>
                    <span className="bg-purple-500/15 text-purple-600 font-bold px-2 py-0.5 rounded-full">
                      {item.downloads} dl
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-xs font-bold text-slate-400">
              Abhi 0 clicks / downloads record hue hain. Jaise hi students PDF
              kholenge, yahan live rank dikhegi.
            </div>
          )}
        </div>
      </div>

      {/* 5. LIVE EVENT LOG TABLE */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944]">
            🕒 Live Activity Stream (Latest {logLimit} Events)
          </h3>
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
            {([15, 30, 50] as const).map((lim) => (
              <button
                key={lim}
                type="button"
                onClick={() => setLogLimit(lim)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold transition cursor-pointer ${
                  logLimit === lim
                    ? "bg-white text-[#0A1944] shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {lim}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 px-2">Type</th>
                <th className="py-2.5 px-2">Page / Item</th>
                <th className="py-2.5 px-2">User</th>
                <th className="py-2.5 px-2">Device / Browser</th>
                <th className="py-2.5 px-2 text-right">Time (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recent_logs || []).map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        ev.type === "payment"
                          ? "bg-green-500/15 text-green-600"
                          : ev.type === "download"
                          ? "bg-purple-500/15 text-purple-600"
                          : ev.type === "click"
                          ? "bg-amber-500/15 text-amber-600"
                          : "bg-blue-500/15 text-blue-600"
                      }`}
                    >
                      {ev.type}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 font-bold text-slate-800 max-w-[260px] truncate">
                    {ev.title || ev.page}
                    {ev.amount > 0 ? ` (₹${ev.amount})` : ""}
                  </td>
                  <td className="py-2.5 px-2 text-slate-600">{ev.email}</td>
                  <td className="py-2.5 px-2 text-slate-500">
                    {ev.device} • {ev.browser}
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-500 font-semibold whitespace-nowrap">
                    {ev.time}
                  </td>
                </tr>
              ))}
              {(!data?.recent_logs || data.recent_logs.length === 0) && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-slate-400 font-bold"
                  >
                    Abhi koi live visit/click/download event nahi aaya hai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. FLOATING LIVE TIMELINE SCRUBBER (Obsidian Glass Bar) */}
      {series.length > 1 && (
        <div className="sticky bottom-4 z-30 mx-auto max-w-3xl">
          <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white border border-slate-700/80 shadow-2xl rounded-2xl px-4 py-3 flex flex-col sm:flex-row items-center gap-3">
            {/* Live / History Status Pill */}
            <div className="flex items-center gap-2 shrink-0">
              {activeScrubPoint ? (
                <>
                  <span className="inline-flex items-center gap-1.5 bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                    ⏪ History · {activeScrubPoint.label}
                  </span>
                  <button
                    type="button"
                    onClick={handleBackToLive}
                    className="bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-extrabold px-2.5 py-1 rounded-full transition cursor-pointer"
                  >
                    ● Back to Live
                  </button>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE · {activeOption.short}
                </span>
              )}
            </div>

            {/* Interactive Timeline Range Slider */}
            <div className="flex-1 w-full flex items-center gap-2.5">
              <span className="text-[10px] font-bold text-slate-400 shrink-0 tabular-nums">
                {series[0]?.label}
              </span>
              <input
                type="range"
                aria-label="Analytics timeline scrubber"
                min={0}
                max={series.length - 1}
                value={safeScrubIdx ?? series.length - 1}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setScrubIdx(val >= series.length - 1 ? null : val);
                }}
                className="w-full accent-blue-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
              />
              <span className="text-[10px] font-bold text-slate-400 shrink-0 tabular-nums">
                {series[series.length - 1]?.label}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
