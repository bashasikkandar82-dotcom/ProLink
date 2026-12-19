import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, Briefcase, Clock, MapPin, Search, Plus, X, Send, Building2 } from "lucide-react";
import Modal from "../components/Modal";
import ApplicationTracker from "../components/ApplicationTracker";
import { useApp } from "../context/AppContext";
import { formatRelativeTime } from "../utils/formatters";
import { readPreference, writePreference } from "../utils/preferences";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

const emptyForm = {
  title: "", company: "", location: "", workplaceType: "On-site",
  employmentType: "Full-time", experienceLevel: "Mid level", salary: "",
  description: "", requirements: "", skills: "",
};

export default function Jobs() {
  const {
    jobs, companies, applications, toggleSaveJob, applyToJob, withdrawApplication,
    updateApplicationStatus, createJob, currentUser,
  } = useApp();

  const qp = useQuery();
  const [query, setQuery] = useState(qp.get("q") || "");
  const [location, setLocation] = useState(qp.get("location") || "");
  const [jobType, setJobType] = useState(qp.get("type") || "all");
  const [workplace, setWorkplace] = useState(qp.get("workplace") || "all");
  const [experience, setExperience] = useState(qp.get("experience") || "all");
  const [filter, setFilter] = useState(() => readPreference("prolink.jobFilter", "all"));
  const [manualJobId, setManualJobId] = useState(null);
  const [postOpen, setPostOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { writePreference("prolink.jobFilter", filter); }, [filter]);

  const savedJobIds = useMemo(() => jobs.filter((j) => j.saved).map((j) => j._id), [jobs]);
  const appliedJobIds = useMemo(() => jobs.filter((j) => j.applied).map((j) => j._id), [jobs]);
  const applicationByJobId = useMemo(() => new Map(applications.map((a) => [a.jobId, a])), [applications]);

  const companyByName = useMemo(() => {
    const map = new Map();
    for (const company of companies) map.set(company.name.toLowerCase(), company);
    return map;
  }, [companies]);

  const logoFor = (name) => {
    const found = companyByName.get(String(name || "").toLowerCase());
    return found?.logo || "/assets/logos/default.svg";
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const loc = location.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesQuery = !q || `${job.title} ${job.company} ${(job.skills || []).join(" ")} ${job.description} ${job.experienceLevel || ""}`.toLowerCase().includes(q);
      const matchesLoc = !loc || String(job.location || "").toLowerCase().includes(loc);
      const matchesType = jobType === "all" || job.employmentType === jobType || job.jobType === jobType;
      const matchesWorkplace = workplace === "all" || job.workplaceType === workplace;
      const matchesExperience = experience === "all" || (job.experienceLevel || "Mid level") === experience;
      const matchesFilter = filter === "all"
        || (filter === "saved" && savedJobIds.includes(job._id))
        || (filter === "applied" && appliedJobIds.includes(job._id))
        || (filter === "posted" && job.postedBy === currentUser?._id);
      return matchesQuery && matchesLoc && matchesType && matchesWorkplace && matchesExperience && matchesFilter;
    });
  }, [jobs, query, location, jobType, workplace, experience, filter, savedJobIds, appliedJobIds, currentUser?._id]);

  const selected = jobs.find((j) => j._id === (manualJobId || qp.get("job"))) || filtered[0] || null;
  const selectedApplication = selected ? applicationByJobId.get(selected._id) : null;

  const clearFilters = () => {
    setQuery(""); setLocation(""); setJobType("all"); setWorkplace("all"); setExperience("all"); setFilter("all");
  };

  const doApply = async () => {
    if (!selected) return;
    setSaving(true);
    setError("");
    try {
      await applyToJob(selected._id, coverLetter);
      setApplyOpen(false);
      setCoverLetter("");
    } catch (err) {
      setError(err.message || "Could not apply.");
    } finally {
      setSaving(false);
    }
  };

  const doWithdraw = async () => {
    if (!selected) return;
    setSaving(true);
    setError("");
    try {
      await withdrawApplication(selected._id);
    } catch (err) {
      setError(err.message || "Could not withdraw application.");
    } finally {
      setSaving(false);
    }
  };

  const doUpdateStatus = async (jobId, status) => {
    await updateApplicationStatus(jobId, status);
  };

  const doPost = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (!form.title.trim() || !form.company.trim()) throw new Error("Title and company are required.");
      const created = await createJob(form);
      setPostOpen(false);
      setForm(emptyForm);
      setManualJobId(created._id);
    } catch (err) {
      setError(err.message || "Could not post job.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-[#0a66c2]" />
              Find your next role
            </h1>
            <p className="text-sm text-slate-500 mt-1">Search roles, save favorites, apply, and track your applications.</p>
          </div>
          <button type="button" onClick={() => { setError(""); setPostOpen(true); }} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0a66c2] text-white text-sm font-semibold hover:bg-[#004182]">
            <Plus className="w-4 h-4" /> Post a job
          </button>
        </div>

        {error && !applyOpen && !postOpen && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <label className="sm:col-span-2 lg:col-span-4 relative block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title, skill, or company" className="w-full rounded-md border border-slate-300 pl-9 pr-3 py-2.5 text-sm outline-none focus:border-[#0a66c2] focus:ring-1 focus:ring-[#0a66c2]" />
          </label>
          <label className="lg:col-span-3 relative block">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, state, or 'Remote'" className="w-full rounded-md border border-slate-300 pl-9 pr-3 py-2.5 text-sm outline-none focus:border-[#0a66c2] focus:ring-1 focus:ring-[#0a66c2]" />
          </label>
          <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#0a66c2]" aria-label="Job type">
            <option value="all">All types</option>
            <option>Full-time</option><option>Part-time</option><option>Internship</option><option>Contract</option>
          </select>
          <select value={workplace} onChange={(e) => setWorkplace(e.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#0a66c2]" aria-label="Workplace type">
            <option value="all">All workplaces</option><option>Remote</option><option>Hybrid</option><option>On-site</option>
          </select>
          <select value={experience} onChange={(e) => setExperience(e.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#0a66c2]" aria-label="Experience level">
            <option value="all">All levels</option><option>Entry level</option><option>Mid level</option><option>Senior level</option>
          </select>
          <button type="button" onClick={clearFilters} className="rounded-md border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Clear</button>
        </div>

        {companies.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-2">Featured companies</p>
            <div className="flex flex-wrap gap-2">
              {companies.slice(0, 10).map((c) => (
                <Link key={c._id} to={`/companies/${c._id}`} className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-slate-200 text-xs text-slate-700 hover:bg-slate-50 hover:border-[#0a66c2]">
                  <img src={c.logo} alt="" loading="lazy" className="w-4 h-4 object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: "all", label: "All jobs" }, { id: "saved", label: "Saved" },
            { id: "applied", label: "Applied" }, { id: "posted", label: "Posted by me" },
          ].map((f) => (
            <button key={f.id} type="button" onClick={() => setFilter(f.id)} className={`px-3 py-1.5 rounded-full text-sm font-semibold border ${filter === f.id ? "bg-[#0a66c2] text-white border-[#0a66c2]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <ApplicationTracker
        applications={applications}
        onStatusChange={doUpdateStatus}
        onWithdraw={withdrawApplication}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Jobs for you</h2>
            <span className="text-xs text-slate-500">{filtered.length} results</span>
          </div>
          <ul className="divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
            <AnimatePresence initial={false}>
              {filtered.map((job) => {
                const active = selected?._id === job._id;
                const company = companyByName.get(String(job.company || "").toLowerCase());
                return (
                  <motion.li key={job._id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button type="button" onClick={() => setManualJobId(job._id)} className={`w-full text-left p-4 hover:bg-slate-50 transition-colors ${active ? "bg-[#eef5fc]" : ""}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className={`font-semibold ${active ? "text-[#0a66c2]" : "text-slate-900"} line-clamp-1`}>{job.title}</p>
                          <p className="text-sm text-slate-700 mt-0.5 flex items-center gap-2">
                            <img src={logoFor(job.company)} alt="" loading="lazy" className="w-5 h-5 rounded object-contain bg-white border border-slate-200" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                            {job.company}
                          </p>
                          <p className="text-sm text-slate-500 mt-0.5">{job.location}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="text-emerald-700 font-medium">{job.salary}</span>
                            <span>{job.experienceLevel || "Mid level"}</span>
                            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{formatRelativeTime(job.createdAt)}</span>
                            {job.applied && <span className="font-medium text-emerald-700">{applicationByJobId.get(job._id)?.status || "Applied"}</span>}
                          </div>
                          {company && <span className="sr-only">{company.name} company profile available</span>}
                        </div>
                        <Bookmark className={`w-5 h-5 shrink-0 ${savedJobIds.includes(job._id) ? "fill-[#0a66c2] text-[#0a66c2]" : "text-slate-400"}`} />
                      </div>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {filtered.length === 0 && <li className="p-8 text-center text-slate-500"><p className="font-medium text-slate-700">No jobs found</p><p className="text-sm mt-1">Try adjusting your search or filters.</p></li>}
          </ul>
        </div>

        <motion.div layout className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm min-h-[420px]">
          {selected ? (
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  {(() => {
                    const company = companyByName.get(String(selected.company || "").toLowerCase());
                    const logo = (
                      <img src={logoFor(selected.company)} alt="" loading="lazy" className="w-8 h-8 rounded-md object-contain bg-white border border-slate-200 p-1" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    );
                    return company ? (
                      <Link to={`/companies/${company._id}`} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-[#0a66c2] hover:underline">
                        {logo}<Building2 className="w-3.5 h-3.5" />{selected.company}
                      </Link>
                    ) : (
                      <p className="text-sm text-slate-600 flex items-center gap-2">{logo}{selected.company}</p>
                    );
                  })()}
                  <h2 className="text-2xl font-semibold text-slate-900 mt-1">{selected.title}</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" />{selected.location}</span>
                    <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" />Posted {formatRelativeTime(selected.createdAt)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">{selected.workplaceType}</span>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">{selected.employmentType}</span>
                    <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">{selected.experienceLevel || "Mid level"}</span>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">{selected.salary}</span>
                  </div>
                </div>
                <button type="button" onClick={() => toggleSaveJob(selected._id)} className={`p-2 rounded-full border transition-colors ${savedJobIds.includes(selected._id) ? "border-[#0a66c2] text-[#0a66c2] bg-[#eef5fc]" : "border-slate-300 text-slate-600 hover:bg-slate-50"}`} aria-label={savedJobIds.includes(selected._id) ? "Unsave job" : "Save job"}>
                  <Bookmark className={`w-5 h-5 ${savedJobIds.includes(selected._id) ? "fill-current" : ""}`} />
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {selected.applied ? (
                  <>
                    <span className="inline-flex items-center px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-sm border border-emerald-200">
                      Applied · {selectedApplication?.status || "Submitted"}
                    </span>
                    <button type="button" onClick={doWithdraw} disabled={saving} className="px-4 py-2 rounded-full border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 disabled:opacity-60">
                      Withdraw
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => { setError(""); setApplyOpen(true); }} className="px-6 py-2.5 rounded-full bg-[#0a66c2] text-white font-semibold text-sm hover:bg-[#004182] transition-colors">
                    Easy Apply
                  </button>
                )}
                <button type="button" onClick={() => toggleSaveJob(selected._id)} className="px-6 py-2.5 rounded-full border border-[#0a66c2] text-[#0a66c2] font-semibold text-sm hover:bg-[#eef5fc] transition-colors">
                  {savedJobIds.includes(selected._id) ? "Saved" : "Save"}
                </button>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-200">
                <h3 className="font-semibold text-slate-900 mb-2">About the job</h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{selected.description}</p>
                {selected.requirements?.length > 0 && (
                  <>
                    <h3 className="font-semibold text-slate-900 mt-5 mb-2">Requirements</h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                      {selected.requirements.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </>
                )}
                <h3 className="font-semibold text-slate-900 mt-5 mb-2">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {(selected.skills || []).map((skill) => <span key={skill} className="px-3 py-1.5 rounded-full bg-[#eef5fc] text-[#0a66c2] text-sm font-medium">{skill}</span>)}
                  {(selected.skills || []).length === 0 && <span className="text-sm text-slate-500">No skills listed.</span>}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-10 text-center text-slate-500"><p className="font-medium text-slate-700">Select a job to see details</p></div>
          )}
        </motion.div>
      </div>

      <Modal isOpen={applyOpen} onClose={() => setApplyOpen(false)} title={`Apply to ${selected?.title || "job"}`} maxWidth="max-w-xl">
        <div className="p-5 space-y-4">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1.5">Cover letter (optional)</span>
            <textarea value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} className="input min-h-[160px]" placeholder="Tell the employer why you're a great fit..." maxLength={2000} />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApplyOpen(false)} className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="button" onClick={doApply} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0a66c2] hover:bg-[#004182] disabled:opacity-60"><Send className="w-4 h-4" />{saving ? "Submitting..." : "Submit application"}</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={postOpen} onClose={() => setPostOpen(false)} title="Post a job" maxWidth="max-w-2xl">
        <form onSubmit={doPost} className="p-5 space-y-4">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Job title *"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" required /></Field>
            <Field label="Company *"><input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="input" required /></Field>
            <Field label="Location"><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input" /></Field>
            <Field label="Salary"><input value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} className="input" /></Field>
            <Field label="Job type"><select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })} className="input"><option>Full-time</option><option>Part-time</option><option>Internship</option><option>Contract</option></select></Field>
            <Field label="Workplace type"><select value={form.workplaceType} onChange={(e) => setForm({ ...form, workplaceType: e.target.value })} className="input"><option>On-site</option><option>Hybrid</option><option>Remote</option></select></Field>
            <Field label="Experience level"><select value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })} className="input"><option>Entry level</option><option>Mid level</option><option>Senior level</option></select></Field>
          </div>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input min-h-[120px]" /></Field>
          <Field label="Requirements"><textarea value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} className="input min-h-[90px]" /></Field>
          <Field label="Skills (comma separated)"><input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} className="input" placeholder="React.js, Node.js, SQL" /></Field>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setPostOpen(false)} className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-100"><X className="inline w-4 h-4 mr-1" />Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0a66c2] hover:bg-[#004182] disabled:opacity-60">{saving ? "Posting..." : "Publish job"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Field({ label, children }) {
  return <label className="block"><span className="block text-sm font-medium text-slate-700 mb-1.5">{label}</span>{children}</label>;
}
