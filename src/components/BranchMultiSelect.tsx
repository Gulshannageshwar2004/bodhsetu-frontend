"use client";

import React, { useState, useMemo, useEffect } from "react";

interface BranchOption {
  slug: string;
  label: string;
}

interface CourseGroup {
  id: string;
  name: string;
  shortName: string;
  allToken: string;
  allLabel: string;
  branches: BranchOption[];
}

const COURSE_GROUPS: CourseGroup[] = [
  {
    id: "btech",
    name: "B.Tech / Engineering",
    shortName: "B.Tech",
    allToken: "all",
    allLabel: "All B.Tech (1st Yr)",
    branches: [
      { slug: "cse", label: "CSE" },
      { slug: "cse-ds", label: "CSE-DS" },
      { slug: "cse-aiml", label: "CSE-AIML" },
      { slug: "it", label: "IT" },
      { slug: "ece", label: "ECE" },
      { slug: "me", label: "ME" },
      { slug: "ce", label: "CE" },
      { slug: "ee", label: "EE" },
    ],
  },
  {
    id: "polytechnic",
    name: "Polytechnic (Diploma)",
    shortName: "Polytechnic",
    allToken: "poly-all",
    allLabel: "All Polytechnic",
    branches: [
      { slug: "poly-cse", label: "Diploma CSE" },
      { slug: "poly-me", label: "Diploma ME" },
      { slug: "poly-ce", label: "Diploma CE" },
      { slug: "poly-ee", label: "Diploma EE" },
      { slug: "poly-ece", label: "Diploma ECE" },
      { slug: "poly-it", label: "Diploma IT" },
    ],
  },
  {
    id: "pharmacy",
    name: "Pharmacy",
    shortName: "Pharmacy",
    allToken: "pharmacy-all",
    allLabel: "All Pharmacy",
    branches: [
      { slug: "b-pharm", label: "B.Pharm" },
      { slug: "d-pharm", label: "D.Pharm" },
      { slug: "m-pharm", label: "M.Pharm" },
      { slug: "pharmaceutics", label: "Pharmaceutics" },
      { slug: "pharmacology", label: "Pharmacology" },
      { slug: "pharm-chem", label: "Pharm. Chem" },
    ],
  },
  {
    id: "mba",
    name: "MBA",
    shortName: "MBA",
    allToken: "mba-all",
    allLabel: "All MBA",
    branches: [
      { slug: "mba-core", label: "MBA Core" },
      { slug: "mba-marketing", label: "Marketing" },
      { slug: "mba-finance", label: "Finance" },
      { slug: "mba-hr", label: "HR" },
      { slug: "mba-operations", label: "Operations" },
      { slug: "mba-analytics", label: "Analytics / IT" },
    ],
  },
  {
    id: "mtech",
    name: "M.Tech",
    shortName: "M.Tech",
    allToken: "mtech-all",
    allLabel: "All M.Tech",
    branches: [
      { slug: "mtech-cse", label: "M.Tech CSE" },
      { slug: "mtech-ds-ai", label: "M.Tech DS & AI" },
      { slug: "mtech-vlsi", label: "M.Tech VLSI" },
      { slug: "mtech-me", label: "M.Tech ME" },
      { slug: "mtech-ce", label: "M.Tech CE" },
      { slug: "mtech-ee", label: "M.Tech EE" },
    ],
  },
  {
    id: "nursing",
    name: "Nursing",
    shortName: "Nursing",
    allToken: "nursing-all",
    allLabel: "All Nursing",
    branches: [
      { slug: "bsc-nursing", label: "B.Sc Nursing" },
      { slug: "gnm-nursing", label: "GNM Nursing" },
      { slug: "anm-nursing", label: "ANM Nursing" },
      { slug: "pb-bsc-nursing", label: "Post Basic B.Sc" },
      { slug: "msc-nursing", label: "M.Sc Nursing" },
    ],
  },
];

const CSE_CLUSTER = ["cse", "cse-ds", "cse-aiml", "it"];

const LABEL_MAP: Record<string, string> = Object.fromEntries(
  COURSE_GROUPS.flatMap((g) => [
    [g.allToken, g.allLabel],
    ...g.branches.map((b) => [b.slug, b.label]),
  ])
);

const ALL_BRANCH_OPTIONS: (BranchOption & { courseName: string; groupId: string })[] =
  COURSE_GROUPS.flatMap((g) =>
    g.branches.map((b) => ({
      ...b,
      courseName: g.shortName,
      groupId: g.id,
    }))
  );

function normalizeTokens(raw: string): string[] {
  const cleaned = String(raw || "").trim().toLowerCase();
  if (!cleaned) return [];
  const out: string[] = [];
  const seen = new Set<string>();

  for (const part of cleaned.split(",")) {
    let tok = part.trim();
    if (!tok) continue;
    if (tok === "all-branches" || tok === "all_branches") tok = "all";
    if (!seen.has(tok)) {
      seen.add(tok);
      out.push(tok);
    }
  }
  return out;
}

