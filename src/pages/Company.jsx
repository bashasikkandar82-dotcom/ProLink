import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, Building2, Briefcase, MapPin, Globe2, Users, Plus, Check,
  ExternalLink, CalendarDays,
} from "lucide-react";
import Avatar from "../components/Avatar";
import PostCard from "../components/PostCard";
import { useApp } from "../context/AppContext";
import { formatRelativeTime } from "../utils/formatters";

export default function Company() {
  const { id } = useParams();
  const { getCompany, toggleCompanyFollow, currentUser } = useApp();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resolvedId, setResolvedId] = useState(null);
  const [error, setError] = useState("");
  const [errorId, setErrorId] = useState(null);
  const [tab, setTab] = useState("home");
  const [busy, setBusy] = useState(false);
  const actionsRef = useRef({ getCompany, toggleCompanyFollow });

  useEffect(() => {
    actionsRef.current = { getCompany, toggleCompanyFollow };
  }, [getCompany, toggleCompanyFollow]);

  useEffect(() => {
    let mounted = true;
    actionsRef.current.getCompany(id)
      .then((data) => {
        if (!mounted) return;
        setCompany(data);
        setErrorId(null);
        setResolvedId(id);
      })
      .catch((err) => {
        if (!mounted) return;
        setCompany(null);
        setError(err.message || "Company not found.");
        setErrorId(id);
        setResolvedId(id);
      })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [id]);

  const isLoading = loading || resolvedId !== id;
  const displayedError = errorId === id ? error : "";

  const handleFollow = async () => {
    if (!company) return;
    setBusy(true);
    try {
      const following = await toggleCompanyFollow(company._id);
      setCompany((prev) => ({
        ...prev,
        following,
        followersCount: Math.max(0, (prev.followersCount || 0) + (following ? 1 : -1)),
      }));
    } catch (err) {
      setError(err.message || "Could not update follow state.");
      setErrorId(id);
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-slate-500">
        <span className="inline-block w-6 h-6 border-2 border-slate-200 border-t-[#0a66c2] rounded-full animate-spin" />
        <p className="mt-3 text-sm">Loading company profile...</p>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm">
          <Building2 className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-900 mt-3">Company not found</p>
          <p className="text-sm text-rose-600 mt-2">{displayedError}</p>
          <Link to="/jobs" className="inline-block mt-5 px-5 py-2.5 rounded-full bg-[#0a66c2] text-white text-sm font-semibold">Browse jobs</Link>
        </div>
      </div>
    );
  }

  const people = company.people || [];
  const jobs = company.jobs || [];
  const posts = company.posts || [];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-4">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0a66c2]">
        <ArrowLeft className="w-4 h-4" /> Back to jobs
      </Link>

      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="h-36 sm:h-48 bg-cover bg-center" style={{ backgroundImage: `url(${company.coverPhoto || "/assets/covers/cover-company-1.svg"})`, backgroundColor: "#dbeafe" }} />
        <div className="px-5 sm:px-6 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-10">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-white border border-slate-200 shadow flex items-center justify-center overflow-hidden">
              {company.logo ? (
                <img src={company.logo} alt={`${company.name} logo`} className="w-full h-full object-contain p-2" onError={(e) => { e.currentTarget.style.display = "none"; }} />
              ) : (
                <Building2 className="w-8 h-8 text-[#0a66c2]" />
              )}
            </div>
            <div className="flex items-center gap-2 sm:pb-1">
              <button type="button" onClick={handleFollow} disabled={busy} className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold border disabled:opacity-60 ${company.following ? "border-[#0a66c2] text-[#0a66c2] bg-white hover:bg-[#eef5fc]" : "bg-[#0a66c2] text-white border-[#0a66c2] hover:bg-[#004182]"}`}>
                {company.following ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {busy ? "Saving..." : company.following ? "Following" : "Follow"}
              </button>
              <Link to={`/jobs?q=${encodeURIComponent(company.name)}`} className="px-5 py-2 rounded-full border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50">View jobs</Link>
            </div>
          </div>

          <div className="mt-4">
            <h1 className="text-2xl font-semibold text-slate-900">{company.name}</h1>
            <p className="text-sm text-slate-600 mt-1">{company.industry}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{company.headquarters || "Location not listed"}</span>
              <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{company.followersCount || 0} followers</span>
              <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" />{company.jobsCount || 0} open roles</span>
              {company.founded && <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" />Founded {company.founded}</span>}
              {company.website && (
                <a href={company.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[#0a66c2] hover:underline">
                  <Globe2 className="w-3.5 h-3.5" />Website <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {displayedError && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{displayedError}</div>}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-4 py-3 flex flex-wrap gap-2">
        {[
          { id: "home", label: "Home" },
          { id: "jobs", label: `Jobs (${jobs.length})` },
          { id: "people", label: `People (${people.length})` },
          { id: "posts", label: `Posts (${posts.length})` },
        ].map((item) => (
          <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`px-4 py-2 rounded-full text-sm font-semibold ${tab === item.id ? "bg-[#0a66c2] text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            {item.label}
          </button>
        ))}
      </div>

      {(tab === "home" || tab === "jobs") && (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">{tab === "home" ? "About" : "Open roles"}</h2>
          {tab === "home" && <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{company.description || "No description available."}</p>}
          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${tab === "home" ? "mt-5" : ""}`}>
            {jobs.map((job) => (
              <Link key={job._id} to={`/jobs?job=${job._id}`} className="block rounded-xl border border-slate-200 p-4 hover:border-[#0a66c2] hover:bg-[#f8fbff]">
                <p className="font-semibold text-slate-900">{job.title}</p>
                <p className="text-sm text-slate-600 mt-1">{job.location} · {job.employmentType}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span>{job.experienceLevel}</span><span>{job.salary}</span>
                  <span>{formatRelativeTime(job.createdAt)}</span>
                </div>
              </Link>
            ))}
            {jobs.length === 0 && <p className="text-sm text-slate-500">No open roles listed.</p>}
          </div>
          {tab === "home" && (
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-100 pt-5 text-center">
              {[
                ["Company size", company.companySize || "—"],
                ["Founded", company.founded || "—"],
                ["Followers", String(company.followersCount || 0)],
                ["People", String(people.length)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-sm font-semibold text-slate-900">{value}</p>
                  <p className="text-xs text-slate-500">{label}</p>
                </div>
              ))}
            </div>
          )}
        </motion.section>
      )}

      {(tab === "home" || tab === "people") && (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-500" /><h2 className="font-semibold text-slate-900">People at {company.name}</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {people.map((person) => (
              <Link key={person.id || person._id} to={String(person.id || person._id) === String(currentUser?._id) ? "/profile/me" : `/profile/${person.id || person._id}`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
                <Avatar user={{ ...person, _id: String(person.id || person._id) }} size="md" />
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{person.name}</p>
                  <p className="text-sm text-slate-600 truncate">{person.headline}</p>
                  <p className="text-xs text-slate-500 truncate">{person.location}</p>
                </div>
              </Link>
            ))}
            {people.length === 0 && <p className="p-5 text-sm text-slate-500">No linked members yet.</p>}
          </div>
        </motion.section>
      )}

      {(tab === "home" || tab === "posts") && (
        <section className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-5 py-4 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-slate-500" /><h2 className="font-semibold text-slate-900">Recent posts mentioning {company.name}</h2>
          </div>
          {posts.map((post) => <PostCard key={post._id} post={post} />)}
          {posts.length === 0 && <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 text-sm text-slate-500">No posts mention this company yet.</div>}
        </section>
      )}
    </div>
  );
}
