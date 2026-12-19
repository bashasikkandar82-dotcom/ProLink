import { useRef, useState } from "react";
import { CalendarDays, Image as ImageIcon, Newspaper, Smile, X } from "lucide-react";
import Avatar from "./Avatar";
import Modal from "./Modal";
import { useApp } from "../context/AppContext";

export default function CreatePost({ onPostCreated }) {
  const { currentUser, createPost } = useApp();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('post');
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  const reset = () => {
    setContent("");
    setImageFile(null);
    setImagePreview("");
    setSubmitting(false);
    setError("");
    setMode('post');
  };

  const handleClose = () => {
    if (submitting) return;
    setOpen(false);
    reset();
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5MB or smaller.");
      return;
    }
    setError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !imageFile) {
      setError("Add some text or an image to post.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await createPost({ content, imageFile });
      setOpen(false);
      reset();
      if (onPostCreated) onPostCreated();
    } catch (err) {
      setError(err.message || "Could not publish post.");
    } finally {
      setSubmitting(false);
    }
  };

  const canPost = content.trim().length > 0 || !!imageFile;

  return (
    <>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center gap-3">
          <Avatar user={currentUser} size="md" />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex-1 text-left px-4 py-3 rounded-full border border-slate-300 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:border-slate-400 transition-colors"
          >
            Start a post
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-1 px-1 sm:px-2">
          <button type="button" onClick={() => { setOpen(true); setTimeout(() => fileRef.current?.click(), 50); }} className="flex items-center gap-2 px-2 sm:px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors">
            <ImageIcon className="w-5 h-5 text-sky-500" />
            <span className="hidden sm:inline">Media</span>
          </button>
          <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 px-2 sm:px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors">
            <CalendarDays className="w-5 h-5 text-amber-600" />
            <span className="hidden sm:inline">Event</span>
          </button>
          <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 px-2 sm:px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors">
            <Newspaper className="w-5 h-5 text-rose-500" />
            <span className="hidden sm:inline">Write article</span>
          </button>
        </div>
      </div>

      <Modal isOpen={open} onClose={handleClose} title={mode === 'article' ? 'Write an article' : 'Create a post'} maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit}>
          <div className="px-5 pt-4 pb-2">
            <div className="flex items-center gap-3">
              <Avatar user={currentUser} size="md" />
              <div>
                <p className="font-semibold text-slate-900">{currentUser?.name}</p>
                <p className="text-xs text-slate-500">Post to anyone</p>
              </div>
            </div>
          </div>

          <div className="px-5 py-3">
            {error && <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={mode === 'article' ? 'Write your article... Share insights, lessons, or a professional update.' : 'What do you want to talk about?'}
              className="w-full min-h-[180px] resize-y text-base text-slate-900 placeholder:text-slate-400 outline-none"
              autoFocus
              maxLength={3000}
            />
            <div className="text-right text-xs text-slate-400 mt-1">{content.length}/3000</div>

            {imagePreview && (
              <div className="relative mt-3 rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                <img src={imagePreview} alt="Post upload preview" className="w-full max-h-[360px] object-contain bg-slate-100" />
                <button
                  type="button"
                  onClick={() => { setImageFile(null); setImagePreview(""); }}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-slate-700 shadow hover:bg-white"
                  aria-label="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="px-5 py-2 flex items-center gap-2 text-slate-500">
            <button type="button" onClick={() => fileRef.current?.click()} className="p-2 rounded-full hover:bg-slate-100 text-slate-600" aria-label="Add photo" title="Add a photo">
              <ImageIcon className="w-5 h-5" />
            </button>
            <button type="button" className="p-2 rounded-full hover:bg-slate-100 text-slate-600" aria-label="Add emoji" title="Add emoji" onClick={() => setContent((c) => c + "😊")}>
              <Smile className="w-5 h-5" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </div>

          <div className="px-5 py-4 border-t border-slate-200 flex items-center justify-between">
            <p className="text-xs text-slate-400">Anyone can see this post</p>
            <button type="submit" disabled={!canPost || submitting} className="px-5 py-2 rounded-full bg-[#0a66c2] text-white text-sm font-semibold hover:bg-[#004182] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              {submitting ? "Posting..." : "Post"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
