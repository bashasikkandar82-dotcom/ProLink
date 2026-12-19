import { Plus, Info, Briefcase } from "lucide-react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import { useApp } from "../context/AppContext";

const NEWS = [
  { id: "n1", title: "Tech hiring focuses on skills-first roles", meta: "1d ago · 12,340 readers", q: "engineer" },
  { id: "n2", title: "AI tools reshape product workflows", meta: "2d ago · 8,912 readers", q: "AI" },
  { id: "n3", title: "Remote teams double down on async work", meta: "3d ago · 6,104 readers", q: "Remote" },
  { id: "n4", title: "Professionals invest in continuous learning", meta: "4d ago · 5,220 readers", q: "design" },
  { id: "n5", title: "Cloud cost optimization tops engineering agendas", meta: "5d ago · 4,018 readers", q: "cloud" },
];

export default function RightSidebar() {
  const { users, currentUser, getConnectionStatus, sendConnectionRequest, withdrawConnectionRequest, jobs } = useApp();

  const suggestions = users
    .filter((u) => u._id !== currentUser?._id)
    .filter((u) => { const status = getConnectionStatus(u._id); return status === "none" || status === "pending_sent"; })
    .slice(0, 3);

  const topJobs = (jobs || []).slice(0, 2);

  return (
    <div className="space-y-2">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-900 text-sm">Add to your feed</h2>
          <Info className="w-4 h-4 text-slate-500" />
        </div>
        <div className="space-y-4">
          {suggestions.map((person) => {
            const status = getConnectionStatus(person._id);
            return (
              <div key={person._id} className="flex items-start gap-2.5">
                <Link to={`/profile/${person._id}`} className="shrink-0"><Avatar user={person} size="md" /></Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/profile/${person._id}`} className="block text-sm font-semibold text-slate-900 hover:underline truncate">{person.name}</Link>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{person.headline}</p>
                  {status === "pending_sent" ? (
                    <button type="button" onClick={() => withdrawConnectionRequest(person._id)} className="mt-2 px-3 py-1 rounded-full border border-slate-400 text-slate-600 text-sm font-semibold hover:bg-slate-100 transition-colors">Pending</button>
                  ) : (
                    <button type="button" onClick={() => sendConnectionRequest(person._id)} className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-500 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors"><Plus className="w-4 h-4" />Connect</button>
                  )}
                </div>
              </div>
            );
          })}
          {suggestions.length === 0 && <p className="text-sm text-slate-500">No new suggestions right now.</p>}
        </div>
        <Link to="/network" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:bg-slate-100 px-2 py-1.5 -ml-2 rounded">View all recommendations <span aria-hidden="true">?</span></Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-900 text-sm">ProLink News</h2>
          <Info className="w-4 h-4 text-slate-500" />
        </div>
        <p className="text-xs font-medium text-slate-500 mb-2">Top stories</p>
        <ul className="space-y-3">
          {NEWS.map((item) => (
            <li key={item.id}>
              <Link to={`/search?q=${encodeURIComponent(item.q)}`} className="w-full text-left group block">
                <p className="text-sm font-semibold text-slate-800 group-hover:text-[#0a66c2] group-hover:underline leading-snug">{item.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{item.meta}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sticky top-20">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-900 text-sm">Recommended jobs</h2>
          <Briefcase className="w-4 h-4 text-slate-500" />
        </div>
        <div className="space-y-3">
          {topJobs.map((job) => (
            <Link key={job._id} to={`/jobs?job=${job._id}`} className="block group">
              <p className="text-sm font-semibold text-slate-800 group-hover:text-[#0a66c2] group-hover:underline">{job.title}</p>
              <p className="text-xs text-slate-600">{job.company} · {job.location}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{job.employmentType}</p>
            </Link>
          ))}
          {topJobs.length === 0 && <p className="text-sm text-slate-500">No recommendations yet.</p>}
        </div>
        <Link to="/jobs" className="mt-3 inline-block text-sm font-semibold text-slate-600 hover:text-[#0a66c2] hover:underline">See more jobs</Link>

        <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
          <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center text-center">
            <Link to="/profile/me" className="hover:text-[#0a66c2] hover:underline">About</Link>
            <Link to="/search" className="hover:text-[#0a66c2] hover:underline">Discover</Link>
            <Link to="/jobs" className="hover:text-[#0a66c2] hover:underline">Jobs</Link>
            <Link to="/network" className="hover:text-[#0a66c2] hover:underline">Network</Link>
            <Link to="/messaging" className="hover:text-[#0a66c2] hover:underline">Messaging</Link>
          </div>
          <p className="mt-3 text-center text-slate-600"><span className="font-semibold text-[#0a66c2]">LinkedIn</span> Clone · Demo</p>
        </div>
      </div>
    </div>
  );
}
