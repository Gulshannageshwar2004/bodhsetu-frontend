"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";

const API_BASE = "https://bodhsetu-backend.onrender.com";

interface DailyPoint {
    date: string;
    label: string;
    visits: number;
    clicks: number;
    downloads: number;
    revenue: number;
}

interface AnalyticsPayload {
    days: number;
    summary: {
        total_visits: number;
        unique_visitors: number;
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
    branchStats: { label: string; totalNotes: number; premiumNotes: number; pyqs: number }[];
}

    // Mini Sparkline SVG (Safe at 0!)
    function MiniSparkline({ values, color }: { values: number[]; color: string }) {
    const w = 120;
    const h = 38;
    const maxVal = Math.max(1, ...values);
    const pts = values.map((v, i) => {
        const x = values.length <= 1 ? w : (i / (values.length - 1)) * w;
        const y = h - 4 - (v / maxVal) * (h - 10);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const linePath = pts.length ? `M ${pts.join(" L ")}` : `M 0,${h - 4} L ${w},${h - 4}`;
    const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;

    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-28 h-10 overflow-visible">
        <path d={areaPath} fill={color} fillOpacity="0.16" />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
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
            <circle cx="70" cy="70" r={r} fill="none" stroke="#E2E8F0" strokeWidth="18" />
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
            <span className="text-xl font-extrabold text-[#0A1944]">{centerTitle}</span>
            <span className="text-[10px] font-bold text-slate-400">{centerSub}</span>
            </div>
        </div>

        <div className="flex-1 w-full space-y-2">
            {segments.map((seg) => {
            const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
            return (
                <div key={seg.label} className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                    {seg.label}
                </span>
                <span className="text-slate-900">
                    {seg.value} <span className="text-slate-400 font-semibold">({pct}%)</span>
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
    const [days, setDays] = useState<7 | 30>(7);
    const [data, setData] = useState<AnalyticsPayload | null>(null);
    const [loading, setLoading] = useState(true);
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

    // Series toggles for Main Graph
    const [showVisits, setShowVisits] = useState(true);
    const [showClicks, setShowClicks] = useState(true);
    const [showDownloads, setShowDownloads] = useState(true);

    const fetchAnalytics = useCallback(async () => {
        setLoading(true);
        try {
        const res = await fetch(`${API_BASE}/api/admin/analytics?days=${days}`, {
            headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
            const json = await res.json();
            setData(json);
        }
        } catch (e) {
        console.error("Analytics fetch error", e);
        } finally {
        setLoading(false);
        }
    }, [adminToken, days]);

    useEffect(() => {
        fetchAnalytics();
    }, [fetchAnalytics]);

    const series = data?.daily_series || [];
    const summary = data?.summary || {
        total_visits: 0,
        unique_visitors: 0,
        total_clicks: 0,
        total_downloads: 0,
        real_revenue: 0,
        real_orders: 0,
        today_visits: 0,
        today_clicks: 0,
        today_downloads: 0,
        today_revenue: 0,
    };

    // Multi-Line Main SVG Chart Calculations (Safe when all values are 0)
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
        series.length <= 1 ? padL + plotW / 2 : padL + (i / (series.length - 1)) * plotW;
        const yAt = (val: number) => padT + plotH - (val / yMax) * plotH;

        const buildPath = (key: "visits" | "clicks" | "downloads") => {
        if (!series.length) return { line: "", area: "" };
        const coords = series.map((d, i) => `${xAt(i).toFixed(1)},${yAt(d[key]).toFixed(1)}`);
        const line = `M ${coords.join(" L ")}`;
        const area = `${line} L ${xAt(series.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L ${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
        return { line, area };
        };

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
        xAt,
        yAt,
        visitsPath: buildPath("visits"),
        clicksPath: buildPath("clicks"),
        downloadsPath: buildPath("downloads"),
        };
    }, [series, showVisits, showClicks, showDownloads]);

    const sectionColors: Record<string, string> = {
        Home: "#2563EB",
        Notes: "#10B981",
        Books: "#8B5CF6",
        PYQ: "#F59E0B",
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

    const totalDeviceHits = (data?.device_stats || []).reduce((a, b) => a + b.count, 0);
    const totalBrowserHits = (data?.browser_stats || []).reduce((a, b) => a + b.count, 0);
    const maxBranchTotal = Math.max(1, ...branchStats.map((b) => b.totalNotes + b.pyqs));

    return (
        <div className="space-y-6">
        {/* Header Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
            <h2 className="text-2xl font-extrabold text-[#0A1944]">📊 Real-Time Traffic & Analytics</h2>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">
                100% live PostgreSQL tracking (IST) — Zero activity par graph strictly 0 dikhata hai.
            </p>
            </div>
            <div className="flex items-center gap-2">
            <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                {([7, 30] as const).map((d) => (
                <button
                    key={d}
                    onClick={() => setDays(d)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    days === d ? "bg-[#0A1944] text-white" : "text-slate-600 hover:text-slate-900"
                    }`}
                >
                    Last {d} Days
                </button>
                ))}
            </div>
            <button
                onClick={fetchAnalytics}
                className="bg-white hover:bg-blue-50 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-extrabold text-blue-700 shadow-sm cursor-pointer"
            >
                🔄 Refresh
            </button>
            </div>
        </div>

        {/* 1. FOUR SPARKLINE KPI CARDS (Able Pro Style) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
            <div>
                <p className="text-xs font-bold text-slate-500">Page Visits ({days}d)</p>
                <h3 className="text-3xl font-extrabold text-[#0A1944] mt-1">
                {loading ? "..." : summary.total_visits}
                </h3>
                <p className="text-[11px] font-bold text-blue-600 mt-1">
                Today: {summary.today_visits} • Unique: {summary.unique_visitors}
                </p>
            </div>
            <MiniSparkline values={series.map((d) => d.visits)} color="#2563EB" />
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
            <div>
                <p className="text-xs font-bold text-slate-500">PDF & Button Clicks ({days}d)</p>
                <h3 className="text-3xl font-extrabold text-[#0A1944] mt-1">
                {loading ? "..." : summary.total_clicks}
                </h3>
                <p className="text-[11px] font-bold text-amber-600 mt-1">
                Today: {summary.today_clicks} clicks
                </p>
            </div>
            <MiniSparkline values={series.map((d) => d.clicks)} color="#F59E0B" />
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
            <div>
                <p className="text-xs font-bold text-slate-500">Logged Downloads ({days}d)</p>
                <h3 className="text-3xl font-extrabold text-[#0A1944] mt-1">
                {loading ? "..." : summary.total_downloads}
                </h3>
                <p className="text-[11px] font-bold text-purple-600 mt-1">
                Today: {summary.today_downloads} downloads
                </p>
            </div>
            <MiniSparkline values={series.map((d) => d.downloads)} color="#8B5CF6" />
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
            <div>
                <p className="text-xs font-bold text-slate-500">Verified Razorpay Revenue</p>
                <h3 className="text-3xl font-extrabold text-green-700 mt-1">
                {loading ? "..." : `₹${summary.real_revenue.toLocaleString("en-IN")}`}
                </h3>
                <p className="text-[11px] font-bold text-green-600 mt-1">
                {summary.real_orders} real paid orders
                </p>
            </div>
            <MiniSparkline values={series.map((d) => d.revenue)} color="#10B981" />
            </div>
        </div>

        {/* 2. MAIN MULTI-LINE AREA CHART (Jet Admin Style) */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
            <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#0A1944]">
                📈 Daily Visits, Clicks & Downloads Trend
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                Hover on any date point to inspect exact numbers.
                </p>
            </div>
            <div className="flex flex-wrap gap-2">
                <button
                onClick={() => setShowVisits((v) => !v)}
                className={`px-3 py-1 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                    showVisits ? "bg-blue-50 text-blue-700 border-blue-300" : "bg-slate-50 text-slate-400 border-slate-200"
                }`}
                >
                ● Visits
                </button>
                <button
                onClick={() => setShowClicks((v) => !v)}
                className={`px-3 py-1 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                    showClicks ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-slate-50 text-slate-400 border-slate-200"
                }`}
                >
                ● Clicks
                </button>
                <button
                onClick={() => setShowDownloads((v) => !v)}
                className={`px-3 py-1 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                    showDownloads ? "bg-purple-50 text-purple-700 border-purple-300" : "bg-slate-50 text-slate-400 border-slate-200"
                }`}
                >
                ● Downloads
                </button>
            </div>
            </div>

            {chartGeom.rawMax === 0 && !loading && (
            <div className="mb-3 bg-blue-50/70 border border-blue-200/70 text-blue-800 text-xs font-bold px-3.5 py-2 rounded-xl">
                ℹ️ Live tracking active hai — pichhle {days} dinon mein abhi 0 events record hue hain. Jaise hi koi student public website open ya download karega, graph automatically upar jayega.
            </div>
            )}

            <div className="relative w-full overflow-x-auto">
            <svg viewBox={`0 0 ${chartGeom.W} ${chartGeom.H}`} className="w-full min-w-[540px] h-64">
                {/* Horizontal Grid Lines + Y Labels */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                const val = Math.round(chartGeom.yMax * frac);
                const y = chartGeom.padT + chartGeom.plotH - frac * chartGeom.plotH;
                return (
                    <g key={idx}>
                    <line
                    x1={chartGeom.padL}
                    y1={y}
                    x2={chartGeom.W - chartGeom.padR}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray="4 4"
                    />
                    <text x={chartGeom.padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B" fontWeight="700">
                        {val}
                    </text>
                    </g>
                );
                })}

                {/* Area + Line Series */}
                {showVisits && series.length > 0 && (
                <>
                    <path d={chartGeom.visitsPath.area} fill="#2563EB" fillOpacity="0.10" />
                    <path d={chartGeom.visitsPath.line} fill="none" stroke="#2563EB" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                </>
                )}
                {showClicks && series.length > 0 && (
                <>
                    <path d={chartGeom.clicksPath.area} fill="#F59E0B" fillOpacity="0.10" />
                    <path d={chartGeom.clicksPath.line} fill="none" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </>
                )}
                {showDownloads && series.length > 0 && (
                <>
                    <path d={chartGeom.downloadsPath.area} fill="#8B5CF6" fillOpacity="0.12" />
                    <path d={chartGeom.downloadsPath.line} fill="none" stroke="#8B5CF6" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </>
                )}

                {/* Data Points + X Labels + Hover Hit Targets */}
                {series.map((pt, i) => {
                const x = chartGeom.xAt(i);
                const showLabel = days === 7 || i % 4 === 0 || i === series.length - 1;
                const isHov = hoveredIdx === i;
                return (
                    <g key={pt.date}>
                    {isHov && (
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
                    {showVisits && (
                        <circle cx={x} cy={chartGeom.yAt(pt.visits)} r={isHov ? 5 : 3.2} fill="#2563EB" stroke="#fff" strokeWidth="1.5" />
                    )}
                    {showClicks && (
                        <circle cx={x} cy={chartGeom.yAt(pt.clicks)} r={isHov ? 5 : 3.2} fill="#F59E0B" stroke="#fff" strokeWidth="1.5" />
                    )}
                    {showDownloads && (
                        <circle cx={x} cy={chartGeom.yAt(pt.downloads)} r={isHov ? 5 : 3.2} fill="#8B5CF6" stroke="#fff" strokeWidth="1.5" />
                    )}
                    {showLabel && (
                        <text
                        x={x}
                        y={chartGeom.H - 10}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#64748B"
                        fontWeight="700"
                        >
                        {pt.label}
                        </text>
                    )}
                    <rect
                        x={x - (chartGeom.plotW / Math.max(1, series.length)) / 2}
                        y={chartGeom.padT}
                        width={chartGeom.plotW / Math.max(1, series.length)}
                        height={chartGeom.plotH}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(i)}
                        onMouseLeave={() => setHoveredIdx(null)}
                    />
                    </g>
                );
                })}
            </svg>

            {/* Interactive Hover Readout Bar */}
            {hoveredIdx !== null && series[hoveredIdx] && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-4 bg-[#0A1944] text-white text-xs font-bold py-2 px-4 rounded-xl">
                <span className="text-blue-200">📅 {series[hoveredIdx].label}</span>
                <span>🔵 Visits: {series[hoveredIdx].visits}</span>
                <span>🟠 Clicks: {series[hoveredIdx].clicks}</span>
                <span>🟣 Downloads: {series[hoveredIdx].downloads}</span>
                <span>🟢 Revenue: ₹{series[hoveredIdx].revenue}</span>
                </div>
            )}
            </div>
        </div>

        {/* 3. DONUT CHARTS + DEVICE & BROWSER STATS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Traffic by Section Donut */}
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
            <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944] mb-4">🧭 Visits by Website Section</h3>
            <DonutChart
                segments={sectionSegments}
                centerTitle={String(summary.total_visits)}
                centerSub="Total Visits"
            />
            </div>

            {/* Premium vs Free Students Donut */}
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
            <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944] mb-4">👑 Students Plan Split</h3>
            <DonutChart
                segments={studentSegments}
                centerTitle={String(totalUsers)}
                centerSub="Students"
            />
            </div>

            {/* Device & Browser Stats */}
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944]">📱 Device & Browser Stats</h3>

            <div className="space-y-2.5">
                {(data?.device_stats || [{ name: "Mobile", count: 0 }, { name: "Desktop", count: 0 }]).map((d) => {
                const pct = totalDeviceHits > 0 ? Math.round((d.count / totalDeviceHits) * 100) : 0;
                return (
                    <div key={d.name}>
                    <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-slate-700">{d.name === "Mobile" ? "📱 Mobile" : "💻 Desktop"}</span>
                        <span className="text-slate-900">{d.count} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                        className={`h-full rounded-full ${d.name === "Mobile" ? "bg-emerald-500" : "bg-blue-600"}`}
                        style={{ width: `${pct}%` }}
                        />
                    </div>
                    </div>
                );
                })}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
                {(data?.browser_stats || []).map((b) => {
                const pct = totalBrowserHits > 0 ? Math.round((b.count / totalBrowserHits) * 100) : 0;
                return (
                    <div key={b.name} className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-600">{b.name}</span>
                    <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-full text-[11px]">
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
            <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944] mb-4">📚 Branch-wise Content (Notes + PYQs)</h3>
            <div className="flex items-end justify-between gap-2 h-44 pt-4">
                {branchStats.map((b) => {
                const total = b.totalNotes + b.pyqs;
                const hPct = total === 0 ? 4 : Math.max(12, Math.round((total / maxBranchTotal) * 100));
                return (
                    <div key={b.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-extrabold text-[#0A1944]">{total}</span>
                    <div className="w-full max-w-[34px] bg-slate-100 rounded-t-xl h-32 flex items-end overflow-hidden">
                        <div
                        className={`w-full rounded-t-xl transition-all ${total === 0 ? "bg-slate-200" : "bg-gradient-to-t from-blue-700 to-indigo-500"}`}
                        style={{ height: `${hPct}%` }}
                        />
                    </div>
                    <span className="text-[10px] font-extrabold text-slate-600 text-center leading-tight">{b.label}</span>
                    </div>
                );
                })}
            </div>
            </div>

            {/* Top Clicked / Downloaded Items */}
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
            <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944] mb-4">🔥 Top Clicked & Downloaded PDFs</h3>
            {data?.top_items && data.top_items.length > 0 ? (
                <div className="divide-y divide-slate-100">
                {data.top_items.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <span className="font-extrabold text-slate-800 truncate">{idx + 1}. {item.title}</span>
                    <div className="flex items-center gap-2 shrink-0">
                        <span className="bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded-full">{item.clicks} clicks</span>
                        <span className="bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded-full">{item.downloads} dl</span>
                    </div>
                    </div>
                ))}
                </div>
            ) : (
                <div className="py-12 text-center text-xs font-bold text-slate-400">
                Abhi 0 clicks / downloads record hue hain. Jaise hi students PDF kholenge, yahan live rank dikhegi.
                </div>
            )}
            </div>
        </div>

        {/* 5. LIVE EVENT LOG TABLE */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm">
            <h3 className="text-sm sm:text-base font-extrabold text-[#0A1944] mb-3">🕒 Live Activity Stream (Latest 15 Events)</h3>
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
                            ? "bg-green-100 text-green-700"
                            : ev.type === "download"
                            ? "bg-purple-100 text-purple-700"
                            : ev.type === "click"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-blue-100 text-blue-700"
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
                    <td className="py-2.5 px-2 text-slate-500">{ev.device} • {ev.browser}</td>
                    <td className="py-2.5 px-2 text-right text-slate-500 font-semibold whitespace-nowrap">{ev.time}</td>
                    </tr>
                ))}
                {(!data?.recent_logs || data.recent_logs.length === 0) && (
                    <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 font-bold">
                        Abhi koi live visit/click/download event nahi aaya hai.
                    </td>
                    </tr>
                )}
                </tbody>
            </table>
            </div>
        </div>
        </div>
    );
}