function detectInitialCourse(tokens: string[]): string {
  for (const tok of tokens) {
    const match = COURSE_GROUPS.find(
      (g) => g.allToken === tok || g.branches.some((b) => b.slug === tok)
    );
    if (match) return match.id;
  }
  return "btech";
}

interface BranchMultiSelectProps {
  value: string;
  onChange: (value: string) => void;
  uppercase?: boolean;
}

export default function BranchMultiSelect({
  value,
  onChange,
  uppercase = false,
}: BranchMultiSelectProps) {
  const tokens = useMemo(() => normalizeTokens(value), [value]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeCourseId, setActiveCourseId] = useState<string>(() =>
    detectInitialCourse(tokens)
  );
  const [searchQuery, setSearchQuery] = useState("");

  // Sync active tab when editing an existing note/PYQ from another course
  useEffect(() => {
    if (!isOpen && tokens.length > 0) {
      setActiveCourseId(detectInitialCourse(tokens));
    }
  }, [value, isOpen, tokens]);

  const emitTokens = (nextTokens: string[]) => {
    const unique = Array.from(new Set(nextTokens.filter(Boolean)));
    const formatted = uppercase
      ? unique.map((t) => t.toUpperCase()).join(",")
      : unique.join(",");
    onChange(formatted);
  };

  const activeGroup =
    COURSE_GROUPS.find((g) => g.id === activeCourseId) || COURSE_GROUPS[0];

  const isBranchSelected = (slug: string, group: CourseGroup) => {
    return tokens.includes(group.allToken) || tokens.includes(slug);
  };

  const getCourseSelectedCount = (group: CourseGroup) => {
    if (tokens.includes(group.allToken)) return group.branches.length;
    return group.branches.filter((b) => tokens.includes(b.slug)).length;
  };

  const toggleGroupAll = (group: CourseGroup) => {
    const groupSlugs = new Set(group.branches.map((b) => b.slug));
    const filtered = tokens.filter(
      (t) => t !== group.allToken && !groupSlugs.has(t)
    );
    if (tokens.includes(group.allToken)) {
      emitTokens(filtered);
    } else {
      emitTokens([...filtered, group.allToken]);
    }
  };

  const toggleSingleBranch = (slug: string, group: CourseGroup) => {
    const groupSlugs = group.branches.map((b) => b.slug);
    const groupSlugSet = new Set(groupSlugs);
    const otherTokens = tokens.filter(
      (t) => t !== group.allToken && !groupSlugSet.has(t)
    );

    let currentGroupSelected: string[];
    if (tokens.includes(group.allToken)) {
      // Expand "All" into all except the clicked branch
      currentGroupSelected = groupSlugs.filter((s) => s !== slug);
    } else {
      const existing = groupSlugs.filter((s) => tokens.includes(s));
      if (existing.includes(slug)) {
        currentGroupSelected = existing.filter((s) => s !== slug);
      } else {
        currentGroupSelected = [...existing, slug];
      }
    }

    if (currentGroupSelected.length === groupSlugs.length) {
      emitTokens([...otherTokens, group.allToken]);
    } else {
      emitTokens([...otherTokens, ...currentGroupSelected]);
    }
  };

  const toggleCseCluster = () => {
    const btechGroup = COURSE_GROUPS[0];
    const hasAllCse = CSE_CLUSTER.every((s) => isBranchSelected(s, btechGroup));
    const btechSlugSet = new Set(btechGroup.branches.map((b) => b.slug));
    const otherTokens = tokens.filter(
      (t) => t !== btechGroup.allToken && !btechSlugSet.has(t)
    );

    if (hasAllCse && !tokens.includes("all")) {
      const remaining = tokens.filter(
        (t) => btechSlugSet.has(t) && !CSE_CLUSTER.includes(t)
      );
      emitTokens([...otherTokens, ...remaining]);
    } else {
      const existing = tokens.includes("all")
        ? []
        : tokens.filter((t) => btechSlugSet.has(t));
      const merged = Array.from(new Set([...existing, ...CSE_CLUSTER]));
      if (merged.length === btechGroup.branches.length) {
        emitTokens([...otherTokens, "all"]);
      } else {
        emitTokens([...otherTokens, ...merged]);
      }
    }
  };

  const removeToken = (tok: string) => {
    emitTokens(tokens.filter((t) => t !== tok));
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_BRANCH_OPTIONS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.courseName.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const isCseClusterActive =
    !tokens.includes("all") &&
    CSE_CLUSTER.every((s) => tokens.includes(s));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-400">
          Course &amp; Branch (Select 1, Multiple, or All)
        </label>
        {tokens.length > 0 && (
          <button
            type="button"
            onClick={() => emitTokens([])}
            className="text-[10px] font-extrabold text-red-400 hover:text-red-300 cursor-pointer"
          >
            Clear ({tokens.length})
          </button>
        )}
      </div>

      {/* Compact Dropdown-Style Trigger Box */}
      <div
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-h-[42px] rounded-xl border border-slate-600/50 bg-slate-500/10 px-3 py-2 flex items-center justify-between gap-2 cursor-pointer hover:border-blue-500/70 transition"
      >
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {tokens.length === 0 ? (
            <span className="text-xs font-semibold text-slate-400">
              Select course &amp; branches...
            </span>
          ) : (
            <>
              {tokens.slice(0, 4).map((tok) => (
                <span
                  key={tok}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 bg-[#1A65F1]/20 border border-blue-500/40 text-blue-400 text-[11px] font-extrabold px-2 py-0.5 rounded-lg"
                >
                  {LABEL_MAP[tok] || tok.toUpperCase()}
                  <button
                    type="button"
                    onClick={() => removeToken(tok)}
                    className="hover:text-red-400 font-bold leading-none cursor-pointer ml-0.5"
                    aria-label={`Remove ${tok}`}
                  >
                    ×
                  </button>
                </span>
              ))}
              {tokens.length > 4 && (
                <span className="text-[11px] font-extrabold text-emerald-400 px-1.5">
                  +{tokens.length - 4} more
                </span>
              )}
            </>
          )}
        </div>
        <span className="text-[11px] font-extrabold text-blue-400 shrink-0">
          {isOpen ? "Done ▲" : "Choose ▾"}
        </span>
      </div>

      {/* Compact Collapsible Selector Panel */}
      {isOpen && (
        <div className="rounded-2xl border border-slate-600/50 bg-slate-900/50 p-3 space-y-2.5">
          {/* Course Tabs (Compact Horizontal Pills) */}
          <div className="flex flex-wrap gap-1.5">
            {COURSE_GROUPS.map((group) => {
              const isActive = activeCourseId === group.id;
              const count = getCourseSelectedCount(group);
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    setActiveCourseId(group.id);
                    setSearchQuery("");
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? "bg-[#1A65F1] text-white border-[#1A65F1] shadow-xs"
                      : "bg-slate-500/10 text-slate-400 border-slate-600/40 hover:border-blue-500/50 hover:text-blue-400"
                  }`}
                >
                  <span>{group.shortName}</span>
                  {count > 0 && (
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded-full tabular-nums ${
                        isActive
                          ? "bg-white/25 text-white"
                          : "bg-blue-500/20 text-blue-400"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Search Across All Courses */}
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 Search branch (e.g. MBA, Nursing, CSE, Pharm)..."
            className="w-full rounded-lg border border-slate-600/50 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-blue-500"
          />

          {/* Search Mode vs Active Course Grid */}
          {searchQuery.trim() ? (
            <div className="max-h-36 overflow-y-auto grid grid-cols-2 gap-1.5 pr-0.5">
              {searchResults.length > 0 ? (
                searchResults.map((item) => {
                  const grp = COURSE_GROUPS.find((g) => g.id === item.groupId)!;
                  const selected = isBranchSelected(item.slug, grp);
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => toggleSingleBranch(item.slug, grp)}
                      className={`px-2.5 py-1.5 rounded-lg text-left text-[11px] font-bold border transition cursor-pointer flex items-center justify-between gap-1 ${
                        selected
                          ? "bg-[#1A65F1] text-white border-[#1A65F1]"
                          : "bg-slate-500/10 border-slate-600/40 hover:border-blue-500/60"
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="text-[9px] opacity-75 shrink-0">
                        {item.courseName}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="col-span-2 text-center text-[11px] text-slate-400 py-3 font-semibold">
                  No matching branch found.
                </p>
              )}
            </div>
          ) : (
            <>
              {/* Quick Presets for Active Course */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleGroupAll(activeGroup)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                    tokens.includes(activeGroup.allToken)
                      ? "bg-emerald-600 text-white border-emerald-500"
                      : "bg-emerald-500/10 text-emerald-400 border-emerald-500/35 hover:bg-emerald-500/20"
                  }`}
                >
                  ✓ {activeGroup.allLabel}
                </button>

                {activeGroup.id === "btech" && (
                  <button
                    type="button"
                    onClick={toggleCseCluster}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                      isCseClusterActive
                        ? "bg-indigo-600 text-white border-indigo-500"
                        : "bg-indigo-500/10 text-indigo-400 border-indigo-500/35 hover:bg-indigo-500/20"
                    }`}
                  >
                    CSE Cluster (4)
                  </button>
                )}
              </div>

              {/* Compact Branch Grid (Only Active Course) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {activeGroup.branches.map((branch) => {
                  const selected = isBranchSelected(branch.slug, activeGroup);
                  return (
                    <button
                      key={branch.slug}
                      type="button"
                      onClick={() => toggleSingleBranch(branch.slug, activeGroup)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border transition cursor-pointer truncate ${
                        selected
                          ? "bg-[#1A65F1] text-white border-[#1A65F1] shadow-xs"
                          : "bg-slate-500/10 border-slate-600/40 hover:border-blue-500/60"
                      }`}
                    >
                      {branch.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
