"use client";
import React, { useState, useRef } from 'react';

export default function NotesPage() {
  // === States & Refs ===
  const [showLogin, setShowLogin] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // === Functions ===
  const handleLogin = () => {
    setIsLoggedIn(true);
    setShowLogin(false);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setIsProfileOpen(false);
    setProfileImage(null); // लॉगआउट पर फोटो भी क्लियर कर दें
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      // FastAPI बैकएंड पर फोटो भेजना
      const response = await fetch("http://localhost:8000/api/upload-profile/", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.image_url) {
        setProfileImage(data.image_url); // बैकएंड से मिली फोटो स्क्रीन पर सेट करना
      }
    } catch (error) {
      console.error("Upload failed", error);
      alert("फोटो अपलोड नहीं हो पाई। क्या आपका FastAPI बैकएंड चालू है?");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans relative">
      
      {/* Navbar */}
      <nav className="flex justify-between items-center px-8 py-4 bg-white shadow-sm sticky top-0 z-40">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-purple-700 text-white rounded flex items-center justify-center font-bold text-xl shadow-md">
            B
          </div>
          <div className="flex flex-col">
            <h1 className="text-2xl font-bold text-purple-900 tracking-tight leading-none">BodhSetu</h1>
            <span className="text-[10px] text-gray-500 font-medium">Notes | Books | Learn | Grow</span>
          </div>
        </div>
        
        <div className="hidden md:flex space-x-8 font-semibold text-gray-600">
          <a href="#" className="hover:text-purple-700 transition">Home</a>
          <a href="#" className="text-purple-700 transition font-bold border-b-2 border-purple-700 pb-1">Notes</a>
          <a href="#" className="hover:text-purple-700 transition">Books</a>
          <a href="#" className="hover:text-purple-700 transition">Subscription</a>
        </div>
        
        <div className="flex space-x-4 relative">
          {isLoggedIn ? (
            // === LOGGED IN PROFILE SECTION ===
            <div>
              <div 
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="w-10 h-10 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-lg shadow-md cursor-pointer hover:opacity-90 transition border-2 border-purple-100 overflow-hidden"
              >
                {profileImage ? <img src={profileImage} alt="Profile" className="w-full h-full object-cover" /> : "G"}
              </div>

              {/* Profile Dropdown */}
              {isProfileOpen && (
                <div className="absolute right-0 mt-4 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-4 z-50 transition-all">
                  
                  {/* छिपी हुई फाइल इनपुट (Upload के लिए) */}
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    ref={fileInputRef} 
                    onChange={handleImageUpload} 
                  />

                  <div className="px-5 pb-4 border-b border-gray-50 flex flex-col items-center text-center">
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="w-20 h-20 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-2xl mb-3 relative group cursor-pointer overflow-hidden shadow-md"
                    >
                      {profileImage ? <img src={profileImage} alt="Profile" className="w-full h-full object-cover" /> : "G"}
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[10px] font-bold text-white flex flex-col items-center">
                          <span className="text-lg">📷</span> Upload
                        </span>
                      </div>
                    </div>
                    <p className="font-extrabold text-gray-900 text-lg">Gulshan Kumar</p>
                    <p className="text-xs text-gray-500 font-medium">gulshan@example.com</p>
                  </div>
                  
                  <div className="px-3 pt-3">
                    <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-3 py-2 hover:bg-red-50 text-red-600 rounded-xl text-sm font-bold transition-colors">
                      🚪 Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // === LOGGED OUT BUTTONS ===
            <>
              <button 
                onClick={() => setShowLogin(true)} 
                className="px-5 py-2 text-purple-700 border-2 border-purple-700 rounded-lg hover:bg-purple-50 font-bold transition"
              >
                Login
              </button>
              <button className="px-5 py-2 bg-purple-700 text-white rounded-lg hover:bg-purple-800 font-bold shadow-md transition">
                Get Premium
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex flex-col items-center justify-center text-center mt-16 px-4">
        <h2 className="text-4xl md:text-5xl font-extrabold text-purple-900 mb-4 leading-tight">
          Handwritten Notes & <br className="hidden md:block"/> Curated Books Library
        </h2>
        <p className="text-lg text-gray-600 mb-8 font-medium">
          Study Better • Read Deeper • Grow Together
        </p>
        
        {/* Search Bar */}
        <div className="flex w-full max-w-2xl bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
          <input 
            type="text" 
            placeholder="Search notes, books, subjects..." 
            className="w-full px-6 py-4 outline-none text-gray-700 text-base"
          />
          <button className="px-8 bg-purple-700 text-white font-bold hover:bg-purple-800 transition flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </button>
        </div>
      </main>

      {/* Explore Notes Section */}
      <section className="mt-20 px-8 max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-gray-800 border-b-2 border-purple-200 pb-1">Explore Handwritten Notes</h3>
          <a href="#" className="text-purple-600 font-semibold hover:underline text-sm">View All →</a>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-purple-50 p-6 rounded-xl border border-purple-100 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mb-3 text-2xl">💻</div>
            <p className="font-bold text-gray-800 text-sm">Computer Science</p>
          </div>
          <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-3 text-2xl">🤖</div>
            <p className="font-bold text-gray-800 text-sm">AI & ML</p>
          </div>
          <div className="bg-orange-50 p-6 rounded-xl border border-orange-100 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mb-3 text-2xl">⚙️</div>
            <p className="font-bold text-gray-800 text-sm">Engineering</p>
          </div>
          <div className="bg-red-50 p-6 rounded-xl border border-red-100 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-3 text-2xl">➗</div>
            <p className="font-bold text-gray-800 text-sm">Mathematics</p>
          </div>
          <div className="bg-indigo-50 p-6 rounded-xl border border-indigo-100 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-3 text-2xl">🔬</div>
            <p className="font-bold text-gray-800 text-sm">Science</p>
          </div>
        </div>
      </section>

      {/* Top Books Section */}
      <section className="mt-16 px-8 max-w-6xl mx-auto mb-20">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-gray-800 border-b-2 border-orange-200 pb-1">Top Books Library</h3>
          <a href="#" className="text-orange-600 font-semibold hover:underline text-sm">View All →</a>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-yellow-50 p-6 rounded-xl border border-yellow-200 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <p className="font-bold text-gray-900 mt-2 text-sm leading-snug">Jeene<br/>Ki Kala</p>
          </div>
          <div className="bg-rose-50 p-6 rounded-xl border border-rose-200 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <div className="w-10 h-10 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mb-2 text-xl">❤️</div>
            <p className="font-bold text-gray-900 text-sm leading-snug">Love &<br/>Relationships</p>
          </div>
          <div className="bg-pink-50 p-6 rounded-xl border border-pink-200 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <div className="w-10 h-10 bg-pink-100 text-pink-500 rounded-full flex items-center justify-center mb-2 text-xl">💔</div>
            <p className="font-bold text-gray-900 text-sm leading-snug">Heartbreak<br/>& Healing</p>
          </div>
          <div className="bg-teal-50 p-6 rounded-xl border border-teal-200 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <div className="w-10 h-10 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center mb-2 text-xl">🧠</div>
            <p className="font-bold text-gray-900 text-sm leading-snug">Psychology<br/>of Mind</p>
          </div>
          <div className="bg-green-50 p-6 rounded-xl border border-green-200 hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center">
            <div className="w-10 h-10 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-2 text-xl">🌱</div>
            <p className="font-bold text-gray-900 text-sm leading-snug">Self<br/>Improvement</p>
          </div>
        </div>
      </section>

      {/* Login Popup Modal */}
      {showLogin && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 transition-opacity backdrop-blur-sm">
          <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full relative">
            <button 
              onClick={() => setShowLogin(false)} 
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 font-bold text-xl"
            >
              ✕
            </button>
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Login to Continue</h2>
              <p className="text-sm text-gray-500">Create an account to access premium notes & books</p>
            </div>
            
            <div className="space-y-3">
              <button onClick={handleLogin} className="w-full flex items-center justify-center gap-3 border border-gray-300 p-3 rounded-lg hover:bg-gray-50 font-semibold text-gray-700 transition">
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5" alt="Google" />
                Continue with Google
              </button>
              <button onClick={handleLogin} className="w-full flex items-center justify-center gap-3 bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 font-semibold transition">
                <img src="https://www.svgrepo.com/show/475647/facebook-color.svg" className="w-5 h-5 filter brightness-0 invert" alt="Facebook" />
                Continue with Facebook
              </button>
            </div>
            
            <div className="mt-6 flex items-center justify-between text-gray-400">
              <span className="border-b w-1/4"></span>
              <span className="text-xs uppercase">or</span>
              <span className="border-b w-1/4"></span>
            </div>
            
            <button className="w-full mt-4 text-purple-600 font-semibold hover:underline text-sm">
              Login with Email
            </button>
            
            <p className="text-center text-gray-500 text-xs mt-8">
              New User? <a href="#" className="text-purple-600 font-semibold hover:underline">Create Account</a>
            </p>
          </div>
        </div>
      )}

    </div>
  );
}