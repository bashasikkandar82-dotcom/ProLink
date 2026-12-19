import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Search, ArrowLeft, Trash2, Circle } from "lucide-react";
import Avatar from "../components/Avatar";
import { useApp } from "../context/AppContext";
import { formatRelativeTime } from "../utils/formatters";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export default function Messaging() {
  const {
    users, currentUser, conversations, startConversation, sendMessage,
    markConversationRead, deleteConversation, isUserOnline,
  } = useApp();
  const query = useQuery();
  const requestedUserId = query.get("user");
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const actionsRef = useRef({ startConversation, markConversationRead });

  useEffect(() => {
    actionsRef.current = { startConversation, markConversationRead };
  }, [startConversation, markConversationRead]);

  useEffect(() => {
    let mounted = true;
    async function ensure() {
      if (requestedUserId && requestedUserId !== currentUser?._id) {
        try {
          const id = await actionsRef.current.startConversation(requestedUserId);
          if (mounted && id) setActiveId(id);
        } catch (err) {
          if (mounted) setError(err.message || "Could not open conversation.");
        }
      }
    }
    ensure();
    return () => { mounted = false; };
  }, [requestedUserId, currentUser?._id]);

  const myConversations = useMemo(() => conversations
    .filter((c) => c.participants.includes(currentUser?._id))
    .map((c) => {
      const otherId = c.participants.find((id) => id !== currentUser?._id) || c.otherUserId;
      const other = users.find((u) => u._id === otherId);
      const last = c.messages[c.messages.length - 1];
      return { ...c, other, otherId, last };
    })
    .sort((a, b) => new Date(b.last?.createdAt || b.updatedAt || 0) - new Date(a.last?.createdAt || a.updatedAt || 0)),
  [conversations, currentUser?._id, users]);

  const active = myConversations.find((c) => c._id === activeId) || myConversations[0] || null;

  useEffect(() => {
    if (active?._id) actionsRef.current.markConversationRead(active._id).catch(() => {});
  }, [active?._id, active?.messages?.length]);

  const filteredConversations = myConversations.filter((c) => {
    const q = filter.trim().toLowerCase();
    return !q || `${c.other?.name || ""} ${c.last?.text || ""}`.toLowerCase().includes(q);
  });

  const handleSend = async (e) => {
    e.preventDefault();
    if (!active || !draft.trim()) return;
    setSending(true);
    setError("");
    try {
      await sendMessage(active._id, draft);
      setDraft("");
    } catch (err) {
      setError(err.message || "Could not send message.");
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async () => {
    if (!active || !window.confirm(`Delete the conversation with ${active.other?.name || "this member"}?`)) return;
    const id = active._id;
    setActiveId(null);
    try {
      await deleteConversation(id);
    } catch (err) {
      setError(err.message || "Could not delete conversation.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-h-[70vh]">
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[70vh]">
          <div className={`md:col-span-4 border-r border-slate-200 ${active ? "hidden md:block" : "block"}`}>
            <div className="px-4 py-4 border-b border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h1 className="text-lg font-semibold text-slate-900">Messaging</h1>
                <span className="text-xs text-slate-500">{myConversations.length} conversations</span>
              </div>
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search messages" className="w-full rounded-md bg-[#eef3f8] pl-9 pr-3 py-2 text-sm outline-none border border-transparent focus:border-[#0a66c2] focus:bg-white" />
              </label>
            </div>

            <ul className="divide-y divide-slate-100 overflow-y-auto max-h-[calc(70vh-88px)]">
              {filteredConversations.map((c) => {
                const isActive = active?._id === c._id;
                const unread = c.unreadCount || 0;
                return (
                  <li key={c._id}>
                    <button type="button" onClick={() => setActiveId(c._id)} className={`w-full p-4 flex items-start gap-3 text-left hover:bg-slate-50 ${isActive ? "bg-[#eef5fc]" : ""}`}>
                      <div className="relative">
                        <Avatar user={c.other} size="md" />
                        {isUserOnline(c.otherId) && <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" title="Online" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className={`text-sm truncate ${unread ? "font-semibold text-slate-900" : "font-medium text-slate-800"}`}>{c.other?.name || "ProLink Member"}</p>
                          <span className="text-[11px] text-slate-400 whitespace-nowrap">{c.last ? formatRelativeTime(c.last.createdAt) : ""}</span>
                        </div>
                        <p className={`text-sm truncate mt-0.5 ${unread ? "text-slate-800 font-medium" : "text-slate-500"}`}>
                          {c.last?.senderId === currentUser?._id ? "You: " : ""}{c.last?.text || "No messages yet"}
                        </p>
                      </div>
                      {unread > 0 && <span className="mt-2 min-w-5 h-5 px-1.5 rounded-full bg-[#0a66c2] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">{unread}</span>}
                    </button>
                  </li>
                );
              })}
              {filteredConversations.length === 0 && <li className="p-8 text-center text-slate-500 text-sm">No conversations found. Connect with someone and message them from their profile.</li>}
            </ul>
          </div>

          <div className={`md:col-span-8 flex flex-col min-h-[70vh] ${active ? "flex" : "hidden md:flex"}`}>
            {active ? (
              <>
                <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3">
                  <button type="button" className="md:hidden text-sm font-medium text-[#0a66c2] mr-1" onClick={() => setActiveId(null)} aria-label="Back to conversations"><ArrowLeft className="w-4 h-4" /></button>
                  <div className="relative">
                    <Avatar user={active.other} size="sm" />
                    {isUserOnline(active.otherId) && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 truncate flex items-center gap-2">
                      {active.other?.name || "ProLink Member"}
                      {isUserOnline(active.otherId) && <span className="text-[11px] font-medium text-emerald-600 flex items-center gap-1"><Circle className="w-2 h-2 fill-current" />Online</span>}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{active.other?.headline}</p>
                  </div>
                  <button type="button" onClick={handleDelete} className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50" title="Delete conversation" aria-label="Delete conversation"><Trash2 className="w-4 h-4" /></button>
                </div>

                {error && <div className="mx-4 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}

                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                  <AnimatePresence initial={false}>
                    {active.messages.map((msg) => {
                      const mine = msg.senderId === currentUser?._id;
                      const sender = mine ? currentUser : active.other;
                      return (
                        <motion.div key={msg._id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
                          {!mine && <Avatar user={sender} size="xs" className="mb-1" />}
                          <div className={`max-w-[75%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
                            <div className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${mine ? "bg-[#0a66c2] text-white rounded-br-md" : "bg-white border border-slate-200 text-slate-800 rounded-bl-md"}`}>
                              {msg.text}
                            </div>
                            <span className="text-[11px] text-slate-400 mt-1 px-1">{formatRelativeTime(msg.createdAt)}{mine && msg.read ? ' · Read' : ''}</span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  {active.messages.length === 0 && (
                    <div className="h-full flex items-center justify-center text-center text-slate-500 text-sm py-10">
                      <div><p className="font-medium text-slate-700">No messages yet</p><p className="mt-1">Say hello to start the conversation.</p></div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white">
                  <div className="flex items-end gap-2">
                    <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message..." rows={1} className="flex-1 resize-none rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[#0a66c2] focus:ring-1 focus:ring-[#0a66c2] min-h-[44px] max-h-32" maxLength={4000}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(e); } }}
                    />
                    <button type="submit" disabled={!draft.trim() || sending} className="p-2.5 rounded-full bg-[#0a66c2] text-white hover:bg-[#004182] disabled:opacity-50 disabled:cursor-not-allowed transition-colors" aria-label="Send message">
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2 px-1">Press Enter to send, Shift+Enter for a new line</p>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-500 p-8 text-center">
                <div><p className="font-medium text-slate-700">Select a conversation</p><p className="text-sm mt-1">Choose a thread from the list to start messaging.</p></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
