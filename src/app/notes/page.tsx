"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function NotesPage({ params }: { params: { branch: string, type: string } }) {
  const router = useRouter();
  
  // 1. URL से Branch और Type (free/premium) निकाल रहे हैं
  const branchName = params?.branch?.toUpperCase();
  const isPremium = params?.type === "premium";

  // 2. ADMIN CHECK
  const [userEmail, setUserEmail] = useState<string | null>(null);
  
  useEffect(() => {
    // LocalStorage से लॉगिन हुए यूज़र का ईमेल निकालें (जो page.tsx में सेव होता है)
    const email = localStorage.getItem("bodhsetu_user_email");
    if (email) setUserEmail(email);
  }, []);

  const isAdmin = userEmail === "gulasanak094@gmail.com";

  // 3. Database State Variables
  const [notes, setNotes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 4. Modal States (Upload के लिए)
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // === A. Backend से असली नोट्स लाना (GET API) ===
  useEffect(() => {
    const fetchNotes = async () => {
      try {
        // आपके main.py का नया API Endpoint
        const response = await fetch(`https://bodhsetu-backend.onrender.com/api/branch-notes/${params.branch}/${params.type}`);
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

  // === B. Admin Upload Logic (POST API) ===
  const handleAdminNoteUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!uploadFile) return alert("Please select a PDF file");
    
    setIsUploading(true);
    
    // Form डेटा तैयार करना
    const formData = new FormData();
    const title = (e.currentTarget.elements.namedItem("title") as HTMLInputElement).value;
    const pages = (e.currentTarget.elements.namedItem("pages") as HTMLInputElement).value;
    
    // ध्यान दें: हम यहाँ पुरानी वाली Upload API यूज़ कर रहे हैं जो File हैंडल कर सकती है
    formData.append("title", title);
    formData.append("subject", params.branch); // Branch name
    formData.append("category", params.type); // free या premium
    formData.append("price", isPremium ? "19" : "0");
    formData.append("file", uploadFile);

    try {
      const res = await fetch("https://bodhsetu-backend.onrender.com/api/admin/upload-note/", { 
        method: "POST", 
        body: formData 
      });
      const data = await res.json();
      
      if(data.note) { 
        // नया नोट ग्रिड में ऐड करें
        setNotes(prev => [...prev, data.note]); 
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

  // === C. Admin Delete Logic (DELETE API) ===
  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this PDF?")) {
      try {
        const response = await fetch(`https://bodhsetu-backend.onrender.com/api/admin/delete-note/${id}`, {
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

  // === D. User Action (Download / Razorpay) ===
  const handleUserAction = (note: any) => {
    if (!userEmail) {
        alert("Please Login from the main dashboard first!");
        router.push("/");
        return;
    }

    if (isPremium) {
        // यहाँ आप अपना Razorpay Checkout फंक्शन कॉल करेंगे
        alert(`Razorpay Payment for ₹${note.price || 19} will open here.`);
    } else {
        // फ्री पीडीएफ सीधा ओपन करें
        window.open(note.file_path || "#", "_blank");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-12">
      <div className="max-w-7xl mx-auto">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8 gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
                <button onClick={() => router.back()} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-600 hover:bg-gray-200 transition">
                    ←
                </button>
                <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
                    {branchName} Notes
                </h1>
            </div>
            
            <div className="flex items-center gap-3">
                <span className={`text-sm px-3 py-1 rounded-full font-bold ${isPremium ? 'bg-indigo-100 text-indigo-700' : 'bg-green-100 text-green-700'}`}>
                {isPremium ? "👑 Premium" : "🆓 Free"}
                </span>
                <p className="text-gray-500 font-medium">
                {isPremium ? "Deep research, 300+ pages detailed study material." : "Short summaries and quick revision notes."}
                </p>
            </div>
          </div>

          {/* सिर्फ Admin (आपको) दिखने वाला Upload Button */}
          {isAdmin && (
            <button 
              onClick={() => setShowUploadModal(true)}
              className="bg-gray-900 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:bg-gray-800 transition flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
              Upload New PDF
            </button>
          )}
        </div>

        {/* Loading State */}
        {isLoading ? (
            <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-700"></div>
            </div>
        ) : (
            <>
                {/* Notes Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {notes.map((note) => (
                    <div key={note.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition flex flex-col justify-between h-full">
                    
                    <div>
                        <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-red-50 text-red-500 rounded-lg">
                            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd"></path></svg>
                        </div>
                        <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded">PDF</span>
                        </div>
                        
                        <h3 className="text-lg font-bold text-gray-800 mb-2 line-clamp-2">{note.title}</h3>
                        <div className="flex gap-4 text-sm text-gray-500 font-medium mb-6">
                        <span>📄 {note.pages || 0} Pages</span>
                        <span>💾 {note.file_size || "Unknown"}</span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 mt-auto">
                        {/* User Action Button */}
                        {isPremium ? (
                        <button 
                            onClick={() => handleUserAction(note)}
                            className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition"
                        >
                            Get Subscription (₹{note.price || 19})
                        </button>
                        ) : (
                        <button 
                            onClick={() => handleUserAction(note)}
                            className="w-full bg-blue-50 text-blue-600 font-bold py-3 rounded-xl border border-blue-200 hover:bg-blue-100 transition"
                        >
                            Download Free PDF
                        </button>
                        )}

                        {/* सिर्फ Admin (आपको) दिखने वाला Delete Button */}
                        {isAdmin && (
                        <button 
                            onClick={() => handleDelete(note.id)}
                            className="w-full text-red-500 font-semibold py-2 rounded-xl border border-red-100 bg-red-50 hover:bg-red-100 transition mt-2 flex items-center justify-center gap-2"
                        >
                            <span>🗑️</span> Delete Note
                        </button>
                        )}
                    </div>

                    </div>
                ))}
                </div>

                {/* Empty State */}
                {notes.length === 0 && (
                <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
                    <span className="text-5xl block mb-4 opacity-50">📭</span>
                    <h3 className="text-xl font-bold text-gray-700 mb-2">No notes uploaded yet.</h3>
                    <p className="text-sm text-gray-400 font-medium">
                        {isAdmin ? "Click the 'Upload New PDF' button to add study material." : "Admin is still preparing notes for this section. Check back soon!"}
                    </p>
                </div>
                )}
            </>
        )}

        {/* ======= ADMIN UPLOAD MODAL ======= */}
        {showUploadModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-2xl max-w-md w-full relative">
            <button onClick={() => setShowUploadModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 font-bold text-xl">✕</button>
            
            <div className="mb-6">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-2 ${isPremium ? 'bg-indigo-100 text-indigo-700' : 'bg-green-100 text-green-700'}`}>
                    {isPremium ? "Premium Section" : "Free Section"}
                </span>
                <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Upload {branchName} PDF</h2>
            </div>
            
            <form onSubmit={handleAdminNoteUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">PDF Title</label>
                <input name="title" required type="text" placeholder="e.g. Unit 1: Compiler Design" className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-purple-500 text-sm font-bold text-gray-800" />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Total Pages (approx)</label>
                <input name="pages" required type="number" min="1" placeholder="e.g. 45" className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-purple-500 text-sm font-bold text-gray-800" />
              </div>

              <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:bg-gray-50 transition-colors">
                <input type="file" accept="application/pdf" required onChange={(e) => setUploadFile(e.target.files?.[0] || null)} className="hidden" id="pdfUpload" />
                <label htmlFor="pdfUpload" className="cursor-pointer flex flex-col items-center">
                  <span className="text-4xl mb-2">📄</span>
                  <span className="text-sm font-extrabold text-purple-600 line-clamp-1">{uploadFile ? uploadFile.name : "Select PDF File"}</span>
                </label>
              </div>

              <button type="submit" disabled={isUploading} className="w-full bg-gray-900 text-white font-bold p-3 rounded-xl hover:bg-gray-800 transition shadow-md flex items-center justify-center gap-2">
                {isUploading ? (
                    <span className="animate-pulse">Uploading to Database...</span>
                ) : (
                    <><span>🚀</span> Upload and Publish</>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      </div>
    </div>
  ); 
}