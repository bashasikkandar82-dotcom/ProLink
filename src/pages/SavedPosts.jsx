import { AnimatePresence, motion } from 'framer-motion'
import { Bookmark } from 'lucide-react'
import PostCard from '../components/PostCard'
import { useApp } from '../context/AppContext'

export default function SavedPosts() {
  const { savedPosts, retryBootstrap } = useApp()

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#eef5fc] text-[#0a66c2] flex items-center justify-center">
            <Bookmark className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Saved posts</h1>
            <p className="text-sm text-slate-500">{savedPosts.length} post{savedPosts.length === 1 ? '' : 's'} saved for later.</p>
          </div>
        </div>
        <button type="button" onClick={() => retryBootstrap()} className="text-sm font-semibold text-[#0a66c2] hover:underline">Refresh</button>
      </div>
      <div className="space-y-4">
        <AnimatePresence initial={false}>
          {savedPosts.map((post) => (
            <motion.div key={post._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              <PostCard post={post} />
            </motion.div>
          ))}
        </AnimatePresence>
        {savedPosts.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center text-slate-500">
            <p className="font-medium text-slate-700">No saved posts yet</p>
            <p className="text-sm mt-1">Save posts from your feed to find them here.</p>
          </div>
        )}
      </div>
    </div>
  )
}
