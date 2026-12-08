"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const API_BASE = "https://bodhsetu-backend.onrender.com";

interface NoteItem {
  id: number;
  title: string;
  branch?: string;
  is_premium?: boolean;
  pages?: number;
  price?: number;
  file_size?: string;
  pdf_link?: string | null;
  file_path?: string;
  thumbnail_path?: string;
}

interface PurchasedItem {
  title?: string;
  unlocked?: boolean;
}

export default function NotesPage({ params }: { params: { branch: string; type: string } }) {
  const router = useRouter();
  const branchName = params.branch.toUpperCase();
  const isPremium = params.type.toLowerCase() === "premium";

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasFullSubscription, setHasFullSubscription] = useState(false);
  const [unlockedTitles, setUnlockedTitles] = useState<string[]>([]);

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem("bodhsetu_user_email");
    const savedToken = localStorage.getItem("bodhsetu_auth_token");

    const loadUserProfile = (emailToLoad: string) => {
      fetch(`${API_BASE}/api/user/profile/?email=${encodeURIComponent(emailToLoad)}`)
        .then((res) => res.json())
        .then((data) => {
          if (!data.error) {
            const plan = data?.subscription?.plan || "";
            setHasFullSubscription(
              Boolean(data?.is_premium) || plan.toLowerCase().includes("premium")
            );
            const items: PurchasedItem[] = Array.isArray(data?.purchased_notes)
              ? data.purchased_notes
              : [];
            const unlocked = items
              .filter((item) => item?.unlocked && item?.title)
              .map((item) => (item.title as string).trim().toLowerCase());
            setUnlockedTitles(unlocked);
          }
        })
        .catch(() => {});
    };

    if (savedToken) {
      setAuthToken(savedToken);
      fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then((res) => res.json())
        .then((authData) => {
          if (authData?.authenticated && authData?.email) {
            setIsAdmin(Boolean(authData.is_admin));
            setUserEmail(authData.email);
            loadUserProfile(authData.email);
          } else {
            setIsAdmin(false);
            if (savedEmail) {
              setUserEmail(savedEmail);
              loadUserProfile(savedEmail);
            }
          }
        })
        .catch(() => {
          setIsAdmin(false);
          if (savedEmail) {
            setUserEmail(savedEmail);
            loadUserProfile(savedEmail);
          }
        });
    } else if (savedEmail) {
      setUserEmail(savedEmail);
      loadUserProfile(savedEmail);
    }
  }, []);

  useEffect(() => {
    const fetchNotes = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/branch-notes/${params.branch}/${params.type}`
        );
        const data = await response.json();
        if (!data.error && Array.isArray(data)) {
          setNotes(data);
        } else {
          setNotes([]);
        }
      } catch (error) {
        console.error("Failed to fetch notes:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchNotes();
  }, [params.branch, params.type]);

  const handleAdminNoteUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!uploadFile) return alert("Please select a PDF file");

    const token = authToken || localStorage.getItem("bodhsetu_auth_token");
    if (!token) {
      return alert("Session expired. Please Logout and Login again from Dashboard.");
    }

    setIsUploading(true);

    const formData = new FormData();
    const titleInput = e.currentTarget.elements.namedItem("title") as HTMLInputElement;
    const pagesInput = e.currentTarget.elements.namedItem("pages") as HTMLInputElement | null;
    const priceInput = e.currentTarget.elements.namedItem("price") as HTMLInputElement | null;

    const title = titleInput.value.trim();
    const pages = pagesInput?.value || "0";
    const price = isPremium ? priceInput?.value || "59" : "0";

    formData.append("title", title);
    formData.append("branch", params.branch);
    formData.append("note_type", params.type);
    formData.append("pages", pages);
    formData.append("price", price);
    formData.append("admin_email", userEmail || "");
    if (thumbnailFile) {
      formData.append("thumbnail", thumbnailFile);
    }
    formData.append("file", uploadFile);

    try {
      const res = await fetch(`${API_BASE}/api/branch-notes/upload/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();

      if (res.ok && (data.id || data.title)) {
        setNotes((prev) => [...prev, { ...data, price: Number(data.price ?? price) }]);
        setShowUploadModal(false);
        setUploadFile(null);
        setThumbnailFile(null);
        alert("Uploaded Successfully! ✅");
      } else {
        alert(data.error || data.detail || "Upload failed");
      }
    } catch {
      alert("Error connecting to server. Render backend wake-up ho raha hoga, 10 sec baad dobara try karo.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this PDF?")) {
      const token = authToken || localStorage.getItem("bodhsetu_auth_token");
      if (!token) {
        return alert("Session expired. Please Logout and Login again from Dashboard.");
      }

      try {
        const response = await fetch(
          `${API_BASE}/api/branch-notes/${id}?admin_email=${encodeURIComponent(userEmail || "")}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const data = await response.json();

        if (response.ok && !data.error) {
          setNotes((prev) => prev.filter((note) => note.id !== id));
          alert("Admin: Note deleted successfully!");
        } else {
          alert(data.error || data.detail || "Delete failed");
        }
      } catch {
        alert("Failed to delete note.");
      }
    }
  };

  const recordAndOpenPdf = async (note: NoteItem) => {
    const token = authToken || localStorage.getItem("bodhsetu_auth_token") || "";

    if (isPremium && !token) {
      alert("Security update: Please Logout and Login again from Dashboard to open Premium PDFs.");
      router.push("/");
      return;
    }

    const fileUrl = isPremium
      ? `${API_BASE}/api/branch-notes/download/${note.id}?token=${encodeURIComponent(token)}`
      : note.pdf_link || note.file_path || `${API_BASE}/api/branch-notes/download/${note.id}`;

    if (userEmail) {
      const fileTitle = note.title.endsWith(".pdf") ? note.title : `${note.title}.pdf`;
      fetch(`${API_BASE}/api/user/record-download/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email: userEmail,
          title: fileTitle,
          size: note.file_size || "PDF",
          type: isPremium ? "Premium Note" : "Free Note",
        }),
      }).catch(() => {});
    }

    window.open(fileUrl, "_blank", "noopener,noreferrer");
  };

  const isNoteUnlocked = (note: NoteItem) => {
    if (!isPremium) return true;
    const normalizedTitle = (note.title || "").trim().toLowerCase();
    return isAdmin || hasFullSubscription || unlockedTitles.includes(normalizedTitle);
  };

  const handleUserAction = (note: NoteItem) => {
    if (isNoteUnlocked(note)) {
      recordAndOpenPdf(note);
      return;
    }

    if (!userEmail) {
      alert("Please Login from the main dashboard first!");
      router.push("/");
      return;
    }

    const notePrice = note.price && note.price > 0 ? note.price : 59;
    const query = new URLSearchParams({
      type: "note",
      title: note.title,
      amount: String(notePrice),
      email: userEmail,
      returnUrl: `/notes/${params.branch}/premium`,
    });
    router.push(`/payment?${query.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#F4F7FE] p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-row justify-between items-center bg-white p-4 md:p-5 rounded-2xl shadow-sm border border-gray-100 mb-6 gap-2">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-600 shrink-0 hover:bg-purple-100 hover:text-purple-700 transition"
            >
              ←
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 leading-none">
                  {branchName} Notes
                </h1>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-md font-bold shrink-0 ${
                    isPremium
                      ? "bg-indigo-100 text-indigo-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {isPremium ? "Premium" : "Free"}
                </span>
              </div>
              <p className="text-gray-500 text-xs mt-1 hidden sm:block">
                {isPremium
                  ? "HD full detailed 100–300+ pages exam-ready study material (₹59/PDF)"
                  : "Quick revision & short summary notes (Free)"}
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="bg-purple-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm flex items-center gap-2 shrink-0 hover:bg-purple-700 transition cursor-pointer"
            >
              <span className="text-lg leading-none">+</span> Upload
            </button>
          )}
        </div>

        {/* Free Section → Premium Upgrade Banner */}
        {!isPremium && (
          <div className="mb-6 bg-gradient-to-r from-indigo-600 to-purple-700 text-white rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
            <div>
              <h2 className="font-extrabold text-sm md:text-base">
                👑 Need HD Full Detailed 100–300+ Pages Handwritten Notes?
              </h2>
              <p className="text-xs text-indigo-100 mt-0.5">
                Free section mein short/revision notes hain. Complete chapter-wise HD detailed PDFs (₹59/PDF) Premium section mein milengi.
              </p>
            </div>
            <button
              onClick={() => router.push(`/notes/${params.branch}/premium`)}
              className="bg-white text-indigo-700 font-extrabold text-xs px-4 py-2.5 rounded-xl hover:bg-indigo-50 transition shrink-0 cursor-pointer"
            >
              View Premium Notes →
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-700"></div>
          </div>
        ) : (
          <>
            {/* Notes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {notes.map((note) => {
                const unlocked = isNoteUnlocked(note);
                const notePrice = note.price && note.price > 0 ? note.price : 59;
                const freePreviewUrl = note.pdf_link || note.file_path;

                return (
                  <div
                    key={note.id}
                    className="group bg-white rounded-2xl p-4 shadow-sm border border-gray-200 flex flex-col h-full hover:shadow-md transition"
                  >
                    {/* Cover Thumbnail / Free PDF Preview / Premium Card */}
                    <div
                      onClick={() => handleUserAction(note)}
                      className="w-full h-44 bg-gray-50 rounded-xl mb-4 overflow-hidden relative border border-gray-100 cursor-pointer"
                    >
                      {note.thumbnail_path ? (
                        <>
                          <img
                            src={note.thumbnail_path}
                            alt={note.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {!unlocked && (
                            <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                              <span className="bg-white/90 text-indigo-900 text-xs font-extrabold px-3 py-1 rounded-full shadow">
                                🔒 Locked
                              </span>
                            </div>
                          )}
                          <div
                            className={`absolute top-2 right-2 text-white text-[10px] font-extrabold px-2 py-0.5 rounded shadow-sm z-20 ${
                              isPremium && !unlocked ? "bg-indigo-600" : "bg-red-500"
                            }`}
                          >
                            {isPremium && !unlocked ? `₹${notePrice}` : "PDF"}
                          </div>
                        </>
                      ) : !isPremium && freePreviewUrl ? (
                        <>
                          <div className="absolute inset-0 z-10"></div>
                          <iframe
                            src={`${freePreviewUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                            className="w-full h-[600px] pointer-events-none -mt-12"
                            title={note.title}
                          />
                          <div className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded shadow-sm z-20">
                            PDF
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-indigo-50 to-purple-100 flex flex-col items-center justify-center p-4 text-center">
                          <span className="text-3xl mb-1.5">{unlocked ? "📄" : "🔒"}</span>
                          <span className="text-xs font-extrabold text-indigo-900">
                            HD Full Detailed Notes
                          </span>
                          {note.pages && note.pages > 0 ? (
                            <span className="text-[11px] font-bold text-indigo-600 mt-1">
                              {note.pages} Pages Detailed PDF
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold text-indigo-600 mt-1">
                              {unlocked ? "Click to Open PDF" : `Click to Unlock for ₹${notePrice}`}
                            </span>
                          )}
                          <div className="absolute top-2 right-2 bg-indigo-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded shadow-sm">
                            {unlocked ? "PDF" : `₹${notePrice}`}
                          </div>
                        </div>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-gray-800 mb-1 line-clamp-2 leading-tight">
                      {note.title}
                    </h3>
                    <p className="text-xs text-gray-400 mb-4">
                      {note.file_size || "PDF"}
                      {note.pages && note.pages > 0 ? ` • ${note.pages} Pages` : ""}
                    </p>

                    <div className="mt-auto space-y-2">
                      {isPremium ? (
                        unlocked ? (
                          <button
                            onClick={() => handleUserAction(note)}
                            className="w-full bg-green-50 text-green-700 py-2.5 rounded-xl text-xs font-extrabold hover:bg-green-100 transition border border-green-200 cursor-pointer"
                          >
                            ⬇️ Download PDF (Unlocked)
                          </button>
                        ) : (
                          <button
                            onClick={() => handleUserAction(note)}
                            className="w-full flex justify-between items-center bg-indigo-600 text-white py-2.5 px-4 rounded-xl text-xs font-bold hover:bg-indigo-700 transition cursor-pointer"
                          >
                            <span>Unlock Full PDF</span>
                            <span className="bg-white/20 px-2 py-0.5 rounded">₹{notePrice}</span>
                          </button>
                        )
                      ) : (
                        <button
                          onClick={() => handleUserAction(note)}
                          className="w-full bg-blue-50 text-blue-600 py-2.5 rounded-xl text-xs font-bold hover:bg-blue-100 transition border border-blue-100 cursor-pointer"
                        >
                          ⬇️ Download Free
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          onClick={() => handleDelete(note.id)}
                          className="w-full text-red-500 text-[10px] font-bold py-2 border border-red-50 rounded-lg hover:bg-red-50 transition mt-1 cursor-pointer"
                        >
                          🗑️ Delete PDF
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Empty State */}
            {notes.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
                <span className="text-5xl block mb-3 opacity-50">📭</span>
                <h3 className="text-lg font-bold text-gray-700">No PDFs uploaded yet.</h3>
                <p className="text-sm text-gray-400 mt-1">
                  {isAdmin
                    ? "Click the upload button to add material."
                    : "Study material will be added soon."}
                </p>
              </div>
            )}
          </>
        )}

        {/* ADMIN UPLOAD MODAL */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full relative animate-fade-in">
              <button
                onClick={() => setShowUploadModal(false)}
                className="absolute top-4 right-4 text-gray-400 font-bold hover:text-gray-800 text-xl"
              >
                ✕
              </button>
              <h2 className="text-xl font-bold text-gray-900 mb-5">
                Upload {isPremium ? "HD Detailed (Premium)" : "Free"} PDF
              </h2>

              <form onSubmit={handleAdminNoteUpload} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">PDF Title</label>
                  <input
                    name="title"
                    required
                    type="text"
                    placeholder="Eg. AWT Unit 3-4 Important Notes"
                    className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-purple-500 font-medium"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Total Pages
                    </label>
                    <input
                      name="pages"
                      type="number"
                      min="0"
                      defaultValue={isPremium ? "300" : "25"}
                      className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-purple-500 font-medium"
                    />
                  </div>

                  {isPremium && (
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Price (₹)
                      </label>
                      <input
                        name="price"
                        required
                        type="number"
                        min="1"
                        defaultValue="59"
                        className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-purple-500 font-medium"
                      />
                    </div>
                  )}
                </div>

                {/* Cover Image (Optional) + PDF (Required) */}
                <div className="flex gap-3 pt-1">
                  <div className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                      className="hidden"
                      id="noteThumbUpload"
                    />
                    <label htmlFor="noteThumbUpload" className="cursor-pointer flex flex-col items-center">
                      <span className="text-2xl mb-1.5">🖼️</span>
                      <span className="text-[11px] font-bold text-blue-600 line-clamp-1">
                        {thumbnailFile ? thumbnailFile.name : "Cover Image"}
                      </span>
                      <span className="text-[10px] text-gray-400 mt-0.5">(Optional)</span>
                    </label>
                  </div>

                  <div className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      required
                      onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                      className="hidden"
                      id="pdfUpload"
                    />
                    <label htmlFor="pdfUpload" className="cursor-pointer flex flex-col items-center">
                      <span className="text-2xl mb-1.5">📄</span>
                      <span className="text-[11px] font-bold text-purple-600 line-clamp-1">
                        {uploadFile ? uploadFile.name : "Select PDF"}
                      </span>
                      <span className="text-[10px] text-gray-400 mt-0.5">(Required)</span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full bg-gray-900 text-white font-bold p-3 rounded-xl text-sm hover:bg-gray-800 transition shadow-md mt-2 cursor-pointer"
                >
                  {isUploading ? "Uploading..." : "Upload Note"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}