import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { Bell, Briefcase, ChevronDown, Home, Menu, MessageSquareText, Pencil, Search, Users, X, Bookmark } from "lucide-react";
import Avatar from "./Avatar";
import { useApp } from "../context/AppContext";

const navItems = [
  { to: "/", label: "Home", icon: Home, key: "home" },
  { to: "/network", label: "My Network", icon: Users, key: "network" },
  { to: "/jobs", label: "Jobs", icon: Briefcase, key: "jobs" },
  { to: "/messaging", label: "Messaging", icon: MessageSquareText, key: "messaging" },
  { to: "/notifications", label: "Notifications", icon: Bell, key: "notifications" },
];

export default function Navbar() {
  const { currentUser, unreadNotificationsCount, unreadMessagesCount, incomingRequestsCount } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const getBadge = (key) => {
    if (key === "network") return incomingRequestsCount;
    if (key === "messaging") return unreadMessagesCount;
    if (key === "notifications") return unreadNotificationsCount;
    return 0;
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
      setMobileOpen(false);
    }
  };

  const linkBase = "relative flex flex-col items-center gap-0.5 px-3 py-2 text-xs font-medium transition-colors duration-150";
  const linkInactive = "text-slate-500 hover:text-slate-900";
  const linkActive = "text-slate-900";

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="flex items-center gap-2 shrink-0 group" aria-label="ProLink home">
              <div className="w-9 h-9 rounded-md bg-[#0a66c2] flex items-center justify-center shadow-sm group-hover:bg-[#004182] transition-colors">
                <span className="text-white font-bold text-xl leading-none tracking-tight" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>in</span>
              </div>
              <span className="hidden sm:block text-[#0a66c2] font-semibold text-lg tracking-tight">ProLink</span>
            </Link>

            <form onSubmit={handleSearchSubmit} className="hidden md:block">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search people, posts, jobs..."
                  className="w-64 lg:w-80 rounded-md bg-[#eef3f8] pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 border border-transparent focus:border-[#0a66c2] focus:bg-white focus:outline-none transition-colors"
                />
              </label>
            </form>
          </div>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map(({ to, label, icon: Icon, key }) => {
              const badge = getBadge(key);
              return (
                <NavLink key={key} to={to} end={to === "/"} className={({ isActive }) => `${linkBase} ${isActive ? linkActive : linkInactive} min-w-[78px]`}>
                  {({ isActive }) => (
                    <>
                      <span className="relative">
                        <Icon className="w-6 h-6" strokeWidth={1.8} />
                        {badge > 0 && (
                          <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center leading-none ring-2 ring-white">
                            {badge > 9 ? "9+" : badge}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 whitespace-nowrap">{label}</span>
                      <span className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full transition-colors ${isActive ? "bg-slate-900" : "bg-transparent"}`} />
                    </>
                  )}
                </NavLink>
              );
            })}

            <div className="w-px h-10 bg-slate-200 mx-2" />

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex flex-col items-center gap-0.5 px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors min-w-[72px]"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <Avatar user={currentUser} size="xs" />
                <span className="flex items-center gap-0.5 mt-0.5">Me <ChevronDown className="w-3.5 h-3.5" /></span>
              </button>

              {menuOpen && (
                <>
                  <button type="button" className="fixed inset-0 z-10 cursor-default" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl border border-slate-200 shadow-lg z-20 overflow-hidden">
                    <div className="p-4 border-b border-slate-100">
                      <div className="flex items-start gap-3">
                        <Avatar user={currentUser} size="md" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{currentUser?.name}</p>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{currentUser?.headline}</p>
                        </div>
                      </div>
                      <Link to="/profile/me" onClick={() => setMenuOpen(false)} className="mt-3 block w-full text-center rounded-full border border-[#0a66c2] text-[#0a66c2] text-sm font-semibold py-1 hover:bg-[#eef5fc] hover:border-[#004182] transition-colors">
                        View Profile
                      </Link>
                    </div>
                    <div className="py-2">
                      <Link to="/profile/me" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <Users className="w-4 h-4" /> View profile
                      </Link>
                      <Link to="/profile/me?edit=1" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <Pencil className="w-4 h-4" /> Edit profile
                      </Link>
                      <Link to="/saved" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <Bookmark className="w-4 h-4" /> Saved posts
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          </nav>

          <button type="button" className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md text-slate-600 hover:bg-slate-100" onClick={() => setMobileOpen((v) => !v)} aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen}>
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 py-3 pb-4">
            <form onSubmit={handleSearchSubmit} className="px-1 mb-3">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people, posts, jobs..." className="w-full rounded-md bg-[#eef3f8] pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 border border-transparent focus:border-[#0a66c2] focus:bg-white focus:outline-none" />
              </label>
            </form>
            <nav className="grid grid-cols-2 gap-1">
              {navItems.map(({ to, label, icon: Icon, key }) => {
                const badge = getBadge(key);
                return (
                  <NavLink key={key} to={to} end={to === "/"} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${isActive ? "bg-[#eef5fc] text-[#0a66c2]" : "text-slate-700 hover:bg-slate-50"}`}>
                    <span className="relative">
                      <Icon className="w-5 h-5" />
                      {badge > 0 && <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">{badge > 9 ? "9+" : badge}</span>}
                    </span>
                    <span>{label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-3 px-2">
              <Avatar user={currentUser} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 truncate">{currentUser?.name || "Guest"}</p>
                <p className="text-xs text-slate-500 truncate">Demo mode (no login)</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
