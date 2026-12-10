"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";

interface CollegeItem {
  id: string;
  name: string;
  shortName: string;
  city: string;
  university: string;
  type: "University" | "Govt / NIT / IIT" | "Private";
}

interface StateItem {
  code: string;
  name: string;
  active: boolean;
  colleges: CollegeItem[];
}

const STATES_DATA: StateItem[] = [
  {
    code: "MP",
    name: "Madhya Pradesh",
    active: true,
    colleges: [
      { id: "rgpv-bhopal", name: "Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV)", shortName: "RGPV Bhopal", city: "Bhopal", university: "RGPV (All Affiliated Colleges)", type: "University" },
      { id: "uit-rgpv", name: "University Institute of Technology, RGPV", shortName: "UIT RGPV", city: "Bhopal", university: "RGPV", type: "Govt / NIT / IIT" },
      { id: "manit-bhopal", name: "Maulana Azad National Institute of Technology", shortName: "MANIT Bhopal", city: "Bhopal", university: "NIT Bhopal", type: "Govt / NIT / IIT" },
      { id: "iit-indore", name: "Indian Institute of Technology Indore", shortName: "IIT Indore", city: "Indore", university: "IIT Indore", type: "Govt / NIT / IIT" },
      { id: "sgsits-indore", name: "Shri G. S. Institute of Technology and Science", shortName: "SGSITS Indore", city: "Indore", university: "RGPV / Autonomous", type: "Govt / NIT / IIT" },
      { id: "iet-davv", name: "Institute of Engineering & Technology, DAVV", shortName: "IET DAVV", city: "Indore", university: "DAVV Indore", type: "Govt / NIT / IIT" },
      { id: "mits-gwalior", name: "Madhav Institute of Technology & Science", shortName: "MITS Gwalior", city: "Gwalior", university: "Deemed / RGPV", type: "Govt / NIT / IIT" },
      { id: "jec-jabalpur", name: "Jabalpur Engineering College", shortName: "JEC Jabalpur", city: "Jabalpur", university: "RGPV / Autonomous", type: "Govt / NIT / IIT" },
      { id: "lnct-bhopal", name: "Lakshmi Narain College of Technology", shortName: "LNCT Bhopal", city: "Bhopal", university: "RGPV", type: "Private" },
      { id: "oist-bhopal", name: "Oriental Institute of Science & Technology", shortName: "OIST Bhopal", city: "Bhopal", university: "RGPV", type: "Private" },
      { id: "tit-bhopal", name: "Technocrats Institute of Technology", shortName: "TIT Bhopal", city: "Bhopal", university: "RGPV", type: "Private" },
      { id: "sistec-bhopal", name: "Sagar Institute of Science & Technology", shortName: "SISTec Bhopal", city: "Bhopal", university: "RGPV", type: "Private" },
      { id: "medicaps-indore", name: "Medi-Caps University", shortName: "Medi-Caps Indore", city: "Indore", university: "Medi-Caps University", type: "Private" },
      { id: "acropolis-indore", name: "Acropolis Institute of Technology & Research", shortName: "Acropolis Indore", city: "Indore", university: "RGPV", type: "Private" },
      { id: "bu-bhopal", name: "Barkatullah University", shortName: "BU Bhopal", city: "Bhopal", university: "Barkatullah University", type: "University" },
      { id: "davv-indore", name: "Devi Ahilya Vishwavidyalaya", shortName: "DAVV Indore", city: "Indore", university: "DAVV", type: "University" },
    ],
  },
  { code: "UP", name: "Uttar Pradesh", active: false, colleges: [] },
  { code: "MH", name: "Maharashtra", active: false, colleges: [] },
  { code: "RJ", name: "Rajasthan", active: false, colleges: [] },
  { code: "DL", name: "Delhi NCR", active: false, colleges: [] },
  { code: "CG", name: "Chhattisgarh", active: false, colleges: [] },
  { code: "BR", name: "Bihar", active: false, colleges: [] },
  { code: "GJ", name: "Gujarat", active: false, colleges: [] },
  { code: "HR", name: "Haryana", active: false, colleges: [] },
  { code: "KA", name: "Karnataka", active: false, colleges: [] },
  { code: "TN", name: "Tamil Nadu", active: false, colleges: [] },
  { code: "WB", name: "West Bengal", active: false, colleges: [] },
];

