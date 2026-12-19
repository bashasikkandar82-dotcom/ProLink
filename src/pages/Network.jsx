import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, UserPlus, X, Search, MessageSquareText, Sparkles, RefreshCw } from "lucide-react";
import Avatar from "../components/Avatar";
import { useApp } from "../context/AppContext";

export default function Network() {
  const {
    users, currentUser, requests, getConnectionStatus, sendConnectionRequest,
    acceptConnectionRequest, ignoreConnectionRequest, withdrawConnectionRequest, removeConnection,
    toggleFollow, getRecommendations,
  } = useApp();
  const [tab, setTab] = useState("grow");
  const [search, setSearch] = useState("");
  const [followOverrides, setFollowOverrides] = useState({});
  const [recommendations, setRecommendations] = useState([]);
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState("");

  const loadRecommendations = async () => {
    setRecLoading(true);
    setRecError("");
    try {
      setRecommendations(await getRecommendations());
    } catch (err) {
      setRecError(err.message || "Could not load recommendations.");
    } finally {
      setRecLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => {
      if (mounted && currentUser?._id) loadRecommendations().catch(() => {});
    });
    return () => { mounted = false; };
  }, [currentUser?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const isFollowing = (id) => followOverrides[id] ?? (currentUser?.following || []).map(String).includes(String(id));

  const incoming = requests.filter((r) => r.toUserId === currentUser?._id && r.status === "pending");
  const outgoing = requests.filter((r) => r.fromUserId === currentUser?._id && r.status === "pending");
  const connections = users.filter((u) => (currentUser?.connections || []).includes(u._id));

  const runAndReload = async (action) => {
    await action();
    await loadRecommendations();
  };

  const q = search.trim().toLowerCase();
  const suggestions = useMemo(() => recommendations.filter((u) => {
    if (u._id === currentUser?._id || (currentUser?.connections || []).includes(u._id)) return false;
    if (!q) return true;
    return `${u.name} ${u.headline} ${u.location} ${(u.reasons || []).join(" ")}`.toLowerCase().includes(q);
  }), [recommendations, currentUser?._id, currentUser?.connections, q]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200">
              <h1 className="text-lg font-semibold text-slate-900">Manage my network</h1>
            </div>
            <div className="p-3 space-y-1">
              <label className="relative block mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search people" className="w-full rounded-md bg-[#eef3f8] pl-9 pr-3 py-2 text-sm outline-none border border-transparent focus:border-[#0a66c2] focus:bg-white" />
              </label>
              {[
                { id: "grow", label: "Grow", count: suggestions.length },
                { id: "invitations", label: "Invitations", count: incoming.length },
                { id: "sent", label: "Sent", count: outgoing.length },
                { id: "connections", label: "Connections", count: connections.length },
              ].map((item) => (
                <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`w-full flex items-center justify-between px-3 py-3 rounded-lg text-sm ${tab === item.id ? "bg-[#eef5fc] text-[#0a66c2] font-semibold" : "text-slate-700 hover:bg-slate-50"}`}>
                  <span>{item.label}</span>
                  <span className="text-slate-500">{item.count}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <main className="lg:col-span-8 space-y-4">
          {tab === "invitations" && (
            <section className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-semibold text-slate-900">Invitations</h2>
                <span className="text-sm text-slate-500">{incoming.length} pending</span>
              </div>
              <div className="divide-y divide-slate-100">
                {incoming.map((req) => {
                  const person = users.find((u) => u._id === req.fromUserId);
                  if (!person) return null;
                  return (
                    <div key={req._id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                      <Link to={`/profile/${person._id}`} className="shrink-0"><Avatar user={person} size="lg" /></Link>
                      <div className="flex-1 min-w-0">
                        <Link to={`/profile/${person._id}`} className="font-semibold text-slate-900 hover:underline decoration-[#0a66c2] underline-offset-2">{person.name}</Link>
                        <p className="text-sm text-slate-600 line-clamp-2">{person.headline}</p>
                        {req.note && <p className="text-xs text-slate-500 mt-2 italic line-clamp-2">"{req.note}"</p>}
                      </div>
                      <div className="flex items-center gap-2 sm:ml-auto">
                        <button type="button" onClick={() => ignoreConnectionRequest(req._id)} className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-100">Ignore</button>
                        <button type="button" onClick={() => acceptConnectionRequest(req._id)} className="px-4 py-2 rounded-full border border-[#0a66c2] text-[#0a66c2] text-sm font-semibold hover:bg-[#eef5fc]">Accept</button>
                      </div>
                    </div>
                  );
                })}
                {incoming.length === 0 && <div className="p-8 text-center text-slate-500"><p className="font-medium text-slate-700">No pending invitations</p><p className="text-sm mt-1">When people invite you to connect, you'll see them here.</p></div>}
              </div>
            </section>
          )}

          {tab === "sent" && (
            <section className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-200"><h2 className="font-semibold text-slate-900">Sent invitations</h2></div>
              <div className="divide-y divide-slate-100">
                {outgoing.map((req) => {
                  const person = users.find((u) => u._id === req.toUserId);
                  if (!person) return null;
                  return (
                    <div key={req._id} className="p-4 sm:p-5 flex items-center gap-4">
                      <Link to={`/profile/${person._id}`}><Avatar user={person} size="md" /></Link>
                      <div className="flex-1 min-w-0">
                        <Link to={`/profile/${person._id}`} className="font-semibold text-slate-900 hover:underline">{person.name}</Link>
                        <p className="text-sm text-slate-500 truncate">{person.headline}</p>
                      </div>
                      <button type="button" onClick={() => withdrawConnectionRequest(person._id)} className="px-4 py-2 rounded-full border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50">Withdraw</button>
                    </div>
                  );
                })}
                {outgoing.length === 0 && <div className="p-8 text-center text-slate-500">No sent invitations.</div>}
              </div>
            </section>
          )}

          {tab === "connections" && (
            <section className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-semibold text-slate-900">Your connections</h2>
                <span className="text-sm text-slate-500">{connections.length} total</span>
              </div>
              <div className="divide-y divide-slate-100">
                {connections.map((person) => (
                  <div key={person._id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3">
                    <Link to={`/profile/${person._id}`} className="shrink-0"><Avatar user={person} size="md" /></Link>
                    <div className="flex-1 min-w-0">
                      <Link to={`/profile/${person._id}`} className="font-semibold text-slate-900 hover:underline block truncate">{person.name}</Link>
                      <p className="text-sm text-slate-500 truncate">{person.headline}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link to={`/messaging?user=${person._id}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0a66c2] text-white text-sm font-semibold hover:bg-[#004182]"><MessageSquareText className="w-4 h-4" />Message</Link>
                      <button type="button" onClick={() => removeConnection(person._id)} className="px-4 py-2 rounded-full border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50">Remove</button>
                    </div>
                  </div>
                ))}
                {connections.length === 0 && <div className="p-8 text-center text-slate-500"><p className="font-medium text-slate-700">No connections yet</p><p className="text-sm mt-1">Start growing your network from the Grow tab.</p></div>}
              </div>
            </section>
          )}

          {tab === "grow" && (
            <section className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-slate-900">Recommended for you</h2>
                  <p className="text-sm text-slate-500 mt-0.5">Matched on your skills, industry, connections and interests.</p>
                </div>
                <button type="button" onClick={loadRecommendations} disabled={recLoading} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
                  <RefreshCw className={`w-3.5 h-3.5 ${recLoading ? "animate-spin" : ""}`} /> Refresh
                </button>
              </div>

              {recLoading && recommendations.length === 0 ? (
                <div className="h-48 flex items-center justify-center">
                  <span className="inline-block w-6 h-6 border-2 border-slate-200 border-t-[#0a66c2] rounded-full animate-spin" />
                </div>
              ) : recError ? (
                <div className="p-8 text-center text-slate-500">
                  <p className="text-sm text-rose-700">{recError}</p>
                  <button type="button" onClick={loadRecommendations} className="mt-3 px-4 py-2 rounded-full border border-[#0a66c2] text-[#0a66c2] text-sm font-semibold hover:bg-[#eef5fc]">Try again</button>
                </div>
              ) : (
                <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {suggestions.map((person) => {
                    const status = getConnectionStatus(person._id);
                    const isPending = status === "pending_sent";
                    const isIncoming = status === "pending_received";
                    return (
                      <div key={person._id} className="border border-slate-200 rounded-xl overflow-hidden flex flex-col bg-white">
                        <div className="h-16 bg-slate-200 bg-cover bg-center" style={{ backgroundImage: `url(${person.coverPhoto || ""})` }} />
                        <div className="px-4 -mt-8 flex flex-col items-center text-center flex-1">
                          <Link to={`/profile/${person._id}`}><Avatar user={person} size="lg" className="ring-4 ring-white" /></Link>
                          <Link to={`/profile/${person._id}`} className="mt-3 font-semibold text-slate-900 hover:underline line-clamp-1">{person.name}</Link>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2 min-h-[2rem]">{person.headline}</p>
                          {(person.reasons || []).length > 0 && (
                            <p className="flex items-start gap-1 text-[11px] text-[#0a66c2] mt-2 min-h-[2rem]">
                              <Sparkles className="w-3 h-3 shrink-0 mt-0.5" />
                              <span>{person.reasons.join(" · ")}</span>
                            </p>
                          )}
                          <p className="text-xs text-slate-400 mt-2">{person.connectionsCount || 0} connections · {person.followersCount || 0} followers</p>
                          <div className="mt-4 mb-4 w-full">
                            <button type="button" onClick={async () => { const now = await toggleFollow(person._id); setFollowOverrides((prev) => ({ ...prev, [person._id]: now })); }} className="w-full mb-2 inline-flex items-center justify-center px-4 py-1.5 rounded-full border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50">{isFollowing(person._id) ? "Following" : "Follow"}</button>
                            {isPending ? (
                              <button type="button" onClick={() => runAndReload(() => withdrawConnectionRequest(person._id))} className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full border border-slate-400 text-slate-700 text-sm font-semibold hover:bg-slate-100"><X className="w-4 h-4" />Pending</button>
                            ) : isIncoming ? (
                              <button type="button" onClick={() => setTab("invitations")} className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full border border-[#0a66c2] text-[#0a66c2] text-sm font-semibold hover:bg-[#eef5fc]"><Check className="w-4 h-4" />Respond</button>
                            ) : (
                              <button type="button" onClick={() => runAndReload(() => sendConnectionRequest(person._id))} className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full border border-[#0a66c2] text-[#0a66c2] text-sm font-semibold hover:bg-[#eef5fc]"><UserPlus className="w-4 h-4" />Connect</button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {suggestions.length === 0 && (
                    <div className="col-span-full p-8 text-center text-slate-500">
                      <p className="font-medium text-slate-700">{q ? "No matching recommendations" : "No strong matches yet"}</p>
                      <p className="text-sm mt-1">{q ? "Try a different search." : "Add more skills to your profile to get better matches."}</p>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
