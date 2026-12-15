"use client";

import React from "react";

const BRANCH_OPTIONS = [
  { slug: "cse", label: "CSE" },
  { slug: "cse-ds", label: "CSE-DS" },
  { slug: "cse-aiml", label: "CSE-AIML" },
  { slug: "it", label: "IT" },
  { slug: "ece", label: "ECE" },
  { slug: "me", label: "ME" },
  { slug: "ce", label: "CE" },
  { slug: "ee", label: "EE" },
];

const ALL_SLUGS = BRANCH_OPTIONS.map((b) => b.slug);
const SLUG_SET = new Set(ALL_SLUGS);
const CSE_CLUSTER = ["cse", "cse-ds", "cse-aiml", "it"];

function parseSelectedSlugs(raw: string): string[] {
    const cleaned = (raw || "").trim().toLowerCase();
    if (!cleaned) return [];
    if (cleaned === "all" || cleaned === "all-branches" || cleaned === "all_branches") {
        return [...ALL_SLUGS];
    }
    const seen = new Set<string>();
    const out: string[] = [];
    for (const part of cleaned.split(",")) {
        const slug = part.trim();
        if (SLUG_SET.has(slug) && !seen.has(slug)) {
        seen.add(slug);
        out.push(slug);
        }
    }
    return out;
    }

function serializeSlugs(slugs: string[], uppercase: boolean): string {
    const ordered = ALL_SLUGS.filter((s) => slugs.includes(s));
    if (ordered.length === 0) return "";
    if (ordered.length === ALL_SLUGS.length) return uppercase ? "ALL" : "all";
    return uppercase ? ordered.map((s) => s.toUpperCase()).join(",") : ordered.join(",");
    }

    export default function BranchMultiSelect({
    value,
    onChange,
    uppercase = false,
    label = "Branch (Select 1, Multiple, or All Branches)",
    }: {
    value: string;
    onChange: (nextValue: string) => void;
    uppercase?: boolean;
    label?: string;
    }) {
    const selected = parseSelectedSlugs(value);
    const isAllSelected = selected.length === ALL_SLUGS.length;
    const isCseClusterSelected =
        selected.length === CSE_CLUSTER.length &&
        CSE_CLUSTER.every((s) => selected.includes(s));

    const toggleAll = () => {
        if (isAllSelected) {
        onChange("");
        } else {
        onChange(uppercase ? "ALL" : "all");
        }
    };

    const selectCseCluster = () => {
        if (isCseClusterSelected) {
        onChange("");
        } else {
        onChange(serializeSlugs(CSE_CLUSTER, uppercase));
        }
    };

    const toggleBranch = (slug: string) => {
        const next = selected.includes(slug)
        ? selected.filter((s) => s !== slug)
        : [...selected, slug];
        onChange(serializeSlugs(next, uppercase));
    };

    return (
        <div className="space-y-2">
        <label className="block text-xs font-bold text-gray-700">{label}</label>

        {/* Quick 1-Tap Presets */}
        <div className="flex flex-wrap gap-1.5">
            <button
            type="button"
            onClick={toggleAll}
            aria-pressed={isAllSelected}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                isAllSelected
                ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                : "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
            }`}
            >
            {isAllSelected ? "✓ " : ""}All Branches (1st Year)
            </button>

            <button
            type="button"
            onClick={selectCseCluster}
            aria-pressed={isCseClusterSelected}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                isCseClusterSelected
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
            }`}
            >
            {isCseClusterSelected ? "✓ " : ""}CSE Cluster (4)
            </button>
        </div>

        {/* Individual Branch Chips */}
        <div className="grid grid-cols-4 gap-1.5">
            {BRANCH_OPTIONS.map((b) => {
            const active = selected.includes(b.slug);
            return (
                <button
                key={b.slug}
                type="button"
                onClick={() => toggleBranch(b.slug)}
                aria-pressed={active}
                className={`py-2 px-1 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                    active
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
                >
                {b.label}
                </button>
            );
            })}
        </div>

        {/* Live Selection Preview */}
        <p
            className={`text-[11px] font-bold ${
            selected.length === 0 ? "text-red-500" : "text-emerald-600"
            }`}
        >
            {selected.length === 0
            ? "⚠️ Kam se kam 1 branch select karein"
            : isAllSelected
            ? "✅ Sabhi 8 Branches (1st Year Common) mein dikhega"
            : `✅ Selected (${selected.length}): ${selected
                .map((s) => s.toUpperCase())
                .join(", ")}`}
        </p>
        </div>
    );
}