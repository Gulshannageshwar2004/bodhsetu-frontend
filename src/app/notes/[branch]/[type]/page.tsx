"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function NotesPage({ params }: { params: { branch: string, type: string } }) {
  const router = useRouter();
  const branchName = params.branch.toUpperCase();
  const isPremium = params.type === "premium";

  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const email = localStorage.getItem("bodhsetu_user_email");
    if (email) setUserEmail(email);
  }, []);

  const isAdmin = userEmail === "gulasanak094@gmail.com";

  const [notes, setNotes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const fetchNotes = async () => {
      try {
        const response = await fetch(`http://localhost:8000/api/branch-notes/${params.branch}/${params.type}`);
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

    setIsUploading(true);

    const formData = new FormData();
    const title = (e.currentTarget.elements.namedItem("title") as HTMLInputElement).value;
    const priceInput = e.currentTarget.elements.namedItem("price") as HTMLInputElement;
    const price = priceInput ? priceInput.value : "49";

    formData.append("title", title);
    formData.append("branch", params.branch);
    formData.append("note_type", params.type);
    formData.append("pages", "0"); 
    formData.append("admin_email", userEmail || ""); 
    formData.append("file", uploadFile);

    try {
      const res = await fetch("http://localhost:8000/api/branch-notes/upload/", {
        method: "POST",
        body: formData
      });
      const data = await res.json();

      if(data.id || data.title) {
        setNotes(prev => [...prev, { ...data, price }]);
        setShowUploadModal(false);
        setUploadFile(null);
        alert("Uploaded Successfully! ✅");
      }
      else alert(data.error || "Upload failed");
    } catch(err) {
      alert("Error connecting to server");
    }
    setIsUploading(false);
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this PDF?")) {
      try {
        const response = await fetch(`http://localhost:8000/api/branch-notes/${id}?admin_email=${userEmail}`, {
            method: "DELETE"
        });
        const data = await response.json();

        if (!data.error) {
            setNotes(notes.filter(note => note.id !== id));
            alert(`Admin: Note deleted successfully!`);
        } else {
            alert(data.error);
        }
      } catch (err) {
        alert("Failed to delete note.");
      }
    }
  };

  const handleUserAction = (note: any) => {
    if (!userEmail) {
        alert("Please Login from the main dashboard first!");
        router.push("/");
        return;
    }

    if (isPremium) {
        alert(`Razorpay Payment for ₹${note.price || 49} will open here.`);
    } else {
        window.open(note.pdf_link || note.file_path || "#", "_blank");
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FE] p-4 md:p-8">
      <div className="max-w-6xl mx-auto">

        {/* Compact Header Section */}
        <div className="flex flex-row justify-between items-center bg-white p-4 md:p-5 rounded-2xl shadow-sm border border-gray-100 mb-6 gap-2">
          <div className="flex items-center gap-3">
              <button onClick={() => router.back()} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-600 shrink-0 hover:bg-purple-100 hover:text-purple-700 transition">
                  ←
              </button>
              <div>
                  <div className="flex items-center gap-2">
                      <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 leading-none">
                          {branchName} Notes
                      </h1>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold shrink-0 ${isPremium ? 'bg-indigo-100 text-indigo-700' : 'bg-green-100 text-green-700'}`}>
                          {isPremium ? "Premium" : "Free"}
                      </span>
                  </div>
                  <p className="text-gray-500 text-xs mt-1 hidden sm:block">
                      {isPremium ? "Detailed premium study material" : "Quick revision notes"}
                  </p>
              </div>
          </div>

          {isAdmin && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="bg-purple-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm flex items-center gap-2 shrink-0 hover:bg-purple-700 transition"
            >
              <span className="text-lg leading-none">+</span> Upload
            </button>
          )}
        </div>

        {/* Loading State */}
        {isLoading ? (
            <div className="flex justify-center items-center py-16">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-700"></div>
            </div>
        ) : (
            <>
                {/* Compact Notes Grid with PDF Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {notes.map((note) => (
                    <div key={note.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 flex flex-col h-full hover:shadow-md transition">
                      
                      {/* PDF Preview (Iframe) */}
                      <div className="w-full h-40 bg-gray-50 rounded-xl mb-4 overflow-hidden relative border border-gray-100">
                        <div className="absolute inset-0 z-10 cursor-pointer" onClick={() => handleUserAction(note)}></div>
                        <iframe src={`${note.pdf_link || note.file_path}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`} className="w-full h-[600px] pointer-events-none -mt-12" title={note.title} />
                        <div className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded shadow-sm z-20">PDF</div>
                      </div>

                      <h3 className="text-sm font-bold text-gray-800 mb-1 line-clamp-2 leading-tight">{note.title}</h3>
                      <p className="text-xs text-gray-400 mb-4">{note.file_size || "MB"}</p>

                      <div className="mt-auto space-y-2">
                          {isPremium ? (
                              <button onClick={() => handleUserAction(note)} className="w-full flex justify-between items-center bg-indigo-600 text-white py-2.5 px-4 rounded-xl text-xs font-bold hover:bg-indigo-700 transition">
                                  <span>Buy PDF</span>
                                  <span className="bg-white/20 px-2 py-0.5 rounded">₹{note.price || 49}</span>
                              </button>
                          ) : (
                              <button onClick={() => handleUserAction(note)} className="w-full bg-blue-50 text-blue-600 py-2.5 rounded-xl text-xs font-bold hover:bg-blue-100 transition border border-blue-100">
                                  Download Free
                              </button>
                          )}

                          {isAdmin && (
                              <button onClick={() => handleDelete(note.id)} className="w-full text-red-500 text-[10px] font-bold py-2 border border-red-50 rounded-lg hover:bg-red-50 transition mt-1">
                                  Delete PDF
                              </button>
                          )}
                      </div>
                    </div>
                ))}
                </div>

                {/* Empty State */}
                {notes.length === 0 && (
                <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
                    <span className="text-5xl block mb-3 opacity-50">📭</span>
                    <h3 className="text-lg font-bold text-gray-700">No PDFs uploaded yet.</h3>
                    <p className="text-sm text-gray-400 mt-1">Click the upload button to add material.</p>
                </div>
                )}
            </>
        )}

        {/* ADMIN UPLOAD MODAL */}
        {showUploadModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-sm w-full relative animate-fade-in">
            <button onClick={() => setShowUploadModal(false)} className="absolute top-4 right-4 text-gray-400 font-bold hover:text-gray-800 text-xl">✕</button>
            <h2 className="text-xl font-bold text-gray-900 mb-6">Upload {isPremium ? "Premium" : "Free"} PDF</h2>

            <form onSubmit={handleAdminNoteUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">PDF Title</label>
                <input name="title" required type="text" placeholder="Eg. Unit 1: Introduction" className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-purple-500 font-medium" />
              </div>

              {isPremium && (
                  <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Price (₹)</label>
                      <input name="price" required type="number" min="0" defaultValue="49" className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-purple-500 font-medium" />
                  </div>
              )}

              <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:bg-gray-50 transition mt-2">
                <input type="file" accept="application/pdf" required onChange={(e) => setUploadFile(e.target.files?.[0] || null)} className="hidden" id="pdfUpload" />
                <label htmlFor="pdfUpload" className="cursor-pointer flex flex-col items-center">
                  <span className="text-3xl mb-2">📄</span>
                  <span className="text-xs font-bold text-purple-600 line-clamp-1">{uploadFile ? uploadFile.name : "Click to select PDF"}</span>
                </label>
              </div>

              <button type="submit" disabled={isUploading} className="w-full bg-gray-900 text-white font-bold p-3 rounded-xl text-sm hover:bg-gray-800 transition shadow-md mt-4">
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