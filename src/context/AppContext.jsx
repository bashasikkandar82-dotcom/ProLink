import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../lib/api'
import { connectSocket, disconnectSocket } from '../lib/socket'

const AppContext = createContext(null)

function shapeUser(row) {
  if (!row) return null
  return {
    ...row,
    _id: String(row.id),
    avatar: row.avatar || '',
    coverPhoto: row.coverPhoto || '',
    connections: (row.connections || []).map((x) => String(x)),
    following: (row.following || []).map((x) => String(x)),
    skills: (row.skills || []).map((s) => ({ ...s, _id: String(s.id) })),
    experience: (row.experience || []).map((e) => ({ ...e, _id: String(e.id) })),
    education: (row.education || []).map((e) => ({ ...e, _id: String(e.id) })),
    projects: (row.projects || []).map((p) => ({ ...p, _id: String(p.id) })),
    certifications: (row.certifications || []).map((c) => ({ ...c, _id: String(c.id) })),
  }
}
function shapePost(row) {
  return {
    ...row,
    _id: String(row.id),
    authorId: String(row.authorId),
    likes: (row.likes || []).map((x) => String(x)),
    comments: (row.comments || []).map((c) => ({
      ...c,
      _id: String(c.id),
      authorId: String(c.authorId),
      author: c.author ? { ...c.author, _id: String(c.author.id) } : c.author,
    })),
  }
}
function shapeConversation(row) {
  return {
    ...row,
    _id: String(row.id),
    participants: (row.participants || []).map((x) => String(x)),
    otherUserId: row.otherUserId ? String(row.otherUserId) : null,
    messages: (row.messages || []).map((m) => ({ ...m, _id: String(m.id), senderId: String(m.senderId) })),
  }
}
function shapeJob(row) {
  return { ...row, _id: String(row.id), postedBy: String(row.postedBy) }
}
function shapeApplication(row) {
  if (!row) return null
  return {
    ...row,
    _id: String(row.id),
    jobId: String(row.jobId),
    job: row.job ? { ...row.job, _id: String(row.job.id) } : null,
  }
}
function shapeCompany(row) {
  return {
    ...row,
    _id: String(row.id),
    jobs: (row.jobs || []).map(shapeJob),
    posts: (row.posts || []).map(shapePost),
  }
}
function shapeNotification(row) {
  return {
    ...row,
    _id: String(row.id),
    actorId: row.actorId ? String(row.actorId) : null,
    actor: row.actor ? { ...row.actor, _id: String(row.actor.id) } : row.actor,
  }
}
function shapeRequest(row) {
  return {
    ...row,
    _id: String(row.id),
    fromUserId: String(row.fromUserId),
    toUserId: String(row.toUserId),
    fromUser: row.fromUser ? { ...row.fromUser, _id: String(row.fromUser.id) } : row.fromUser,
  }
}

function toForm(entries) {
  const form = new FormData()
  for (const [key, value] of Object.entries(entries)) {
    if (value === undefined || value === null) continue
    if (Array.isArray(value)) value.forEach((item) => form.append(key, String(item)))
    else form.append(key, value)
  }
  return form
}

