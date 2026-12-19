import { useState } from "react";
import { Eye, FileText, ThumbsUp, MessageCircle, Repeat2, Users, Info, BarChart3, TrendingUp } from "lucide-react";

export default function AnalyticsPanel({ analytics, loading = false, error = "", onRetry }) {
  const [chart, setChart] = useState("weekly");
  const [activeIndex, setActiveIndex] = useState(null);

  if (loading) {
    return (
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-slate-900 mb-4">Analytics</h2>
        <div className="h-48 flex items-center justify-center">
          <span className="inline-block w-6 h-6 border-2 border-slate-200 border-t-[#0a66c2] rounded-full animate-spin" />
        </div>
      </section>
    );
  }

  if (error || !analytics) {
    return (
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-slate-900 mb-2">Analytics</h2>
        <p className="text-sm text-rose-700">{error || "Analytics are unavailable right now."}</p>
        {onRetry && <button type="button" onClick={onRetry} className="mt-3 px-4 py-2 rounded-full border border-[#0a66c2] text-[#0a66c2] text-sm font-semibold hover:bg-[#eef5fc]">Retry</button>}
      </section>
    );
  }

  const totals = analytics.totals || {};
  const weekly = analytics.weeklyEngagement || [];
  const growth = analytics.monthlyGrowth || [];
  const points = chart === "weekly" ? weekly : growth;
  const maxValue = Math.max(1, ...points.map((p) => p.value || 0));
  const active = activeIndex === null ? null : points[activeIndex];
  const tiles = [
    { label: "Profile views", value: analytics.profileViews, icon: Eye, hint: "All time" },
    { label: "Post impressions", value: analytics.postImpressions, icon: BarChart3, hint: `${totals.posts || 0} posts` },
    { label: "Total reactions", value: totals.reactions, icon: ThumbsUp, hint: "On your posts" },
    { label: "Comments", value: totals.comments, icon: MessageCircle, hint: "On your posts" },
    { label: "Shares", value: totals.shares, icon: Repeat2, hint: "Your posts shared" },
    { label: "Followers", value: totals.followers, icon: Users, hint: "Current total" },
  ];

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Analytics</h2>
          <p className="text-sm text-slate-500 mt-0.5">See how your profile and posts are performing.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Live totals
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <div className="flex items-center gap-2 text-slate-500">
              <tile.icon className="w-4 h-4" />
              <span className="text-xs font-medium">{tile.label}</span>
            </div>
            <p className="text-2xl font-semibold text-slate-900 mt-1.5">{Number(tile.value || 0).toLocaleString()}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">{tile.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-semibold text-slate-900">Performance over time</h3>
          <div className="inline-flex rounded-full bg-slate-100 p-1" role="tablist" aria-label="Chart period">
            <button type="button" role="tab" aria-selected={chart === "weekly"} onClick={() => { setChart("weekly"); setActiveIndex(null); }} className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${chart === "weekly" ? "bg-white text-[#0a66c2] shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
              Weekly engagement
            </button>
            <button type="button" role="tab" aria-selected={chart === "growth"} onClick={() => { setChart("growth"); setActiveIndex(null); }} className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${chart === "growth" ? "bg-white text-[#0a66c2] shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
              Follower growth
            </button>
          </div>
        </div>

        {chart === "weekly" ? (
          <div className="flex items-end gap-2 h-40 pb-1">
            {weekly.map((point, i) => {
              const height = Math.max(8, Math.round(((point.value || 0) / maxValue) * 100));
              const isActive = activeIndex === i;
              return (
                <button key={point.label} type="button" onMouseEnter={() => setActiveIndex(i)} onMouseLeave={() => setActiveIndex(null)} onFocus={() => setActiveIndex(i)} onBlur={() => setActiveIndex(null)} onClick={() => setActiveIndex(isActive ? null : i)} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group" aria-label={`${point.label}: ${point.value} interactions`}>
                  <span className={`text-xs font-semibold ${isActive ? "text-[#0a66c2]" : "text-slate-400 opacity-0 group-hover:opacity-100"}`}>{point.value}</span>
                  <span className={`w-full max-w-9 rounded-t-md transition-all ${isActive ? "bg-[#0a66c2]" : "bg-[#bfdbfe] group-hover:bg-[#0a66c2]"}`} style={{ height: `${height}%` }} />
                  <span className={`text-[11px] ${isActive ? "text-[#0a66c2] font-semibold" : "text-slate-500"}`}>{point.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="relative">
            <svg viewBox="0 0 300 120" className="w-full h-40" role="img" aria-label="Follower growth trend">
              <line x1="10" y1="105" x2="290" y2="105" stroke="#e2e8f0" strokeWidth="1" />
              <line x1="10" y1="20" x2="10" y2="105" stroke="#e2e8f0" strokeWidth="1" />
              <polyline
                points={growth.map((p, i) => `${10 + (i * 280) / Math.max(1, growth.length - 1)},${100 - ((p.value || 0) / maxValue) * 75}`).join(" ")}
                fill="none"
                stroke="#0a66c2"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {growth.map((p, i) => {
                const cx = 10 + (i * 280) / Math.max(1, growth.length - 1);
                const cy = 100 - ((p.value || 0) / maxValue) * 75;
                return (
                  <circle key={p.label} cx={cx} cy={cy} r={activeIndex === i ? 5 : 3.5} fill={activeIndex === i ? "#0a66c2" : "#ffffff"} stroke="#0a66c2" strokeWidth="2" onMouseEnter={() => setActiveIndex(i)} onMouseLeave={() => setActiveIndex(null)} onClick={() => setActiveIndex(activeIndex === i ? null : i)} className="cursor-pointer" />
                );
              })}
            </svg>
            <div className="flex justify-between px-2 text-[11px] text-slate-500">
              {growth.map((p, i) => (
                <button key={p.label} type="button" onMouseEnter={() => setActiveIndex(i)} onMouseLeave={() => setActiveIndex(null)} onFocus={() => setActiveIndex(i)} onBlur={() => setActiveIndex(null)} onClick={() => setActiveIndex(activeIndex === i ? null : i)} className={activeIndex === i ? "text-[#0a66c2] font-semibold" : "hover:text-slate-800"}>{p.label}</button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
          <p className="text-xs text-slate-600">
            {active ? <span><strong className="text-slate-900">{active.label}</strong>: {active.value} {chart === "weekly" ? "interactions" : "followers"}</span> : <span>Hover or tap a point to inspect it.</span>}
          </p>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Info className="w-3.5 h-3.5 shrink-0" />
            {chart === "weekly" ? "Weekly engagement is a demo estimate from real totals." : "Follower growth is a demo estimate from your real follower count."}
          </p>
        </div>
      </div>

      {(analytics.topPosts || []).length > 0 && (
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4 text-slate-500" />
            <h3 className="font-semibold text-slate-900">Your top posts</h3>
          </div>
          <ul className="space-y-3">
            {analytics.topPosts.map((post) => (
              <li key={post.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-slate-800 line-clamp-2">{post.label}</p>
                  <span className="shrink-0 text-xs font-semibold text-[#0a66c2] bg-[#eef5fc] rounded-full px-2 py-0.5">{post.impressions} views</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" />{post.reactions} reactions</span>
                  <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" />{post.comments} comments</span>
                  <span className="flex items-center gap-1"><Repeat2 className="w-3.5 h-3.5" />{post.shares} shares</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5" />Impressions are estimated from real reactions and comments.</p>
        </div>
      )}
    </section>
  );
}
