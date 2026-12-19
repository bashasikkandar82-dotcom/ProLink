import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Globe2, MessageCircle, MoreHorizontal, Send, ThumbsUp, Repeat2, Trash2, Pencil, Bookmark, PartyPopper, HeartHandshake, Lightbulb, Laugh } from "lucide-react";
import Avatar from "./Avatar";
import { useApp } from "../context/AppContext";
import { formatRelativeTime } from "../utils/formatters";

const REACTIONS = [
  { type: "like", label: "Like", icon: ThumbsUp, color: "text-[#0a66c2]", bg: "bg-[#0a66c2]" },
  { type: "celebrate", label: "Celebrate", icon: PartyPopper, color: "text-emerald-600", bg: "bg-emerald-600" },
  { type: "support", label: "Support", icon: HeartHandshake, color: "text-purple-600", bg: "bg-purple-600" },
  { type: "insightful", label: "Insightful", icon: Lightbulb, color: "text-amber-600", bg: "bg-amber-500" },
  { type: "funny", label: "Funny", icon: Laugh, color: "text-sky-600", bg: "bg-sky-500" },
];

export default function PostCard({ post }) {
  const { users, currentUser, reactToPost, addComment, deleteComment, deletePost, editPost, toggleSavePost, savedPostIds, sharePost, repostPost } = useApp();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.content);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showReactions, setShowReactions] = useState(false);
  const [reposting, setReposting] = useState(false);

  const author = users.find((u) => u._id === post.authorId) || { name: "ProLink Member", headline: "Professional" };
  const isOwner = currentUser?._id === post.authorId;
  const myReaction = post.myReaction || (currentUser && post.likes?.includes(currentUser._id) ? "like" : null);
  const saved = savedPostIds?.includes(post._id);
  const reactionCounts = post.reactionCounts || { like: post.likes?.length || 0, celebrate:0,support:0,insightful:0,funny:0 };
  const likeCount = Object.values(reactionCounts).reduce((a,b)=>a+b,0) || post.likes?.length || 0;
  const commentCount = post.comments?.length || 0;
  const activeReaction = REACTIONS.find(r => r.type === myReaction) || null;
  const topReactions = REACTIONS.filter(r => (reactionCounts[r.type]||0) > 0).slice(0,3);

  const run = async (fn) => {
    setError("");
    setBusy(true);
    try { await fn(); } catch (err) { setError(err.message || "Something went wrong."); } finally { setBusy(false); }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    await run(async () => {
      await addComment(post._id, commentText);
      setCommentText("");
      setShowComments(true);
    });
  };

  const handleShare = () => run(() => sharePost(post));
  const handleRepost = () => {
    const note = window.prompt('Add a comment to your repost (optional):', '');
    if (note === null) return;
    setReposting(true);
    repostPost(post._id, note).catch((err) => setError(err.message || 'Could not repost.'));
    window.setTimeout(() => setReposting(false), 400);
  };

  const handleSaveEdit = () => run(async () => {
    if (!editText.trim() && !post.image) throw new Error("Post content cannot be empty.");
    await editPost(post._id, editText);
    setEditing(false);
    setMenuOpen(false);
  });

  const handleDelete = () => {
    if (window.confirm("Delete this post? This cannot be undone.")) {
      run(() => deletePost(post._id));
    }
  };

  return (
    <motion.article id={`post-${post._id}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-4 pb-2">
        <div className="flex items-start gap-3">
          <Link to={author?._id === currentUser?._id ? "/profile/me" : `/profile/${author?._id || post.authorId}`}>
            <Avatar user={author} size="md" />
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link to={author?._id === currentUser?._id ? "/profile/me" : `/profile/${author?._id || post.authorId}`} className="font-semibold text-slate-900 hover:text-[#0a66c2] hover:underline decoration-[#0a66c2] underline-offset-2 block truncate">
                  {author?.name || "ProLink Member"}
                </Link>
                <p className="text-xs text-slate-500 truncate">{author?.headline || "Professional"}</p>
                <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                  <span>{formatRelativeTime(post.createdAt)}</span>
                  <span>·</span>
                  <Globe2 className="w-3 h-3" aria-label="Public" />
                  {post.updatedAt && post.updatedAt !== post.createdAt && <span className="ml-1">(edited)</span>}
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button type="button" onClick={() => run(() => toggleSavePost(post._id))} className={`p-1.5 rounded-full hover:bg-slate-100 ${saved ? "text-[#0a66c2]" : "text-slate-500"}`} aria-label={saved ? "Unsave post" : "Save post"} title={saved ? "Saved" : "Save"}>
                  <Bookmark className={`w-5 h-5 ${saved ? "fill-current" : ""}`} />
                </button>
                {isOwner && (
                  <div className="relative">
                    <button type="button" onClick={() => setMenuOpen((v) => !v)} className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label="Post options">
                      <MoreHorizontal className="w-5 h-5" />
                    </button>
                    {menuOpen && (
                      <>
                        <button type="button" className="fixed inset-0 z-10" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
                        <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg border border-slate-200 shadow-lg z-20 py-1 overflow-hidden">
                          <button type="button" onClick={() => { setEditing(true); setEditText(post.content); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                            <Pencil className="w-4 h-4" /> Edit post
                          </button>
                          <button type="button" onClick={handleDelete} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50">
                            <Trash2 className="w-4 h-4" /> Delete post
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3">
          {editing ? (
            <div className="space-y-3">
              <textarea value={editText} onChange={(e) => setEditText(e.target.value)} className="w-full min-h-[120px] rounded-lg border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-[#0a66c2] focus:ring-1 focus:ring-[#0a66c2]" maxLength={3000} />
              <div className="flex items-center gap-2 justify-end">
                <button type="button" onClick={() => { setEditing(false); setEditText(post.content); }} className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-full">Cancel</button>
                <button type="button" onClick={handleSaveEdit} disabled={busy} className="px-4 py-1.5 text-sm font-semibold text-white bg-[#0a66c2] hover:bg-[#004182] rounded-full disabled:opacity-60">{busy ? "Saving..." : "Save"}</button>
              </div>
            </div>
          ) : (
            post.content && <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">{post.content}</p>
          )}
        </div>
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
      </div>

      {post.image && !editing && (
        <div className="mt-2 border-y border-slate-100 bg-slate-50">
          {/\.(mp4|webm|ogg)(\?|$)/i.test(post.image) ? (
            <video src={post.image} controls playsInline className="w-full max-h-[520px] bg-black" />
          ) : (
            <img src={post.image} alt="Post attachment" className="w-full max-h-[520px] object-cover" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          )}
        </div>
      )}

      <div className="px-4 py-2 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-1.5 min-h-[20px]">
          {likeCount > 0 && (
            <>
              <span className="flex items-center -space-x-1">
                {topReactions.map(r => { const Icon=r.icon; return <span key={r.type} className={`inline-flex items-center justify-center w-4 h-4 rounded-full ${r.bg} ring-1 ring-white`}><Icon className="w-2.5 h-2.5 text-white" /></span>; })}
              </span>
              <span className="ml-1">{likeCount}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-3">
          {commentCount > 0 && (
            <button type="button" onClick={() => setShowComments((v) => !v)} className="hover:text-[#0a66c2] hover:underline">
              {commentCount} comment{commentCount !== 1 ? "s" : ""}
            </button>
          )}
          {likeCount > 0 && <span>{likeCount} reaction{likeCount!==1?'s':''}</span>}
        </div>
      </div>

      {!showComments && commentCount > 0 && post.comments?.[commentCount-1] && (
        <div className="px-4 pb-1">
          <div className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
            <span className="font-semibold text-slate-800">{post.comments[commentCount-1].author?.name || 'Member'}: </span>
            <span className="line-clamp-1">{post.comments[commentCount-1].text}</span>
          </div>
        </div>
      )}
      <div className="px-2 pb-2">
        <div className="border-t border-slate-200 mx-2" />
        <div className="mt-1 grid grid-cols-4 gap-1 px-1 relative">
          <div className="relative" onMouseEnter={() => setShowReactions(true)} onMouseLeave={() => setShowReactions(false)}>
            {showReactions && (
              <div className="absolute bottom-full left-0 mb-2 bg-white border border-slate-200 rounded-full shadow-lg px-2 py-1.5 flex items-center gap-1 z-20">
                {REACTIONS.map((r) => { const Icon = r.icon; return (
                  <button key={r.type} type="button" title={r.label} onClick={() => { setShowReactions(false); run(() => reactToPost(post._id, r.type)); }} className={`p-2 rounded-full hover:bg-slate-100 transition-transform hover:scale-110 ${myReaction===r.type ? 'bg-slate-100' : ''}`}>
                    <Icon className={`w-5 h-5 ${r.color}`} />
                  </button>
                );})}
              </div>
            )}
            <ActionButton active={!!myReaction} onClick={() => run(() => reactToPost(post._id, myReaction || 'like'))} icon={activeReaction?.icon || ThumbsUp} label={activeReaction?.label || 'Like'} activeClass={(activeReaction?.color || 'text-[#0a66c2]') + ' font-semibold'} />
          </div>
          <ActionButton onClick={() => setShowComments((v) => !v)} icon={MessageCircle} label="Comment" />
          <ActionButton onClick={handleRepost} icon={Repeat2} label={reposting ? 'Reposting...' : 'Repost'} />
          <ActionButton onClick={handleShare} icon={Send} label="Send" />
        </div>
      </div>

      {showComments && (
        <div className="px-4 pb-4 pt-1 border-t border-slate-100">
          <form onSubmit={handleCommentSubmit} className="flex items-start gap-2 mt-3">
            <Avatar user={currentUser} size="sm" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <input type="text" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Add a comment..." className="flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-300" maxLength={1000} />
                {commentText.trim() && (
                  <button type="submit" disabled={busy} className="px-3 py-1.5 rounded-full bg-[#0a66c2] text-white text-xs font-semibold hover:bg-[#004182] disabled:opacity-60">Post</button>
                )}
              </div>
            </div>
          </form>

          <div className="mt-4 space-y-4">
            {post.comments.map((comment) => {
              const commenter = comment.author || users.find((u) => u._id === (comment.authorId || comment.userId));
              const canDelete = currentUser?._id === (comment.authorId || comment.userId) || isOwner;
              return (
                <div key={comment._id} className="flex items-start gap-2">
                  <Avatar user={commenter} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="bg-slate-100 rounded-2xl rounded-tl-sm px-3 py-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{commenter?.name || "ProLink Member"}</p>
                          <p className="text-[11px] text-slate-500 truncate">{commenter?.headline}</p>
                        </div>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap ml-2">{formatRelativeTime(comment.createdAt)}</span>
                      </div>
                      <p className="text-sm text-slate-800 mt-1 whitespace-pre-line">{comment.text}</p>
                    </div>
                    {canDelete && (
                      <button type="button" onClick={() => run(() => deleteComment(post._id, comment._id))} className="mt-1 ml-2 text-[11px] font-medium text-slate-500 hover:text-slate-800">Delete</button>
                    )}
                  </div>
                </div>
              );
            })}
            {post.comments.length === 0 && <p className="text-sm text-slate-500 text-center py-2">No comments yet. Start the conversation.</p>}
          </div>
        </div>
      )}
    </motion.article>
  );
}

function ActionButton({ icon: Icon, label, onClick, active = false, activeClass = "" }) {
  return (
    <button type="button" onClick={onClick} className={`flex items-center justify-center gap-2 px-2 py-2.5 rounded-lg text-sm font-medium transition-colors hover:bg-slate-100 ${active ? activeClass : "text-slate-600"}`}>
      <Icon className={`w-5 h-5 ${active ? "fill-current" : ""}`} strokeWidth={1.8} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