export function AppProvider({ children }) {
  const [authReady, setAuthReady] = useState(false)
  const [user, setUser] = useState(null)
  const [users, setUsers] = useState([])
  const [posts, setPosts] = useState([])
  const [postsLoading, setPostsLoading] = useState(true)
  const [postsError, setPostsError] = useState('')
  const [postsHasMore, setPostsHasMore] = useState(false)
  const [postsLoadingMore, setPostsLoadingMore] = useState(false)
  const [jobs, setJobs] = useState([])
  const [companies, setCompanies] = useState([])
  const [applications, setApplications] = useState([])
  const [savedPostIds, setSavedPostIds] = useState([])
  const [savedPosts, setSavedPosts] = useState([])
  const [conversations, setConversations] = useState([])
  const [notifications, setNotifications] = useState([])
  const [requests, setRequests] = useState([])
  const [onlineUserIds, setOnlineUserIds] = useState([])
  const [toast, setToast] = useState(null)
  const [bootstrapError, setBootstrapError] = useState('')
  const pollRef = useRef(null)
  const toastTimerRef = useRef(null)

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600)
  }

  const refreshUsers = async () => {
    const data = await api.get('/users')
    setUsers((data.users || []).map(shapeUser))
    return data.users || []
  }
  const refreshPosts = async (opts = {}) => {
    const limit = opts.limit || 20
    const offset = opts.offset || 0
    const append = opts.append || false
    if (!append && !opts.silent) setPostsLoading(true)
    try {
      const data = await api.get(`/posts?limit=${limit}&offset=${offset}`)
      const shaped = (data.posts || []).map(shapePost)
      setPosts((prev) => append ? [...prev.filter((p) => !shaped.find((n) => n._id === p._id)), ...shaped] : shaped)
      setPostsHasMore(!!data.hasMore)
      setSavedPostIds((prev) => [...new Set([...prev, ...shaped.filter((p) => p.saved).map((p) => p._id)])])
      if (!opts.silent) setPostsError('')
      return shaped
    } catch (e) {
      if (!opts.silent) setPostsError(e?.message || 'Could not load posts. Please try again.')
      throw e
    } finally {
      if (!append && !opts.silent) setPostsLoading(false)
    }
  }
  const loadMorePosts = async () => {
    if (postsLoadingMore || !postsHasMore) return
    setPostsLoadingMore(true)
    try { await refreshPosts({ offset: posts.length, append: true }) }
    finally { setPostsLoadingMore(false) }
  }
  const refreshJobs = async () => {
    const data = await api.get('/jobs')
    setJobs((data.jobs || []).map(shapeJob))
  }
  const refreshCompanies = async () => {
    const data = await api.get('/companies')
    setCompanies((data.companies || []).map(shapeCompany))
  }
  const refreshSavedPosts = async () => {
    const data = await api.get('/posts/saved')
    const shaped = (data.posts || []).map(shapePost)
    setSavedPosts(shaped)
    setSavedPostIds(shaped.map((p) => p._id))
  }
  const refreshApplications = async () => {
    const data = await api.get('/applications')
    setApplications((data.applications || []).map(shapeApplication))
  }
  const refreshConversations = async () => {
    const data = await api.get('/conversations')
    setConversations((data.conversations || []).map(shapeConversation))
  }
  const refreshNotifications = async () => {
    const data = await api.get('/notifications')
    setNotifications((data.notifications || []).map(shapeNotification))
  }
  const refreshRequests = async () => {
    const data = await api.get('/connections/requests')
    setRequests((data.requests || []).map(shapeRequest))
  }

  // Independent requests: a failed notifications call must not prevent the feed
  // from loading, and one failed feed call must not be displayed as an empty feed.
  const loadAll = async () => {
    const failures = []
    try {
      const health = await api.get('/health')
      if (!health.ok) failures.push(`Database health: ${health.error || health.db || 'unavailable'}`)
    } catch (e) {
      failures.push(`API health check failed: ${e?.message || 'unknown error'}`)
    }

    try {
      const me = await api.get('/auth/me')
      if (me.user) setUser(shapeUser(me.user))
    } catch (e) {
      failures.push(`Could not load the demo profile: ${e?.message || 'unknown error'}`)
    }

    const names = ['people', 'feed', 'saved posts', 'jobs', 'companies', 'applications', 'messages', 'notifications', 'invitations']
    const results = await Promise.allSettled([
      refreshUsers(), refreshPosts(), refreshSavedPosts(), refreshJobs(), refreshCompanies(),
      refreshApplications(), refreshConversations(), refreshNotifications(), refreshRequests(),
    ])
    results.forEach((result, i) => {
      if (result.status === 'rejected') {
        failures.push(`Could not load ${names[i]}: ${result.reason?.message || 'unknown error'}`)
      }
    })
    setBootstrapError(failures.join(' '))
    return failures.length === 0
  }

  useEffect(() => {
    let mounted = true
    ;(async () => {
      await loadAll()
      if (mounted) setAuthReady(true)
    })()
    return () => { mounted = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.clearInterval(pollRef.current)
    pollRef.current = window.setInterval(() => {
      refreshPosts({ silent: true }).catch(() => {})
      refreshSavedPosts().catch(() => {})
      refreshJobs().catch(() => {})
      refreshUsers().catch(() => {})
      refreshApplications().catch(() => {})
      refreshConversations().catch(() => {})
      refreshNotifications().catch(() => {})
      refreshRequests().catch(() => {})
    }, 8000)
    return () => window.clearInterval(pollRef.current)
  }, [user?._id])

  useEffect(() => {
    if (!user?._id) return undefined
    connectSocket(user._id, {
      notification: (note) => {
        refreshNotifications().catch(() => {})
        refreshRequests().catch(() => {})
        if (note?.message) showToast(note.message, 'info')
      },
      message: (payload) => {
        refreshConversations().catch(() => {})
        if (payload?.message?.text) showToast('New message received', 'info')
      },
      presence: (data) => setOnlineUserIds((data?.onlineUserIds || []).map(String)),
      conversationDeleted: (payload) => {
        setConversations((prev) => prev.filter((c) => c._id !== String(payload?.conversationId)))
      },
    })
    api.get('/presence')
      .then((data) => setOnlineUserIds((data.onlineUserIds || []).map(String)))
      .catch(() => {})
    return () => disconnectSocket()
  }, [user?._id])

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), [])

  const currentUser = useMemo(() => {
    const id = String(user?.id ?? user?._id ?? '')
    if (!id) return user
    const listed = users.find((u) => u._id === id)
    if (!listed) return user
    // The users list is intentionally lightweight; merge its fresh counts with
    // the full profile from /auth/me so profile sections and strength agree.
    return {
      ...user,
      ...listed,
      skills: user?.skills ?? listed.skills,
      experience: user?.experience ?? listed.experience,
      education: user?.education ?? listed.education,
      projects: user?.projects ?? listed.projects,
      certifications: user?.certifications ?? listed.certifications,
      connections: listed.connections ?? user?.connections,
      following: listed.following ?? user?.following,
    }
  }, [users, user])
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length
  const unreadMessagesCount = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0)
  const incomingRequestsCount = requests.filter((r) => r.toUserId === currentUser?._id && r.status === 'pending').length
  const isUserOnline = (id) => onlineUserIds.includes(String(id))

  const syncMe = async () => {
    const me = await api.get('/auth/me')
    if (me.user) {
      const shaped = shapeUser(me.user)
      setUser(shaped)
      setUsers((prev) => prev.map((u) => (u._id === shaped._id ? shaped : u)))
    }
  }
  const applyUser = (data) => {
    if (!data?.user) return null
    const shaped = shapeUser(data.user)
    setUser(shaped)
    setUsers((prev) => prev.map((u) => (u._id === shaped._id ? shaped : u)))
    return shaped
  }

  const uploadAvatar = async (file) => {
    const data = await api.post('/profile/avatar', toForm({ avatar: file }))
    applyUser(data)
    showToast('Profile photo updated.')
  }
  const uploadCover = async (file) => {
    const data = await api.post('/profile/cover', toForm({ cover: file }))
    applyUser(data)
    showToast('Cover photo updated.')
  }
  const updateProfile = async ({ avatarFile, coverFile, ...text } = {}) => {
    if (avatarFile) await uploadAvatar(avatarFile)
    if (coverFile) await uploadCover(coverFile)
    if (Object.keys(text).length) {
      const data = await api.patch('/profile', text)
      applyUser(data)
      showToast('Profile updated.')
    }
  }

  const addExperience = async (payload) => { await api.post('/profile/experience', payload); await refreshUsers(); await syncMe(); showToast('Experience added.') }
  const deleteExperience = async (id) => { await api.del(`/profile/experience/${id}`); await refreshUsers(); await syncMe(); showToast('Experience removed.') }
  const addEducation = async (payload) => { await api.post('/profile/education', payload); await refreshUsers(); await syncMe(); showToast('Education added.') }
  const deleteEducation = async (id) => { await api.del(`/profile/education/${id}`); await refreshUsers(); await syncMe(); showToast('Education removed.') }
  const addSkill = async (name) => { await api.post('/profile/skills', { name }); await refreshUsers(); await syncMe(); showToast('Skill added.') }
  const removeSkill = async (id) => { await api.del(`/profile/skills/${id}`); await refreshUsers(); await syncMe(); showToast('Skill removed.') }
  const endorseSkill = async (_userId, skillId) => { await api.post(`/profile/skills/${skillId}/endorse`, {}); showToast('Skill endorsed.'); await refreshUsers() }
  const addCertification = async (payload) => { await api.post('/profile/certifications', payload); await refreshUsers(); await syncMe(); showToast('Certification added.') }
  const deleteCertification = async (id) => { await api.del(`/profile/certifications/${id}`); await refreshUsers(); await syncMe(); showToast('Certification removed.') }

  const createPost = async ({ content, imageFile }) => {
    const data = await api.post('/posts', toForm({ content, image: imageFile || null }))
    const post = shapePost(data.post)
    setPosts((prev) => [post, ...prev])
    showToast('Post published.')
    return post
  }
  const editPost = async (postId, content) => {
    const data = await api.patch(`/posts/${postId}`, { content })
    const shaped = shapePost(data.post)
    setPosts((prev) => prev.map((p) => (p._id === shaped._id ? shaped : p)))
    showToast('Post updated.')
    return shaped
  }
  const deletePost = async (postId) => {
    await api.del(`/posts/${postId}`)
    setPosts((prev) => prev.filter((p) => p._id !== postId))
    setSavedPosts((prev) => prev.filter((p) => p._id !== postId))
    setSavedPostIds((prev) => prev.filter((id) => id !== postId))
    showToast('Post deleted.')
  }
  const toggleLike = (postId) => reactToPost(postId, 'like')
  const reactToPost = async (postId, type = 'like') => {
    setPosts((prev) => prev.map((p) => {
      if (p._id !== postId || !currentUser) return p
      const same = p.myReaction === type
      const nextReaction = same ? null : type
      const likes = same
        ? p.likes.filter((id) => id !== currentUser._id)
        : (p.likes.includes(currentUser._id) ? p.likes : [...p.likes, currentUser._id])
      const reactionCounts = { like: 0, celebrate: 0, support: 0, insightful: 0, funny: 0, ...(p.reactionCounts || {}) }
      if (p.myReaction) reactionCounts[p.myReaction] = Math.max(0, (reactionCounts[p.myReaction] || 0) - 1)
      if (nextReaction) reactionCounts[nextReaction] = (reactionCounts[nextReaction] || 0) + 1
      return { ...p, likes, myReaction: nextReaction, reactionCounts }
    }))
    try {
      const data = await api.post(`/posts/${postId}/react`, { type })
      setPosts((prev) => prev.map((p) => p._id === postId ? {
        ...p,
        myReaction: data.myReaction,
        reactionCounts: data.reactionCounts || p.reactionCounts,
        likes: data.myReaction
          ? (p.likes.includes(currentUser._id) ? p.likes : [...p.likes, currentUser._id])
          : p.likes.filter((id) => id !== currentUser._id),
      } : p))
    } catch {
      refreshPosts({ silent: true }).catch(() => {})
    }
  }
  const addComment = async (postId, text) => {
    const data = await api.post(`/posts/${postId}/comments`, { text })
    const comment = {
      ...data.comment,
      _id: String(data.comment.id),
      authorId: String(data.comment.authorId),
      author: data.comment.author ? { ...data.comment.author, _id: String(data.comment.author.id) } : undefined,
    }
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, comments: [...(p.comments || []), comment] } : p)))
    showToast('Comment added.')
  }
  const deleteComment = async (postId, commentId) => {
    await api.del(`/posts/${postId}/comments/${commentId}`)
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, comments: p.comments.filter((c) => c._id !== commentId) } : p)))
    showToast('Comment deleted.')
  }
  const toggleSavePost = async (postId) => {
    const data = await api.post(`/posts/${postId}/save`, {})
    setSavedPostIds((prev) => data.saved ? [...new Set([...prev, postId])] : prev.filter((id) => id !== postId))
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, saved: data.saved } : p)))
    refreshSavedPosts().catch(() => {})
    showToast(data.saved ? 'Post saved.' : 'Post removed from saved.')
  }
  const repostPost = async (postId, content = '') => {
    const data = await api.post(`/posts/${postId}/repost`, { content })
    await refreshPosts()
    showToast('Reposted to your feed.')
    return shapePost(data.post)
  }
  const sharePost = async (post) => {
    const id = typeof post === 'object' ? post._id : post
    const text = typeof post === 'object' && post.content ? post.content.slice(0, 120) : 'Check out this post on ProLink'
    const url = `${window.location.origin}/?post=${id}`
    const recordShare = () => api.post(`/posts/${id}/share`, {}).catch(() => {})
    try {
      if (navigator.share) {
        await navigator.share({ title: 'ProLink post', text, url })
        await recordShare()
        showToast('Post shared.')
        return
      }
    } catch { /* fall through to clipboard */ }
    try {
      await navigator.clipboard.writeText(url)
      await recordShare()
      showToast('Post link copied.')
    } catch {
      window.prompt('Copy this link:', url)
      await recordShare()
    }
  }

  const getConnectionStatus = (otherUserId) => {
    if (!currentUser) return 'none'
    const oid = String(otherUserId)
    if (currentUser.connections?.includes(oid)) return 'connected'
    const outgoing = requests.find((r) => r.fromUserId === currentUser._id && r.toUserId === oid && r.status === 'pending')
    if (outgoing) return 'pending_sent'
    const incoming = requests.find((r) => r.fromUserId === oid && r.toUserId === currentUser._id && r.status === 'pending')
    if (incoming) return 'pending_received'
    return 'none'
  }
  const sendConnectionRequest = async (toUserId) => {
    await api.post('/connections/request', { toUserId: Number(toUserId) })
    showToast('Connection request sent.')
    await Promise.all([refreshRequests(), refreshUsers()])
  }
  const acceptConnectionRequest = async (requestId) => {
    await api.post('/connections/respond', { requestId: Number(requestId), action: 'accept' })
    showToast('Connection accepted.')
    await Promise.all([refreshRequests(), refreshUsers(), refreshNotifications()])
  }
  const ignoreConnectionRequest = async (requestId) => {
    await api.post('/connections/respond', { requestId: Number(requestId), action: 'reject' })
    showToast('Invitation ignored.')
    await refreshRequests()
  }
  const withdrawConnectionRequest = async (toUserId) => {
    const req = requests.find((r) => r.fromUserId === currentUser?._id && String(r.toUserId) === String(toUserId) && r.status === 'pending')
    if (req) await api.post('/connections/respond', { requestId: Number(req._id), action: 'withdraw' })
    showToast('Invitation withdrawn.')
    await refreshRequests()
  }
  const removeConnection = async (otherUserId) => {
    await api.del(`/connections/${otherUserId}`)
    showToast('Connection removed.')
    await Promise.all([refreshRequests(), refreshUsers(), refreshConversations()])
  }

  const startConversation = async (otherUserId) => {
    const data = await api.post('/conversations/start', { userId: Number(otherUserId) })
    await refreshConversations()
    return String(data.conversationId)
  }
  const sendMessage = async (conversationId, text) => {
    const data = await api.post(`/conversations/${conversationId}/messages`, { text })
    await refreshConversations()
    return data.message
  }
  const markConversationRead = async (conversationId) => {
    await api.post(`/conversations/${conversationId}/read`, {})
    setConversations((prev) => prev.map((c) => (c._id === String(conversationId) ? { ...c, unreadCount: 0 } : c)))
  }
  const deleteConversation = async (conversationId) => {
    await api.del(`/conversations/${conversationId}`)
    setConversations((prev) => prev.filter((c) => c._id !== String(conversationId)))
    showToast('Conversation deleted.')
  }

  const markNotificationRead = async (id) => {
    await api.post(`/notifications/${id}/read`, {})
    setNotifications((prev) => prev.map((n) => (n._id === String(id) ? { ...n, read: true } : n)))
  }
  const markAllNotificationsRead = async () => {
    await api.post('/notifications/read-all', {})
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    showToast('All notifications marked as read.')
  }
  const deleteNotification = async (id) => {
    await api.del(`/notifications/${id}`)
    setNotifications((prev) => prev.filter((n) => n._id !== String(id)))
  }

  const createJob = async (payload) => {
    const data = await api.post('/jobs', payload)
    const job = shapeJob(data.job)
    setJobs((prev) => [job, ...prev])
    showToast('Job posted.')
    return job
  }
  const toggleSaveJob = async (jobId) => {
    const data = await api.post(`/jobs/${jobId}/save`, {})
    setJobs((prev) => prev.map((j) => (j._id === String(jobId) ? { ...j, saved: data.saved } : j)))
    showToast(data.saved ? 'Job saved.' : 'Job removed from saved.')
  }
  const applyToJob = async (jobId, coverLetter) => {
    const data = await api.post(`/jobs/${jobId}/apply`, { coverLetter })
    const application = shapeApplication(data.application)
    setJobs((prev) => prev.map((j) => (j._id === String(jobId) ? { ...j, applied: true, application } : j)))
    setApplications((prev) => [application, ...prev.filter((a) => a.jobId !== String(jobId))])
    showToast('Application submitted.')
    refreshNotifications().catch(() => {})
    return application
  }
  const withdrawApplication = async (jobId) => {
    await api.post(`/jobs/${jobId}/withdraw`, {})
    setJobs((prev) => prev.map((j) => (j._id === String(jobId) ? { ...j, applied: false, application: null } : j)))
    setApplications((prev) => prev.filter((a) => a.jobId !== String(jobId)))
    showToast('Application withdrawn.')
  }
  const updateApplicationStatus = async (jobId, status) => {
    const data = await api.patch(`/applications/${jobId}/status`, { status })
    const app = shapeApplication(data.application)
    setApplications((prev) => prev.map((a) => (a.jobId === String(jobId) ? { ...a, ...app } : a)))
    setJobs((prev) => prev.map((j) => (j._id === String(jobId) ? { ...j, application: { ...(j.application || {}), ...app } } : j)))
    showToast(`Application moved to "${app.status}".`)
    return app
  }
  const getAnalytics = async () => {
    const data = await api.get('/analytics')
    return data.analytics
  }
  const getRecommendations = async () => {
    const data = await api.get('/recommendations')
    return (data.recommendations || []).map((r) => ({ ...r, _id: String(r.id) }))
  }

  const getUserById = (id) => users.find((u) => String(u._id) === String(id)) || null
  const getPublicProfile = async (id) => {
    const data = await api.get(`/users/${id}`)
    return shapeUser(data.user)
  }
  const addProject = async (payload) => { await api.post('/profile/projects', payload); await refreshUsers(); await syncMe(); showToast('Project added.') }
  const deleteProject = async (id) => { await api.del(`/profile/projects/${id}`); await refreshUsers(); await syncMe(); showToast('Project removed.') }
  const toggleFollow = async (id) => {
    const data = await api.post(`/users/${id}/follow`, {})
    showToast(data.following ? 'Following.' : 'Unfollowed.')
    await refreshUsers()
    return data.following
  }

  const getCompany = async (id) => {
    const data = await api.get(`/companies/${id}`)
    return shapeCompany(data.company)
  }
  const toggleCompanyFollow = async (id) => {
    const data = await api.post(`/companies/${id}/follow`, {})
    setCompanies((prev) => prev.map((c) => (String(c._id) === String(id) ? { ...c, following: data.following, followersCount: Math.max(0, (c.followersCount || 0) + (data.following ? 1 : -1)) } : c)))
    showToast(data.following ? 'Following company.' : 'Unfollowed company.')
    return data.following
  }
  const globalSearch = async (q) => {
    const query = String(q || '').trim()
    if (!query) return { users: [], posts: [], jobs: [], companies: [] }
    const data = await api.get(`/search?q=${encodeURIComponent(query)}`)
    return {
      users: (data.users || []).map(shapeUser),
      posts: (data.posts || []).map(shapePost),
      jobs: (data.jobs || []).map(shapeJob),
      companies: (data.companies || []).map(shapeCompany),
    }
  }

  const value = {
    authReady, user: currentUser, currentUser, users, posts, postsLoading, postsError,
    postsHasMore, postsLoadingMore, loadMorePosts, jobs, companies, applications,
    conversations, notifications, requests, onlineUserIds, isUserOnline,
    savedPostIds, savedPosts, toast, showToast, bootstrapError, retryBootstrap: loadAll,
    retryPosts: () => refreshPosts().catch(() => {}),
    unreadNotificationsCount, unreadMessagesCount, incomingRequestsCount,
    updateProfile, uploadAvatar, uploadCover, addExperience, deleteExperience,
    addEducation, deleteEducation, addSkill, removeSkill, endorseSkill,
    addCertification, deleteCertification,
    createPost, repostPost, editPost, deletePost, toggleLike, reactToPost,
    addComment, deleteComment, toggleSavePost, sharePost,
    getConnectionStatus, sendConnectionRequest, acceptConnectionRequest,
    ignoreConnectionRequest, withdrawConnectionRequest, removeConnection,
    startConversation, sendMessage, markConversationRead, deleteConversation,
    markNotificationRead, markAllNotificationsRead, deleteNotification,
    createJob, toggleSaveJob, applyToJob, withdrawApplication, updateApplicationStatus, getAnalytics,
    getRecommendations, getUserById, getPublicProfile, addProject, deleteProject, toggleFollow,
    getCompany, toggleCompanyFollow, globalSearch,
    refreshAll: async () => {
      await Promise.all([
        refreshUsers(), refreshPosts(), refreshSavedPosts(), refreshJobs(), refreshCompanies(),
        refreshApplications(), refreshConversations(), refreshNotifications(), refreshRequests(),
      ])
    },
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

/* eslint-disable react-refresh/only-export-components */
export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
