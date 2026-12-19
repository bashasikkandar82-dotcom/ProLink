import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search as SearchIcon, Users, FileText, Briefcase, Building2, AlertCircle } from "lucide-react";
import Avatar from "../components/Avatar";
import PostCard from "../components/PostCard";
import { useApp } from "../context/AppContext";
import { readPreference, writePreference } from "../utils/preferences";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

const emptyResults = { users: [], posts: [], jobs: [], companies: [] };

export default function SearchPage() {
  const { currentUser, globalSearch } = useApp();
  const qParam = useQuery().get("q") || "";
  const navigate = useNavigate();
  const [draft, setDraft] = useState(qParam);
  const [draftParam, setDraftParam] = useState(qParam);
  const q = draftParam === qParam ? draft : qParam;
  const [debouncedQuery, setDebouncedQuery] = useState(qParam.trim());
  const [tab, setTab] = useState(() => readPreference("prolink.searchTab", "all"));
  const [searchState, setSearchState] = useState({ query: "", data: emptyResults, error: "" });
  const [retryCount, setRetryCount] = useState(0);
  const searchRef = useRef(globalSearch);

  useEffect(() => { searchRef.current = globalSearch; }, [globalSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(q.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    if (!debouncedQuery) return undefined;
    let cancelled = false;
    searchRef.current(debouncedQuery)
      .then((data) => { if (!cancelled) setSearchState({ query: debouncedQuery, data, error: "" }); })
      .catch((err) => {
        if (!cancelled) setSearchState({ query: debouncedQuery, data: emptyResults, error: err.message || "Search is unavailable." });
      });
    return () => { cancelled = true; };
  }, [debouncedQuery, retryCount]);

  const isCurrent = searchState.query === debouncedQuery;
  const results = isCurrent ? searchState.data : emptyResults;
  const searching = Boolean(debouncedQuery) && !isCurrent;
  const error = isCurrent ? searchState.error : "";

  const chooseTab = (id) => {
    setTab(id);
    writePreference("prolink.searchTab", id);
  };

  const submit = (e) => {
    e.preventDefault();
    const term = q.trim();
    setDraft(term);
    setDraftParam(qParam);
    setDebouncedQuery(term);
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
  };

  const counts = {
    people: results.users.length,
    posts: results.posts.length,
    jobs: results.jobs.length,
    companies: results.companies.length,
  };
  const tabs = [
    { id: "all", label: "All" },
    { id: "people", label: `People (${counts.people})` },
    { id: "posts", label: `Posts (${counts.posts})` },
    { id: "jobs", label: `Jobs (${counts.jobs})` },
    { id: "companies", label: `Companies (${counts.companies})` },
  ];
  const show = (id) => tab === "all" || tab === id;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <form onSubmit={submit} className="flex gap-3">
          <label className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              value={q}
              onChange={(e) => { setDraft(e.target.value); setDraftParam(qParam); }}
              placeholder="Search people, posts, jobs, and companies"
              className="w-full rounded-md border border-slate-300 pl-9 pr-3 py-2.5 text-sm outline-none focus:border-[#0a66c2] focus:ring-1 focus:ring-[#0a66c2]"
            />
          </label>
          <button type="submit" className="px-5 py-2.5 rounded-full bg-[#0a66c2] text-white text-sm font-semibold hover:bg-[#004182]">Search</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button key={t.id} type="button" onClick={() => chooseTab(t.id)} className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${tab === t.id ? "bg-[#0a66c2] text-white border-[#0a66c2]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {searching && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex items-center justify-center gap-3 text-sm text-slate-500">
          <span className="inline-block w-4 h-4 border-2 border-slate-200 border-t-[#0a66c2] rounded-full animate-spin" /> Searching ProLink...
        </div>
      )}

      {error && !searching && (
        <div className="bg-white rounded-xl border border-rose-200 shadow-sm p-5 flex items-center gap-3 text-sm text-rose-700" role="alert">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
          <button type="button" onClick={() => setRetryCount((n) => n + 1)} className="ml-auto font-semibold underline">Retry</button>
        </div>
      )}

      {!debouncedQuery && !searching && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center text-slate-500">
          <SearchIcon className="w-10 h-10 mx-auto text-slate-300 mb-3" />
          <p className="font-medium text-slate-700">Search ProLink</p>
          <p className="text-sm mt-1">Find people, posts, jobs, and companies across the platform.</p>
        </div>
      )}

      {debouncedQuery && !searching && !error && (
        <div className="space-y-4">
          {show("people") && (
            <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
                <Users className="w-5 h-5 text-slate-500" /><h2 className="font-semibold text-slate-900">People</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {results.users.map((person) => (
                  <Link key={person._id} to={person._id === currentUser?._id ? "/profile/me" : `/profile/${person._id}`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
                    <Avatar user={person} size="md" />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{person.name}</p>
                      <p className="text-sm text-slate-600 truncate">{person.headline}</p>
                      <p className="text-xs text-slate-500 truncate">{person.location}</p>
                    </div>
                  </Link>
                ))}
                {results.users.length === 0 && <p className="p-5 text-sm text-slate-500">No people found.</p>}
              </div>
            </motion.section>
          )}

          {show("posts") && (
            <section className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-5 py-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-500" /><h2 className="font-semibold text-slate-900">Posts</h2>
              </div>
              {results.posts.map((post) => <PostCard key={post._id} post={post} />)}
              {results.posts.length === 0 && <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 text-sm text-slate-500">No posts found.</div>}
            </section>
          )}

          {show("companies") && (
            <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-slate-500" /><h2 className="font-semibold text-slate-900">Companies</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {results.companies.map((c) => (
                  <Link key={c._id} to={`/companies/${c._id}`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
                    <img src={c.logo} alt="" loading="lazy" className="w-10 h-10 rounded-md border border-slate-200 bg-white object-contain p-1" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500 truncate">{c.industry}{c.headquarters ? ` · ${c.headquarters}` : ""}</p>
                    </div>
                  </Link>
                ))}
                {results.companies.length === 0 && <p className="p-5 text-sm text-slate-500">No companies found.</p>}
              </div>
            </motion.section>
          )}

          {show("jobs") && (
            <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-slate-500" /><h2 className="font-semibold text-slate-900">Jobs</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {results.jobs.map((job) => (
                  <Link key={job._id} to={`/jobs?job=${job._id}`} className="block p-4 hover:bg-slate-50">
                    <p className="font-semibold text-slate-900">{job.title}</p>
                    <p className="text-sm text-slate-700">{job.company}</p>
                    <p className="text-sm text-slate-500">{job.location} · {job.employmentType} · {job.experienceLevel}</p>
                  </Link>
                ))}
                {results.jobs.length === 0 && <p className="p-5 text-sm text-slate-500">No jobs found.</p>}
              </div>
            </motion.section>
          )}
        </div>
      )}
    </div>
  );
}
