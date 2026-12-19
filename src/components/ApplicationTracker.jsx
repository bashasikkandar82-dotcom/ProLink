import { useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, ChevronDown, ExternalLink } from "lucide-react";

const STATUSES = ["Applied", "Under Review", "Shortlisted", "Interview", "Rejected", "Withdrawn"];

const STATUS_STYLES = {
  Applied: "bg-slate-100 text-slate-700",
  "Under Review": "bg-amber-50 text-amber-700",
  Shortlisted: "bg-sky-50 text-sky-700",
  Interview: "bg-indigo-50 text-indigo-700",
  Rejected: "bg-rose-50 text-rose-700",
  Withdrawn: "bg-slate-200 text-slate-600",
};

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function ApplicationTracker({ applications, onStatusChange, onWithdraw }) {
  const [open, setOpen] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const list = applications || [];

  const counts = list.reduce((acc, app) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {});

  const changeStatus = async (app, status) => {
    setError("");
    setBusyId(app.jobId);
    try {
      await onStatusChange(app.jobId, status);
    } catch (err) {
      setError(err.message || "Could not update this application.");
    } finally {
      setBusyId(null);
    }
  };

  const withdraw = async (app) => {
    setError("");
    setBusyId(app.jobId);
    try {
      await onWithdraw(app.jobId);
    } catch (err) {
      setError(err.message || "Could not withdraw this application.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-5">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50">
        <span className="flex items-center gap-2.5">
          <ClipboardList className="w-5 h-5 text-[#0a66c2]" />
          <span className="font-semibold text-slate-900">Application tracker</span>
          <span className="text-xs font-semibold text-[#0a66c2] bg-[#eef5fc] rounded-full px-2 py-0.5">{list.length}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="border-t border-slate-100 px-4 sm:px-5 py-4">
          {list.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {STATUSES.filter((s) => counts[s]).map((status) => (
                <span key={status} className={`text-xs font-semibold rounded-full px-2.5 py-1 ${STATUS_STYLES[status] || "bg-slate-100 text-slate-700"}`}>
                  {status}: {counts[status]}
                </span>
              ))}
            </div>
          )}

          {error && <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}

          {list.length === 0 ? (
            <div className="py-8 text-center text-slate-500">
              <p className="font-medium text-slate-700">No applications yet</p>
              <p className="text-sm mt-1">Apply to a job below and track every status change here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {list.map((app) => (
                <li key={app._id || app.jobId} className="py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <Link to={`/jobs?job=${app.jobId}`} className="font-semibold text-slate-900 hover:text-[#0a66c2] hover:underline line-clamp-1">
                      {app.job?.title || "Job"} <ExternalLink className="inline w-3 h-3" />
                    </Link>
                    <p className="text-sm text-slate-600 truncate">{app.job?.company || "Company"}{app.job?.location ? ` · ${app.job.location}` : ""}</p>
                    <p className="text-xs text-slate-400 mt-0.5">Applied {formatDate(app.appliedAt)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="relative">
                      <span className="sr-only">Status for {app.job?.title}</span>
                      <select
                        value={app.status}
                        disabled={busyId === app.jobId}
                        onChange={(e) => changeStatus(app, e.target.value)}
                        className={`appearance-none rounded-full pl-3 pr-8 py-1.5 text-xs font-semibold border-0 outline-none cursor-pointer disabled:opacity-60 ${STATUS_STYLES[app.status] || "bg-slate-100 text-slate-700"}`}
                      >
                        {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                    </label>
                    {app.status !== "Withdrawn" && (
                      <button type="button" disabled={busyId === app.jobId} onClick={() => withdraw(app)} className="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
                        Withdraw
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[11px] text-slate-400">Demo tracker: statuses are stored in the app database and update instantly.</p>
        </div>
      )}
    </section>
  );
}