const BRANCHES = ["CSE", "CSE-DS", "CSE-AIML", "IT", "ECE", "ME", "CE", "EE"];
const SEMESTERS = ["All Sem", "Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5", "Sem 6", "Sem 7", "Sem 8"];

export default function PyqPage() {
  const router = useRouter();
  const [selectedStateCode, setSelectedStateCode] = useState<string>("");
  const [selectedCity, setSelectedCity] = useState<string>("All");
  const [collegeSearch, setCollegeSearch] = useState<string>("");
  const [selectedCollege, setSelectedCollege] = useState<CollegeItem | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string>("CSE");
  const [selectedSem, setSelectedSem] = useState<string>("All Sem");

  const selectedState = useMemo(
    () => STATES_DATA.find((s) => s.code === selectedStateCode) || null,
    [selectedStateCode]
  );

  const cities = useMemo(() => {
    if (!selectedState) return ["All"];
    const unique = Array.from(new Set(selectedState.colleges.map((c) => c.city)));
    return ["All", ...unique];
  }, [selectedState]);

  const filteredColleges = useMemo(() => {
    if (!selectedState) return [];
    const q = collegeSearch.trim().toLowerCase();
    return selectedState.colleges.filter((c) => {
      const cityMatch = selectedCity === "All" || c.city === selectedCity;
      const textMatch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.university.toLowerCase().includes(q);
      return cityMatch && textMatch;
    });
  }, [selectedState, selectedCity, collegeSearch]);

  const handleStateSelect = (code: string) => {
    setSelectedStateCode(code);
    setSelectedCity("All");
    setCollegeSearch("");
    setSelectedCollege(null);
  };

  return (
    <div className="min-h-screen bg-[#F4F7FE] p-4 md:p-8 font-sans text-gray-900">
        <div className="max-w-6xl mx-auto">
            {/* Top Header */}
            <div className="flex items-center justify-between bg-white p-4 md:p-5 rounded-2xl shadow-sm border border-gray-100 mb-6 gap-3">
            <div className="flex items-center gap-3">
                <button
                onClick={() => {
                    if (selectedCollege) {
                    setSelectedCollege(null);
                    } else if (selectedState) {
                    setSelectedStateCode("");
                    } else {
                    router.push("/");
                    }
                }}
                className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-700 hover:bg-purple-100 hover:text-purple-700 transition cursor-pointer shrink-0"
                >
                ←
                </button>
                <div>
                <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 leading-none">
                    📝 PYQ Papers
                    </h1>
                    <span className="text-[10px] bg-purple-100 text-purple-700 font-extrabold px-2.5 py-0.5 rounded-full">
                    Madhya Pradesh Focus
                    </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                    Apna State aur College/University chunein — Previous Year Question Papers ke liye
                </p>
                </div>
            </div>

            <button
                onClick={() => router.push("/")}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-purple-700 bg-gray-50 hover:bg-purple-50 px-3.5 py-2 rounded-xl border border-gray-200 transition cursor-pointer"
            >
                🏠 Dashboard
            </button>
            </div>

            {/* Step Indicator */}
            <div className="flex items-center gap-2 text-xs font-bold mb-6 flex-wrap">
            <button
                onClick={() => {
                setSelectedStateCode("");
                setSelectedCollege(null);
                }}
                className={`px-3 py-1.5 rounded-full transition cursor-pointer ${
                !selectedState
                    ? "bg-purple-700 text-white shadow-sm"
                    : "bg-white text-purple-700 border border-purple-200"
                }`}
            >
                1. State {selectedState ? `(${selectedState.name})` : ""}
            </button>
            <span className="text-gray-400">→</span>
            <button
                disabled={!selectedState}
                onClick={() => setSelectedCollege(null)}
                className={`px-3 py-1.5 rounded-full transition ${
                selectedState && !selectedCollege
                    ? "bg-purple-700 text-white shadow-sm cursor-pointer"
                    : selectedCollege
                    ? "bg-white text-purple-700 border border-purple-200 cursor-pointer"
                    : "bg-gray-200/70 text-gray-400 cursor-not-allowed"
                }`}
            >
                2. College {selectedCollege ? `(${selectedCollege.shortName})` : ""}
            </button>
            <span className="text-gray-400">→</span>
            <span
                className={`px-3 py-1.5 rounded-full ${
                selectedCollege
                    ? "bg-purple-700 text-white shadow-sm"
                    : "bg-gray-200/70 text-gray-400"
                }`}
            >
                3. Question Papers
            </span>
            </div>

            {/* STEP 1: STATE SELECTION */}
            {!selectedState && (
            <div className="space-y-5">
                <div className="bg-white rounded-3xl p-5 md:p-6 border border-gray-100 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                    <div>
                    <h2 className="text-lg font-extrabold text-gray-900">Step 1: Apna State Chunein</h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                        Filhaal Madhya Pradesh (MP) colleges live hain; baaki states jald add honge.
                    </p>
                    </div>

                    <select
                    value={selectedStateCode}
                    onChange={(e) => handleStateSelect(e.target.value)}
                    className="border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-bold text-gray-800 bg-gray-50 outline-none focus:border-purple-500 cursor-pointer"
                    >
                    <option value="">-- State Select Karein --</option>
                    {STATES_DATA.map((st) => (
                        <option key={st.code} value={st.code}>
                        {st.name} {st.active ? "(Active)" : "(Coming Soon)"}
                        </option>
                    ))}
                    </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                    {STATES_DATA.map((st) => (
                    <button
                        key={st.code}
                        type="button"
                        onClick={() => handleStateSelect(st.code)}
                        className={`p-4 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-between min-h-[96px] ${
                        st.active
                            ? "bg-gradient-to-br from-purple-600 to-indigo-700 text-white border-purple-600 shadow-md hover:shadow-lg hover:-translate-y-0.5"
                            : "bg-white text-gray-800 border-gray-200 hover:border-purple-300 hover:bg-purple-50/40"
                        }`}
                    >
                        <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-extrabold opacity-80">{st.code}</span>
                        <span
                            className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                            st.active
                                ? "bg-white/20 text-white"
                                : "bg-gray-100 text-gray-500"
                            }`}
                        >
                            {st.active ? "ACTIVE" : "SOON"}
                        </span>
                        </div>
                        <div className="mt-2">
                        <h3 className="text-sm font-extrabold leading-tight">{st.name}</h3>
                        {st.active && (
                            <p className="text-[10px] text-purple-100 mt-0.5">
                            {st.colleges.length} Colleges / Universities
                            </p>
                        )}
                        </div>
                    </button>
                    ))}
                </div>
                </div>
            </div>
            )}

            {/* STEP 2: COLLEGE SELECTION */}
            {selectedState && !selectedCollege && (
            <div className="bg-white rounded-3xl p-5 md:p-6 border border-gray-100 shadow-sm">
                {selectedState.active ? (
                <>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
                    <div>
                        <h2 className="text-lg font-extrabold text-gray-900">
                        Step 2: {selectedState.name} College / University Chunein
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5">
                        Apne college ya affiliated university (jaise RGPV Bhopal) par click karein.
                        </p>
                    </div>

                    <div className="relative w-full md:w-72">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">🔍</span>
                        <input
                        type="text"
                        value={collegeSearch}
                        onChange={(e) => setCollegeSearch(e.target.value)}
                        placeholder="Search college, city, RGPV..."
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-xs font-semibold outline-none focus:border-purple-500 focus:bg-white"
                        />
                    </div>
                    </div>

                    {/* City Filter Pills */}
                    <div className="flex gap-2 overflow-x-auto pb-3 mb-4">
                    {cities.map((city) => (
                        <button
                        key={city}
                        type="button"
                        onClick={() => setSelectedCity(city)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition cursor-pointer ${
                            selectedCity === city
                            ? "bg-purple-700 text-white shadow-sm"
                            : "bg-gray-100 text-gray-600 hover:bg-purple-50 hover:text-purple-700"
                        }`}
                        >
                        {city}
                        </button>
                    ))}
                    </div>

                    {filteredColleges.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredColleges.map((college) => (
                        <button
                            key={college.id}
                            type="button"
                            onClick={() => setSelectedCollege(college)}
                            className="p-4 rounded-2xl border border-gray-200 hover:border-purple-400 hover:shadow-md bg-white text-left transition-all cursor-pointer group flex flex-col justify-between"
                        >
                            <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-[10px] font-extrabold bg-purple-50 text-purple-700 px-2.5 py-0.5 rounded-full">
                                {college.city}
                                </span>
                                <span className="text-[10px] font-bold text-gray-400">
                                {college.type}
                                </span>
                            </div>
                            <h3 className="text-sm font-extrabold text-gray-900 group-hover:text-purple-700 transition-colors">
                                {college.shortName}
                            </h3>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                {college.name}
                            </p>
                            </div>
                            <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-indigo-600">
                            <span>{college.university}</span>
                            <span>Open PYQs →</span>
                            </div>
                        </button>
                        ))}
                    </div>
                    ) : (
                    <div className="text-center py-12 border border-dashed border-gray-200 rounded-2xl">
                        <p className="text-sm font-bold text-gray-600">Koi college nahi mila.</p>
                        <p className="text-xs text-gray-400 mt-1">
                        Agar aapka college RGPV affiliated hai toh &quot;RGPV Bhopal&quot; select karein.
                        </p>
                    </div>
                    )}
                </>
                ) : (
                <div className="text-center py-12">
                    <span className="text-4xl block mb-3">🚀</span>
                    <h2 className="text-lg font-extrabold text-gray-900">
                    {selectedState.name} PYQs Coming Soon!
                    </h2>
                    <p className="text-xs text-gray-500 max-w-md mx-auto mt-1.5">
                    Abhi hamara focus Madhya Pradesh (RGPV aur MP colleges) par hai. Jald hi {selectedState.name} ke colleges bhi add kar diye jayenge.
                    </p>
                    <div className="flex items-center justify-center gap-3 mt-5">
                    <button
                        onClick={() => handleStateSelect("MP")}
                        className="bg-purple-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-purple-800 transition cursor-pointer"
                    >
                        Madhya Pradesh Dekhein →
                    </button>
                    <button
                        onClick={() => setSelectedStateCode("")}
                        className="bg-gray-100 text-gray-700 text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-gray-200 transition cursor-pointer"
                    >
                        Change State
                    </button>
                    </div>
                </div>
                )}
            </div>
            )}

            {/* STEP 3: SELECTED COLLEGE PYQ VIEW */}
            {selectedState && selectedCollege && (
            <div className="bg-white rounded-3xl p-5 md:p-6 border border-gray-100 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 mb-5">
                <div>
                    <span className="text-[10px] font-extrabold bg-green-100 text-green-700 px-2.5 py-0.5 rounded-full">
                    {selectedState.name} • {selectedCollege.city}
                    </span>
                    <h2 className="text-lg md:text-xl font-extrabold text-gray-900 mt-1.5">
                    {selectedCollege.name}
                    </h2>
                    <p className="text-xs text-gray-500">{selectedCollege.university}</p>
                </div>
                <button
                    onClick={() => setSelectedCollege(null)}
                    className="text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-3.5 py-2 rounded-xl transition cursor-pointer shrink-0"
                >
                    Change College
                </button>
                </div>

                {/* Branch Filter */}
                <div className="mb-4">
                <p className="text-xs font-extrabold text-gray-700 mb-2">Branch Chunein:</p>
                <div className="flex flex-wrap gap-2">
                    {BRANCHES.map((br) => (
                    <button
                        key={br}
                        type="button"
                        onClick={() => setSelectedBranch(br)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        selectedBranch === br
                            ? "bg-purple-700 text-white shadow-sm"
                            : "bg-gray-100 text-gray-700 hover:bg-purple-50"
                        }`}
                    >
                        {br}
                    </button>
                    ))}
                </div>
                </div>

                {/* Semester Filter */}
                <div className="mb-6">
                <p className="text-xs font-extrabold text-gray-700 mb-2">Semester:</p>
                <div className="flex flex-wrap gap-2">
                    {SEMESTERS.map((sem) => (
                    <button
                        key={sem}
                        type="button"
                        onClick={() => setSelectedSem(sem)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        selectedSem === sem
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-indigo-50"
                        }`}
                    >
                        {sem}
                    </button>
                    ))}
                </div>
                </div>

                {/* PYQ Papers List Area */}
                <div className="text-center py-12 bg-[#F4F7FE] rounded-2xl border border-dashed border-purple-200">
                <span className="text-4xl block mb-2">📄</span>
                <h3 className="text-sm md:text-base font-extrabold text-gray-800">
                    {selectedCollege.shortName} — {selectedBranch} ({selectedSem}) PYQs
                </h3>
                <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                    Is selection ke Previous Year Question Papers jald hi Admin dwara upload kiye jayenge.
                </p>
                </div>
            </div>
            )}
        </div>
        </div>
    );
}