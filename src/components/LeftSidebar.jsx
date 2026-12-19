import { Bookmark, Plus, Users, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import { useApp } from "../context/AppContext";

export default function LeftSidebar() {
  const { currentUser, savedPostIds } = useApp();
  if (!currentUser) return null;

  const recentGroups = ["React Developers", "Cloud Architecture", "UI/UX Community", "JavaScript India"];

  return (
    <div className="space-y-2">
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="relative">
          <div className="h-16 sm:h-20 bg-slate-200 bg-cover bg-center" style={{ backgroundImage: `url(${currentUser.coverPhoto || "/assets/covers/cover-1.svg"})` }} />
          <Link to="/profile/me" className="absolute left-1/2 -translate-x-1/2 -bottom-8 sm:left-4 sm:translate-x-0">
            <Avatar user={currentUser} size="lg" className="ring-2 ring-white" />
          </Link>
        </div>

        <div className="pt-10 px-4 pb-4 text-center sm:text-left border-b border-slate-200">
          <Link to="/profile/me" className="block group">
            <h2 className="font-semibold text-slate-900 group-hover:underline decoration-[#0a66c2] underline-offset-2">{currentUser.name}</h2>
          </Link>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">{currentUser.headline}</p>
          <p className="text-xs text-slate-400 mt-1">{currentUser.location}</p>
        </div>

        <div className="hidden sm:block border-b border-slate-200">
          <Link to="/profile/me" className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 text-xs">
            <span className="text-slate-500 font-medium">Profile viewers</span>
            <span className="text-[#0a66c2] font-semibold">{currentUser.profileViews || 142}</span>
          </Link>
          <Link to="/profile/me" className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 text-xs -mt-1">
            <span className="text-slate-500 font-medium">Post impressions</span>
            <span className="text-[#0a66c2] font-semibold">{currentUser.postImpressions || 1284}</span>
          </Link>
          <Link to="/network" className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 text-xs -mt-1">
            <span className="text-slate-500 font-medium">Connections</span>
            <span className="text-[#0a66c2] font-semibold">{currentUser.connections?.length || 0}</span>
          </Link>
        </div>

        <Link to="/saved" className="hidden sm:flex w-full items-center gap-2 px-4 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">
          <Bookmark className="w-4 h-4 text-slate-500" />
          Saved items <span className="ml-auto text-[#0a66c2]">{savedPostIds?.length || 0}</span>
        </Link>
      </div>

      <div className="hidden sm:block bg-white rounded-xl border border-slate-200 shadow-sm p-3 sticky top-20">
        <p className="text-xs text-slate-500 mb-2 px-1">Recent</p>
        <ul className="space-y-1">
          {recentGroups.map((g) => (
            <li key={g}>
              <Link to={`/search?q=${encodeURIComponent(g)}`} className="w-full text-left flex items-center gap-2 px-1.5 py-1.5 rounded text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{g}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
          <Link to="/network" className="w-full flex items-center justify-between px-1.5 text-xs font-semibold text-[#0a66c2] hover:underline">
            <span>Groups</span>
            <span className="text-slate-500 text-[11px]">4</span>
          </Link>
          <Link to="/jobs" className="w-full flex items-center justify-between px-1.5 text-xs font-semibold text-[#0a66c2] hover:underline">
            <span>Events</span>
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
          </Link>
          <Link to="/saved" className="w-full flex items-center justify-between px-1.5 text-xs font-semibold text-[#0a66c2] hover:underline">
            <span>Followed hashtags</span>
            <Plus className="w-4 h-4 text-slate-500" />
          </Link>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100">
          <Link to="/search" className="block w-full text-center text-xs font-semibold text-slate-500 hover:bg-slate-100 py-1.5 rounded">
            Discover more
          </Link>
        </div>
      </div>
    </div>
  );
}
