import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import LeftSidebar from '../components/LeftSidebar'
import RightSidebar from '../components/RightSidebar'
import CreatePost from '../components/CreatePost'
import PostCard from '../components/PostCard'
import { useApp } from '../context/AppContext'

function useQuery() {
  const { search } = useLocation()
  return useMemo(() => new URLSearchParams(search), [search])
}

function PostSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-slate-200" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 bg-slate-200 rounded w-1/3" />
          <div className="h-3 bg-slate-100 rounded w-1/2" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-3 bg-slate-100 rounded" />
        <div className="h-3 bg-slate-100 rounded w-5/6" />
        <div className="h-3 bg-slate-100 rounded w-2/3" />
      </div>
      <div className="mt-4 h-48 bg-slate-100 rounded-lg" />
    </div>
  )
}

export default function Home() {
  const { posts, users, authReady, retryPosts, loadMorePosts, postsHasMore, postsLoadingMore, postsLoading, postsError } = useApp()
  const query = useQuery().get('q')?.trim().toLowerCase() || ''
  const [sort, setSort] = useState('latest')
  const loadMoreRef = useRef(null)

  useEffect(() => {
    const el = loadMoreRef.current
    if (!el || !postsHasMore || query || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) loadMorePosts()
    }, { rootMargin: '250px' })
    observer.observe(el)
    return () => observer.disconnect()
  }, [loadMorePosts, postsHasMore, query])

  const filteredPosts = useMemo(() => {
    let list = [...posts]
    if (query) {
      list = list.filter((post) => {
        const author = users.find((u) => u._id === post.authorId)
        const haystack = `${post.content} ${author?.name || ''} ${author?.headline || ''}`.toLowerCase()
        return haystack.includes(query)
      })
    }
    if (sort === 'relevant') {
      list.sort((a, b) => {
        const score = (p) => (p.likes?.length||0) + (p.comments?.length||0)*2 + (p.myReaction ? 1 : 0)
        return score(b) - score(a) || new Date(b.createdAt) - new Date(a.createdAt)
      })
    } else {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }
    return list
  }, [posts, users, query, sort])

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <aside className="hidden md:block md:col-span-4 lg:col-span-3">
          <LeftSidebar />
        </aside>

        <main className="md:col-span-8 lg:col-span-6 space-y-4">
          <div className="md:hidden"><LeftSidebar /></div>
          <CreatePost />

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <div className="h-px bg-slate-300 flex-1" />
            <span>Sort by:</span>
            <button type="button" onClick={() => setSort('latest')} className={`font-semibold ${sort==='latest' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'}`}>Latest</button>
            <span className="text-slate-300">|</span>
            <button type="button" onClick={() => setSort('relevant')} className={`font-semibold ${sort==='relevant' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'}`}>Relevant</button>
            <button type="button" onClick={retryPosts} className="ml-2 text-[#0a66c2] font-semibold hover:underline">Refresh</button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 flex flex-wrap gap-2">
            {['#hiring','#webdev','#designsystems','#ai','#productmanagement','#cloud','#careers'].map(tag => (
              <Link key={tag} to={`/search?q=${encodeURIComponent(tag.slice(1))}`} className="px-3 py-1.5 rounded-full bg-[#eef5fc] text-[#0a66c2] text-xs font-semibold hover:bg-[#dceaf7]">{tag}</Link>
            ))}
          </div>

          {postsLoading && posts.length === 0 && (
            <><PostSkeleton /><PostSkeleton /></>
          )}

          {postsError && !postsLoading && posts.length === 0 && (
            <div className="bg-white rounded-xl border border-red-200 shadow-sm p-8 text-center" role="alert">
              <p className="text-slate-800 font-semibold">The feed could not be loaded</p>
              <p className="text-sm text-slate-600 mt-1 break-words">{postsError}</p>
              <p className="text-xs text-slate-500 mt-2">Check that the API server is running, then try again.</p>
              <button type="button" onClick={retryPosts} className="mt-4 px-5 py-2 rounded-full bg-[#0a66c2] text-white text-sm font-semibold hover:bg-[#004182]">Retry feed</button>
            </div>
          )}

          {filteredPosts.map((post) => <PostCard key={post._id} post={post} />)}
          {postsHasMore && !query && (
            <div ref={loadMoreRef} className="flex justify-center">
              <button type="button" onClick={loadMorePosts} disabled={postsLoadingMore} className="px-5 py-2.5 rounded-full border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                {postsLoadingMore ? 'Loading...' : 'Show more posts'}
              </button>
            </div>
          )}
          {!postsLoading && !postsError && filteredPosts.length === 0 && authReady && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
              <p className="text-slate-700 font-medium">No posts found</p>
              <p className="text-sm text-slate-500 mt-1">{query ? "Try a different search term." : "Be the first to share something with your network."}</p>
            </div>
          )}
        </main>

        <aside className="hidden lg:block lg:col-span-3">
          <RightSidebar />
        </aside>
      </div>
      <div className="lg:hidden mt-6"><RightSidebar /></div>
    </div>
  )
}
