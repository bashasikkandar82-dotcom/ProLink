import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell, Briefcase, MessageSquareText, ThumbsUp, UserPlus, CheckCheck, Trash2,
  Share2, Repeat2, Award, UserCheck,
} from "lucide-react";
import Avatar from "../components/Avatar";
import { useApp } from "../context/AppContext";
import { formatRelativeTime } from "../utils/formatters";
import { readPreference, writePreference } from "../utils/preferences";

const typeMeta = {
  like: { icon: ThumbsUp, color: "bg-blue-100 text-[#0a66c2]" },
  comment: { icon: MessageSquareText, color: "bg-emerald-100 text-emerald-700" },
  connection_request: { icon: UserPlus, color: "bg-amber-100 text-amber-700" },
  connection_accepted: { icon: UserCheck, color: "bg-emerald-100 text-emerald-700" },
  job: { icon: Briefcase, color: "bg-slate-100 text-slate-700" },
  message: { icon: MessageSquareText, color: "bg-blue-100 text-[#0a66c2]" },
  share: { icon: Share2, color: "bg-sky-100 text-sky-700" },
  follow: { icon: UserPlus, color: "bg-violet-100 text-violet-700" },
  endorsement: { icon: Award, color: "bg-amber-100 text-amber-700" },
  repost: { icon: Repeat2, color: "bg-teal-100 text-teal-700" },
};

const filterOptions = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "like", label: "Reactions" },
  { id: "comment", label: "Comments" },
  { id: "connection", label: "Network" },
  { id: "message", label: "Messages" },
  { id: "other", label: "Other" },
];

function matchesFilter(note, filter) {
  if (filter === "all") return true;
  if (filter === "unread") return !note.read;
  if (filter === "like") return note.type === "like";
  if (filter === "comment") return note.type === "comment";
  if (filter === "connection") return ["connection_request", "connection_accepted", "follow"].includes(note.type);
  if (filter === "message") return note.type === "message";
  return !["like", "comment", "connection_request", "connection_accepted", "follow", "message"].includes(note.type);
}

export default function Notifications() {
  const { notifications, users, markNotificationRead, markAllNotificationsRead, deleteNotification } = useApp();
  const [filter, setFilter] = useState(() => readPreference("prolink.notificationFilter", "all"));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const chooseFilter = (id) => {
    setFilter(id);
    writePreference("prolink.notificationFilter", id);
  };

  const visible = useMemo(() => notifications.filter((n) => matchesFilter(n, filter)), [notifications, filter]);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#0a66c2]" />
            <h1 className="text-lg font-semibold text-slate-900">Notifications</h1>
            {unreadCount > 0 && <span className="px-2 py-0.5 rounded-full bg-[#eef5fc] text-[#0a66c2] text-xs font-semibold">{unreadCount} new</span>}
          </div>
          {unreadCount > 0 && (
            <button type="button" onClick={markAllNotificationsRead} className="inline-flex items-center gap-2 text-sm font-semibold text-[#0a66c2] hover:underline">
              <CheckCheck className="w-4 h-4" /> Mark all as read
            </button>
          )}
        </div>

        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap gap-2">
          {filterOptions.map((option) => (
            <button key={option.id} type="button" onClick={() => chooseFilter(option.id)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${filter === option.id ? "bg-[#0a66c2] text-white border-[#0a66c2]" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}`}>
              {option.label}{option.id === "unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}
            </button>
          ))}
        </div>

        <ul className="divide-y divide-slate-100">
          <AnimatePresence initial={false}>
            {visible.map((n) => {
              const actor = n.actor || users.find((u) => u._id === n.actorId);
              const meta = typeMeta[n.type] || { icon: Bell, color: "bg-slate-100 text-slate-700" };
              const Icon = meta.icon;
              return (
                <motion.li key={n._id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className={`${n.read ? "bg-white" : "bg-[#f5f9ff]"} hover:bg-slate-50 transition-colors`}>
                  <div className="p-4 sm:p-5 flex items-start gap-3">
                    <div className="relative shrink-0">
                      <Avatar user={actor} size="md" />
                      <span className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center ring-2 ring-white ${meta.color}`} title={n.type}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link to={n.link || "/"} onClick={() => markNotificationRead(n._id)} className="block text-sm text-slate-800 leading-relaxed hover:text-slate-900">
                        {n.message}
                      </Link>
                      <p className="text-xs text-slate-500 mt-1">{formatRelativeTime(n.createdAt)} · {n.type.replaceAll("_", " ")}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!n.read && <button type="button" onClick={() => markNotificationRead(n._id)} className="px-2.5 py-1 rounded-full text-xs font-semibold text-[#0a66c2] hover:bg-[#eef5fc]">Mark read</button>}
                      <button type="button" onClick={() => deleteNotification(n._id)} className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100" aria-label="Delete notification">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
          {visible.length === 0 && (
            <li className="p-10 text-center text-slate-500">
              <Bell className="w-10 h-10 mx-auto text-slate-300 mb-3" />
              <p className="font-medium text-slate-700">Nothing here right now</p>
              <p className="text-sm mt-1">Try another filter or check back after interacting with the demo.</p>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
