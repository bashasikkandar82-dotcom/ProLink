import { useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Toast from "./components/Toast";
import Home from "./pages/Home";
import Network from "./pages/Network";
import Jobs from "./pages/Jobs";
import Messaging from "./pages/Messaging";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import SearchPage from "./pages/Search";
import SavedPosts from "./pages/SavedPosts";
import Company from "./pages/Company";
import { useApp } from "./context/AppContext";
import "./App.css";

function AppShell({ children }) {
  const { bootstrapError, retryBootstrap } = useApp();
  const [retrying, setRetrying] = useState(false);
  const handleRetry = async () => {
    setRetrying(true);
    try { await retryBootstrap(); } finally { setRetrying(false); }
  };
  return (
    <div className="min-h-screen bg-[#f3f2ef] text-slate-900">
      <Navbar />
      {bootstrapError && (
        <div className="mx-auto max-w-7xl px-4 pt-4">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
            <div>
              <span>{bootstrapError}</span>
              <span className="mt-1 block text-xs text-amber-700">If the API is unavailable, check DATABASE_URL and Vercel environment variables.</span>
            </div>
            <button type="button" onClick={handleRetry} disabled={retrying} className="shrink-0 font-semibold text-[#0a66c2] hover:underline disabled:opacity-60">
              {retrying ? "Retrying..." : "Retry"}
            </button>
          </div>
        </div>
      )}
      <main className="pb-8">{children}</main>
      <Toast />
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <div className="bg-white border border-slate-200 rounded-xl p-10 shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
        <p className="text-slate-600 mt-2">The page you're looking for doesn't exist or has been moved.</p>
        <a href="/" className="inline-block mt-5 px-5 py-2.5 rounded-full bg-[#0a66c2] text-white font-semibold hover:bg-[#004182]">Go to feed</a>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/feed" element={<Home />} />
        <Route path="/network" element={<Network />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/companies/:id" element={<Company />} />
        <Route path="/messaging" element={<Messaging />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/saved" element={<SavedPosts />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/profile/me" element={<Profile />} />
        <Route path="/profile/:id" element={<Profile />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/signup" element={<Navigate to="/" replace />} />
        <Route path="/setup" element={<Navigate to="/" replace />} />
        <Route path="/forgot-password" element={<Navigate to="/" replace />} />
        <Route path="/reset-password" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppShell>
  );
}
