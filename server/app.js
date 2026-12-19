import express from 'express'
import multer from 'multer'
import { put } from '@vercel/blob'
import process from 'node:process'
import {
  sql, ensureDb, fullUser, listUsers, getUserRow,
  mapPost, listJobs, listCompanies, getCompany, toggleCompanyFollow, listApplications,
  mapJob, mapRequest, notify, getViewer,
} from './db.js'

export const app = express()

app.disable('x-powered-by')
// API responses must not be cached with conditional requests: a 304 has no body,
// which would otherwise clear client state on repeat page loads.
app.disable('etag')
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
app.use(express.json({ limit: '2mb' }))

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Only image files are allowed.'))
    cb(null, true)
  },
})

async function storeUpload(file) {
  if (!file) return ''
  const safeName = (file.originalname || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80)
  const key = `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(key, file.buffer, { access: 'public', contentType: file.mimetype })
    return blob.url
  }
  const base64 = file.buffer.toString('base64')
  return `data:${file.mimetype};base64,${base64}`
}

const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
function bad(res, message, code = 400) { return res.status(code).json({ error: message }) }
function parseId(v) { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : null }

// Socket.IO is attached by server/index.js. The serverless handler keeps working
// without it, so realtime is an enhancement rather than a hard dependency.
function emitUser(req, userId, event, payload) {
  const io = req.app?.get?.('io')
  if (io && userId) io.to(`user:${userId}`).emit(event, payload)
}
async function pushNotification(req, options) {
  const note = await notify(options)
  if (note) {
    const actor = options.actorId ? await getUserRow(options.actorId) : null
    emitUser(req, options.userId, 'notification', {
      ...note,
      read: false,
      actor: actor ? { id: actor.id, name: actor.name, headline: actor.headline, avatar: actor.avatar || '' } : null,
    })
  }
  return note
}
function emitMessage(req, userId, payload) { emitUser(req, userId, 'message', payload) }
async function viewer(req) {
  const hinted = parseId(req.header('x-user-id') || req.query.asUser)
  const v = hinted ? await getUserRow(hinted) : await getViewer()
  if (!v) {
    const err = new Error('No demo user is available. Check DATABASE_URL and database initialization.')
    err.status = 503
    throw err
  }
  return v
}
async function viewerFull(req) { const v = await viewer(req); return v ? fullUser(v) : null }
function clean(str, max = 2000) { return String(str ?? '').trim().slice(0, max) }
async function isConnected(a, b) {
  if (a === b) return true
  const [x, y] = a < b ? [a, b] : [b, a]
  const rows = await sql`SELECT 1 FROM connections WHERE user_a=${x} AND user_b=${y} LIMIT 1`
  return rows.length > 0
}

// Health stays reachable when the database is down so deployment checks and
// the UI can distinguish "DB unavailable" from "app unavailable".
app.get('/api/health', h(async (_req, res) => {
  try {
    await ensureDb()
    res.json({ ok: true, db: 'ok' })
  } catch (err) {
    res.status(503).json({ ok: false, db: 'error', error: err?.message || 'Database unavailable.' })
  }
}))

app.use(h(async (_req, _res, next) => { await ensureDb(); next() }))

app.get('/api/presence', (_req, res) => {
  res.json({ onlineUserIds: _req.app?.get?.('onlineUsers') || [] })
})

// ---------- auth (no-login mode) ----------
app.get('/api/auth/me', h(async (req, res) => { res.json({ user: await viewerFull(req) }) }))
app.post('/api/auth/logout', (_req, res) => res.json({ ok: true }))
app.post('/api/auth/login', h(async (_req, res) => { res.json({ user: await fullUser(await getViewer()) }) }))
app.post('/api/auth/register', h(async (_req, res) => { res.json({ user: await fullUser(await getViewer()) }) }))

// ---------- users / profile ----------
app.get('/api/users', h(async (req, res) => {
  const v = await viewer(req)
  const q = clean(req.query.q || '', 120)
  if (q) {
    const like = `%${q}%`
    const users = await sql`SELECT id, name, headline, location, avatar, cover_photo AS "coverPhoto" FROM users
      WHERE name ILIKE ${like} OR headline ILIKE ${like} OR location ILIKE ${like} ORDER BY name LIMIT 30`
    return res.json({ users, viewerId: v?.id || null })
  }
  const users = await listUsers()
  res.json({ users, viewerId: v?.id || null })
}))

app.get('/api/users/:id', h(async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return bad(res, 'Invalid user id.')
  const row = await getUserRow(id)
  if (!row) return bad(res, 'User not found.', 404)
  const user = await fullUser(row)
  res.json({ user })
}))

// Read alias used by diagnostics/older clients; same shape as /api/auth/me.
app.get('/api/profile', h(async (req, res) => {
  const user = await viewerFull(req)
  if (!user) return bad(res, 'No default user found.', 503)
  res.json({ user })
}))

app.patch('/api/profile', h(async (req, res) => {
  const v = await viewer(req)
  if (!v) return bad(res, 'No default user found.', 500)
  const name = clean(req.body.name, 120)
  const headline = clean(req.body.headline, 160)
  const bio = clean(req.body.bio, 1000)
  const location = clean(req.body.location, 120)
  if (!name) return bad(res, 'Name is required.')
  await sql`UPDATE users SET name=${name}, headline=${headline}, bio=${bio}, location=${location} WHERE id=${v.id}`
  res.json({ user: await fullUser(await getUserRow(v.id)) })
}))

async function handleImageField(req, res, column) {
  const v = await viewer(req)
  if (!v) return bad(res, 'No default user found.', 500)
  if (!req.file) return bad(res, 'No image uploaded.')
  const url = await storeUpload(req.file)
  if (column === 'avatar') await sql`UPDATE users SET avatar=${url} WHERE id=${v.id}`
  else await sql`UPDATE users SET cover_photo=${url} WHERE id=${v.id}`
  res.json({ user: await fullUser(await getUserRow(v.id)) })
}

app.post('/api/profile/avatar', upload.single('avatar'), h(async (req, res) => handleImageField(req, res, 'avatar')))
app.post('/api/profile/cover', upload.single('cover'), h(async (req, res) => handleImageField(req, res, 'cover_photo')))

app.post('/api/profile/experience', h(async (req, res) => {
  const v = await viewer(req)
  const title = clean(req.body.title, 120)
  const company = clean(req.body.company, 120)
  if (!title || !company) return bad(res, 'Title and company are required.')
  const startDate = clean(req.body.startDate, 40)
  const endDate = clean(req.body.endDate, 40)
  const location = clean(req.body.location, 120)
  const description = clean(req.body.description, 1000)
  const rows = await sql`INSERT INTO experiences (user_id,title,company,start_date,end_date,location,description)
    VALUES (${v.id},${title},${company},${startDate},${endDate},${location},${description}) RETURNING id`
  res.status(201).json({ experience: { id: rows[0].id, title, company, startDate, endDate, location, description } })
}))
app.delete('/api/profile/experience/:id', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  await sql`DELETE FROM experiences WHERE id=${id} AND user_id=${v.id}`
  res.json({ ok: true })
}))

app.post('/api/profile/education', h(async (req, res) => {
  const v = await viewer(req)
  const school = clean(req.body.school, 160)
  if (!school) return bad(res, 'School is required.')
  const degree = clean(req.body.degree, 120)
  const field = clean(req.body.field, 120)
  const startYear = clean(req.body.startYear, 20)
  const endYear = clean(req.body.endYear, 20)
  const rows = await sql`INSERT INTO educations (user_id,school,degree,field,start_year,end_year)
    VALUES (${v.id},${school},${degree},${field},${startYear},${endYear}) RETURNING id`
  res.status(201).json({ education: { id: rows[0].id, school, degree, field, startYear, endYear } })
}))
app.delete('/api/profile/education/:id', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  await sql`DELETE FROM educations WHERE id=${id} AND user_id=${v.id}`
  res.json({ ok: true })
}))

app.post('/api/profile/skills', h(async (req, res) => {
  const v = await viewer(req)
  const name = clean(req.body.name, 60)
  if (!name) return bad(res, 'Skill name is required.')
  const rows = await sql`INSERT INTO skills (user_id,name) VALUES (${v.id},${name}) ON CONFLICT (user_id,name) DO UPDATE SET name=EXCLUDED.name RETURNING id, name`
  res.status(201).json({ skill: { id: rows[0].id, name: rows[0].name, endorsements: 0, endorsedByMe: false } })
}))
app.delete('/api/profile/skills/:id', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  await sql`DELETE FROM skills WHERE id=${id} AND user_id=${v.id}`
  res.json({ ok: true })
}))
app.post('/api/profile/skills/:id/endorse', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const rows = await sql`SELECT id, user_id FROM skills WHERE id=${id}`
  const skill = rows[0]
  if (!skill) return bad(res, 'Skill not found.', 404)
  if (skill.user_id === v.id) return bad(res, 'You cannot endorse your own skill.')
  await sql`INSERT INTO skill_endorsements (skill_id,user_id) VALUES (${id},${v.id}) ON CONFLICT DO NOTHING`
  const actor = await getUserRow(v.id)
  await pushNotification(req, { userId: skill.user_id, actorId: v.id, type: 'endorsement', message: `${actor.name} endorsed you for a skill.`, link: `/profile/${skill.user_id}` })
  res.json({ ok: true })
}))

// ---------- posts ----------
app.get('/api/posts', h(async (req, res) => {
  const v = await viewer(req)
  const authorId = parseId(req.query.authorId)
  const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10) || 20, 1), 50)
  const offset = Math.max(parseInt(req.query.offset || '0', 10) || 0, 0)
  let rows
  if (authorId) rows = await sql`SELECT id, author_id AS "authorId", content, image, video, created_at AS "createdAt", updated_at AS "updatedAt" FROM posts WHERE author_id=${authorId} ORDER BY created_at DESC, id DESC LIMIT ${limit} OFFSET ${offset}`
  else rows = await sql`SELECT id, author_id AS "authorId", content, image, video, created_at AS "createdAt", updated_at AS "updatedAt" FROM posts ORDER BY created_at DESC, id DESC LIMIT ${limit} OFFSET ${offset}`
  const totalRows = authorId ? await sql`SELECT COUNT(*)::int AS c FROM posts WHERE author_id=${authorId}` : await sql`SELECT COUNT(*)::int AS c FROM posts`
  res.json({ posts: await Promise.all(rows.map(r => mapPost(r, v?.id || 0))), total: totalRows[0]?.c || 0, hasMore: offset + rows.length < (totalRows[0]?.c || 0) })
}))

app.post('/api/posts', upload.single('image'), h(async (req, res) => {
  const v = await viewer(req)
  if (!v) return bad(res, 'No default user found.', 500)
  const content = clean(req.body.content, 5000)
  const image = await storeUpload(req.file)
  if (!content && !image) return bad(res, 'Post content or an image is required.')
  const rows = await sql`INSERT INTO posts (author_id, content, image) VALUES (${v.id}, ${content}, ${image}) RETURNING id, author_id AS "authorId", content, image, video, created_at AS "createdAt", updated_at AS "updatedAt"`
  res.status(201).json({ post: await mapPost(rows[0], v.id) })
}))

app.post('/api/posts/:id/repost', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const rows = await sql`SELECT id, author_id AS "authorId", content, image FROM posts WHERE id=${id}`
  const post = rows[0]
  if (!post) return bad(res, 'Post not found.', 404)
  const commentary = clean(req.body.content || '', 2000)
  const content = commentary ? `${commentary}\n\nReposted from a connection.\n\n${post.content}` : `Reposted from a connection.\n\n${post.content}`
  const ins = (await sql`INSERT INTO posts (author_id,content,image) VALUES (${v.id},${content},${post.image || ''}) RETURNING id, author_id AS "authorId", content, image, video, created_at AS "createdAt", updated_at AS "updatedAt"`)[0]
  const actor = await getUserRow(v.id)
  await pushNotification(req, { userId: post.authorId, actorId: v.id, type: 'repost', message: `${actor.name} reposted your post.`, link: '/' })
  res.status(201).json({ post: await mapPost(ins, v.id) })
}))

app.patch('/api/posts/:id', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const rows = await sql`SELECT id, author_id AS "authorId" FROM posts WHERE id=${id}`
  const post = rows[0]
  if (!post) return bad(res, 'Post not found.', 404)
  if (post.authorId !== v.id) return bad(res, 'You can only edit your own posts.', 403)
  const content = clean(req.body.content, 5000)
  if (!content) return bad(res, 'Post content cannot be empty.')
  await sql`UPDATE posts SET content=${content}, updated_at=NOW() WHERE id=${id}`
  const fresh = await sql`SELECT id, author_id AS "authorId", content, image, video, created_at AS "createdAt", updated_at AS "updatedAt" FROM posts WHERE id=${id}`
  res.json({ post: await mapPost(fresh[0], v.id) })
}))

app.delete('/api/posts/:id', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const rows = await sql`SELECT id, author_id AS "authorId" FROM posts WHERE id=${id}`
  const post = rows[0]
  if (!post) return bad(res, 'Post not found.', 404)
  if (post.authorId !== v.id) return bad(res, 'You can only delete your own posts.', 403)
  await sql`DELETE FROM posts WHERE id=${id}`
  res.json({ ok: true })
}))

app.post('/api/posts/:id/react', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const type = clean(req.body.type || 'like', 20)
  const allowed = ['like','celebrate','support','insightful','funny']
  if (!allowed.includes(type)) return bad(res, 'Invalid reaction type.')
  const rows = await sql`SELECT id, author_id AS "authorId" FROM posts WHERE id=${id}`
  const post = rows[0]
  if (!post) return bad(res, 'Post not found.', 404)
  const existing = await sql`SELECT type FROM post_reactions WHERE post_id=${id} AND user_id=${v.id} LIMIT 1`
  let myReaction = null
  if (existing.length && existing[0].type === type) {
    await sql`DELETE FROM post_reactions WHERE post_id=${id} AND user_id=${v.id}`
    await sql`DELETE FROM post_likes WHERE post_id=${id} AND user_id=${v.id}`
  } else {
    await sql`INSERT INTO post_reactions (post_id,user_id,type) VALUES (${id},${v.id},${type}) ON CONFLICT (post_id,user_id) DO UPDATE SET type=EXCLUDED.type, created_at=NOW()`
    await sql`INSERT INTO post_likes (post_id,user_id) VALUES (${id},${v.id}) ON CONFLICT DO NOTHING`
    myReaction = type
    const actor = await getUserRow(v.id)
    const verb = type === 'celebrate' ? 'celebrated' : type === 'support' ? 'supported' : type === 'insightful' ? 'found insightful' : type === 'funny' ? 'found funny' : 'liked'
    await pushNotification(req, { userId: post.authorId, actorId: v.id, type: 'like', message: `${actor.name} ${verb} your post.`, link: '/' })
  }
  const countsRows = await sql`SELECT type, COUNT(*)::int AS c FROM post_reactions WHERE post_id=${id} GROUP BY type`
  const reactionCounts = { like:0, celebrate:0, support:0, insightful:0, funny:0 }
  for (const r of countsRows) reactionCounts[r.type] = r.c
  const total = Object.values(reactionCounts).reduce((a,b)=>a+b,0)
  res.json({ myReaction, reactionCounts, likesCount: total })
}))

app.post('/api/posts/:id/like', h(async (req, res) => {
  // backward compat
  const v = await viewer(req); const id = parseId(req.params.id)
  const rows = await sql`SELECT id, author_id AS "authorId" FROM posts WHERE id=${id}`
  const post = rows[0]
  if (!post) return bad(res, 'Post not found.', 404)
  const existing = await sql`SELECT type FROM post_reactions WHERE post_id=${id} AND user_id=${v.id} LIMIT 1`
  let liked
  if (existing.length) { await sql`DELETE FROM post_reactions WHERE post_id=${id} AND user_id=${v.id}`; await sql`DELETE FROM post_likes WHERE post_id=${id} AND user_id=${v.id}`; liked = false }
  else { await sql`INSERT INTO post_reactions (post_id,user_id,type) VALUES (${id},${v.id},'like') ON CONFLICT (post_id,user_id) DO UPDATE SET type='like'`; await sql`INSERT INTO post_likes (post_id,user_id) VALUES (${id},${v.id}) ON CONFLICT DO NOTHING`; liked = true; const actor = await getUserRow(v.id); await pushNotification(req, { userId: post.authorId, actorId: v.id, type: 'like', message: `${actor.name} liked your post.`, link: '/' }) }
  const countRows = await sql`SELECT COUNT(*)::int AS c FROM post_reactions WHERE post_id=${id}`
  res.json({ liked, likesCount: countRows[0].c })
}))

app.post('/api/posts/:id/comments', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const text = clean(req.body.text, 1000)
  if (!text) return bad(res, 'Comment cannot be empty.')
  const rows = await sql`SELECT id, author_id AS "authorId" FROM posts WHERE id=${id}`
  const post = rows[0]
  if (!post) return bad(res, 'Post not found.', 404)
  const ins = await sql`INSERT INTO comments (post_id,author_id,text) VALUES (${id},${v.id},${text}) RETURNING id, created_at AS "createdAt"`
  const actor = await getUserRow(v.id)
  await pushNotification(req, { userId: post.authorId, actorId: v.id, type: 'comment', message: `${actor.name} commented on your post.`, link: '/' })
  res.status(201).json({ comment: { id: ins[0].id, authorId: v.id, text, createdAt: ins[0].createdAt, author: { id: v.id, name: actor.name, headline: actor.headline, avatar: actor.avatar || '' } } })
}))

app.delete('/api/posts/:postId/comments/:commentId', h(async (req, res) => {
  const v = await viewer(req); const postId = parseId(req.params.postId); const commentId = parseId(req.params.commentId)
  const rows = await sql`SELECT c.id, c.author_id AS "authorId", p.author_id AS "postAuthorId" FROM comments c JOIN posts p ON p.id=c.post_id WHERE c.id=${commentId} AND c.post_id=${postId}`
  const comment = rows[0]
  if (!comment) return bad(res, 'Comment not found.', 404)
  if (comment.authorId !== v.id && comment.postAuthorId !== v.id) return bad(res, 'Not allowed.', 403)
  await sql`DELETE FROM comments WHERE id=${commentId}`
  res.json({ ok: true })
}))

app.post('/api/posts/:id/save', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const post = (await sql`SELECT id FROM posts WHERE id=${id}`)[0]
  if (!post) return bad(res, 'Post not found.', 404)
  const existing = await sql`SELECT 1 FROM saved_posts WHERE post_id=${id} AND user_id=${v.id} LIMIT 1`
  let saved
  if (existing.length) { await sql`DELETE FROM saved_posts WHERE post_id=${id} AND user_id=${v.id}`; saved = false }
  else { await sql`INSERT INTO saved_posts (post_id,user_id) VALUES (${id},${v.id}) ON CONFLICT DO NOTHING`; saved = true }
  res.json({ saved })
}))

app.get('/api/posts/saved', h(async (req, res) => {
  const v = await viewer(req)
  if (!v) return res.json({ posts: [] })
  const rows = await sql`SELECT p.id, p.author_id AS "authorId", p.content, p.image, p.video, p.created_at AS "createdAt", p.updated_at AS "updatedAt"
    FROM saved_posts sp JOIN posts p ON p.id=sp.post_id WHERE sp.user_id=${v.id} ORDER BY sp.created_at DESC`
  res.json({ posts: await Promise.all(rows.map(r => mapPost(r, v.id))) })
}))

app.post('/api/posts/:id/share', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const post = (await sql`SELECT id, author_id AS "authorId" FROM posts WHERE id=${id}`)[0]
  if (!post) return bad(res, 'Post not found.', 404)
  if (post.authorId !== v.id) {
    const actor = await getUserRow(v.id)
    await pushNotification(req, { userId: post.authorId, actorId: v.id, type: 'share', message: `${actor.name} shared your post.`, link: `/?post=${id}` })
  }
  res.json({ ok: true, url: `/?post=${id}` })
}))

// ---------- connections ----------
app.get('/api/connections', h(async (req, res) => {
  const v = await viewer(req)
  const rows = await sql`SELECT CASE WHEN user_a=${v.id} THEN user_b ELSE user_a END AS id
    FROM connections WHERE user_a=${v.id} OR user_b=${v.id} ORDER BY id`
  res.json({ connections: rows.map((r) => r.id), viewerId: v.id })
}))

app.get('/api/connections/requests', h(async (req, res) => {
  const v = await viewer(req)
  if (!v) return res.json({ requests: [] })
  const rows = await sql`SELECT id, from_user_id AS "fromUserId", to_user_id AS "toUserId", status, created_at AS "createdAt" FROM connection_requests WHERE from_user_id=${v.id} OR to_user_id=${v.id} ORDER BY created_at DESC`
  res.json({ requests: await Promise.all(rows.map(mapRequest)) })
}))

app.post('/api/connections/request', h(async (req, res) => {
  const v = await viewer(req)
  const toUserId = parseId(req.body.toUserId)
  if (!toUserId) return bad(res, 'Invalid user.')
  if (toUserId === v.id) return bad(res, 'You cannot connect with yourself.')
  const target = await getUserRow(toUserId)
  if (!target) return bad(res, 'User not found.', 404)
  if (await isConnected(v.id, toUserId)) return bad(res, 'Already connected.')
  const existing = await sql`SELECT id, from_user_id AS "fromUserId", to_user_id AS "toUserId", status FROM connection_requests WHERE (from_user_id=${v.id} AND to_user_id=${toUserId}) OR (from_user_id=${toUserId} AND to_user_id=${v.id}) LIMIT 1`
  const ex = existing[0]
  if (ex && ex.status === 'pending') {
    if (ex.fromUserId === v.id) return bad(res, 'Request already sent.')
    await sql`UPDATE connection_requests SET status='accepted' WHERE id=${ex.id}`
    const [a,b] = v.id < toUserId ? [v.id,toUserId] : [toUserId,v.id]
    await sql`INSERT INTO connections (user_a,user_b) VALUES (${a},${b}) ON CONFLICT DO NOTHING`
    const actor = await getUserRow(v.id)
    await pushNotification(req, { userId: toUserId, actorId: v.id, type: 'connection_accepted', message: `${actor.name} accepted your connection request.`, link: '/network' })
    return res.json({ ok: true, connected: true })
  }
  if (ex) await sql`DELETE FROM connection_requests WHERE id=${ex.id}`
  const ins = await sql`INSERT INTO connection_requests (from_user_id,to_user_id,status) VALUES (${v.id},${toUserId},'pending') RETURNING id, created_at AS "createdAt"`
  const actor = await getUserRow(v.id)
  await pushNotification(req, { userId: toUserId, actorId: v.id, type: 'connection_request', message: `${actor.name} sent you a connection request.`, link: '/network' })
  res.status(201).json({ request: { id: ins[0].id, fromUserId: v.id, toUserId, status: 'pending', createdAt: ins[0].createdAt } })
}))

app.post('/api/connections/respond', h(async (req, res) => {
  const v = await viewer(req)
  const requestId = parseId(req.body.requestId)
  const action = clean(req.body.action, 20)
  const rows = await sql`SELECT id, from_user_id AS "fromUserId", to_user_id AS "toUserId", status FROM connection_requests WHERE id=${requestId}`
  const r = rows[0]
  if (!r) return bad(res, 'Request not found.', 404)
  if (r.status !== 'pending') return bad(res, 'Request is no longer pending.')
  if (action === 'accept') {
    if (r.toUserId !== v.id) return bad(res, 'Not allowed.', 403)
    await sql`UPDATE connection_requests SET status='accepted' WHERE id=${r.id}`
    const [a,b] = r.fromUserId < r.toUserId ? [r.fromUserId,r.toUserId] : [r.toUserId,r.fromUserId]
    await sql`INSERT INTO connections (user_a,user_b) VALUES (${a},${b}) ON CONFLICT DO NOTHING`
    const actor = await getUserRow(v.id)
    await pushNotification(req, { userId: r.fromUserId, actorId: v.id, type: 'connection_accepted', message: `${actor.name} accepted your connection request.`, link: '/network' })
    return res.json({ ok: true, status: 'accepted' })
  }
  if (action === 'reject') {
    if (r.toUserId !== v.id) return bad(res, 'Not allowed.', 403)
    await sql`UPDATE connection_requests SET status='rejected' WHERE id=${r.id}`
    return res.json({ ok: true, status: 'rejected' })
  }
  if (action === 'withdraw') {
    if (r.fromUserId !== v.id) return bad(res, 'Not allowed.', 403)
    await sql`DELETE FROM connection_requests WHERE id=${r.id}`
    return res.json({ ok: true, status: 'withdrawn' })
  }
  bad(res, 'Unknown action.')
}))

app.delete('/api/connections/:userId', h(async (req, res) => {
  const v = await viewer(req); const otherId = parseId(req.params.userId)
  const [a,b] = v.id < otherId ? [v.id,otherId] : [otherId,v.id]
  await sql`DELETE FROM connections WHERE user_a=${a} AND user_b=${b}`
  await sql`DELETE FROM connection_requests WHERE (from_user_id=${v.id} AND to_user_id=${otherId}) OR (from_user_id=${otherId} AND to_user_id=${v.id})`
  res.json({ ok: true })
}))

// ---------- messaging ----------
async function getConversationForUser(conversationId, userId) {
  const rows = await sql`SELECT c.id, c.created_at AS "createdAt", c.updated_at AS "updatedAt"
    FROM conversations c JOIN conversation_participants cp ON cp.conversation_id=c.id
    WHERE c.id=${conversationId} AND cp.user_id=${userId}`
  return rows[0] || null
}

async function shapeConversation(row, viewerId) {
  const parts = await sql`SELECT user_id AS "userId" FROM conversation_participants WHERE conversation_id=${row.id} ORDER BY user_id`
  const msgs = await sql`SELECT id, sender_id AS "senderId", text, created_at AS "createdAt" FROM messages WHERE conversation_id=${row.id} ORDER BY created_at ASC, id ASC`
  const lastReadRows = await sql`SELECT user_id AS "userId", last_read_at AS "lastReadAt" FROM conversation_participants WHERE conversation_id=${row.id}`
  const mine = lastReadRows.find(r => r.userId === viewerId)
  const lastReadAt = mine?.lastReadAt || '1970-01-01T00:00:00Z'
  const otherReadAt = lastReadRows.find(r => r.userId !== viewerId)?.lastReadAt || '1970-01-01T00:00:00Z'
  const other = parts.find(p => p.userId !== viewerId)
  let unread = 0
  for (const m of msgs) if (m.senderId !== viewerId && new Date(m.createdAt) > new Date(lastReadAt)) unread++
  return {
    id: row.id, createdAt: row.createdAt, updatedAt: row.updatedAt,
    participants: parts.map(p => p.userId),
    otherUserId: other?.userId || null,
    unreadCount: unread,
    otherReadAt,
    messages: msgs.map(m => ({ ...m, read: new Date(m.createdAt) <= new Date(otherReadAt) })),
  }
}

app.get('/api/conversations', h(async (req, res) => {
  const v = await viewer(req)
  if (!v) return res.json({ conversations: [] })
  const rows = await sql`SELECT c.id, c.created_at AS "createdAt", c.updated_at AS "updatedAt"
    FROM conversations c JOIN conversation_participants cp ON cp.conversation_id=c.id
    WHERE cp.user_id=${v.id} ORDER BY c.updated_at DESC`
  const conversations = await Promise.all(rows.map(r => shapeConversation(r, v.id)))
  res.json({ conversations })
}))

app.post('/api/conversations/start', h(async (req, res) => {
  const v = await viewer(req)
  const otherUserId = parseId(req.body.userId)
  if (!otherUserId) return bad(res, 'Invalid user.')
  if (otherUserId === v.id) return bad(res, 'Cannot message yourself.')
  const other = await getUserRow(otherUserId)
  if (!other) return bad(res, 'User not found.', 404)
  const existing = await sql`
    SELECT cp1.conversation_id AS id FROM conversation_participants cp1
    JOIN conversation_participants cp2 ON cp2.conversation_id = cp1.conversation_id
    WHERE cp1.user_id=${v.id} AND cp2.user_id=${otherUserId} LIMIT 1`
  if (existing[0]) return res.json({ conversationId: existing[0].id })
  const conv = (await sql`INSERT INTO conversations DEFAULT VALUES RETURNING id`)[0]
  await sql`INSERT INTO conversation_participants (conversation_id,user_id,last_read_at) VALUES (${conv.id},${v.id},NOW()), (${conv.id},${otherUserId},'1970-01-01T00:00:00Z')`
  res.status(201).json({ conversationId: conv.id })
}))

app.post('/api/conversations/:id/messages', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const conv = await getConversationForUser(id, v.id)
  if (!conv) return bad(res, 'Conversation not found.', 404)
  const text = clean(req.body.text, 2000)
  if (!text) return bad(res, 'Message cannot be empty.')
  const ins = await sql`INSERT INTO messages (conversation_id,sender_id,text) VALUES (${id},${v.id},${text}) RETURNING id, sender_id AS "senderId", text, created_at AS "createdAt"`
  await sql`UPDATE conversations SET updated_at=NOW() WHERE id=${id}`
  await sql`UPDATE conversation_participants SET last_read_at=NOW() WHERE conversation_id=${id} AND user_id=${v.id}`
  const parts = await sql`SELECT user_id FROM conversation_participants WHERE conversation_id=${id}`
  const actor = await getUserRow(v.id)
  for (const p of parts) {
    if (p.user_id !== v.id) {
      emitMessage(req, p.user_id, { conversationId: id, message: ins[0], sender: { id: v.id, name: actor.name, avatar: actor.avatar || '' } })
      await pushNotification(req, { userId: p.user_id, actorId: v.id, type: 'message', message: `${actor.name} sent you a message.`, link: `/messaging?user=${v.id}` })
    }
  }
  res.status(201).json({ message: ins[0] })
}))

app.post('/api/conversations/:id/read', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const conv = await getConversationForUser(id, v.id)
  if (!conv) return bad(res, 'Conversation not found.', 404)
  await sql`UPDATE conversation_participants SET last_read_at=NOW() WHERE conversation_id=${id} AND user_id=${v.id}`
  res.json({ ok: true })
}))

app.delete('/api/conversations/:id', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const conv = await getConversationForUser(id, v.id)
  if (!conv) return bad(res, 'Conversation not found.', 404)
  const parts = await sql`SELECT user_id FROM conversation_participants WHERE conversation_id=${id}`
  await sql`DELETE FROM conversations WHERE id=${id}`
  for (const p of parts) if (p.user_id !== v.id) emitUser(req, p.user_id, 'conversation:deleted', { conversationId: id })
  res.json({ ok: true })
}))

// ---------- notifications ----------
app.get('/api/notifications', h(async (req, res) => {
  const v = await viewer(req)
  if (!v) return res.json({ notifications: [] })
  const rows = await sql`SELECT n.id, n.actor_id AS "actorId", n.type, n.message, n.link, n.read, n.created_at AS "createdAt",
      u.name AS "actorName", u.avatar AS "actorAvatar", u.headline AS "actorHeadline"
    FROM notifications n LEFT JOIN users u ON u.id=n.actor_id
    WHERE n.user_id=${v.id} ORDER BY n.created_at DESC, n.id DESC LIMIT 100`
  res.json({ notifications: rows.map(r => ({ ...r, read: !!r.read, actor: r.actorId ? { id: r.actorId, name: r.actorName, avatar: r.actorAvatar||'', headline: r.actorHeadline||'' } : null })) })
}))

app.post('/api/notifications/read-all', h(async (req, res) => {
  const v = await viewer(req)
  await sql`UPDATE notifications SET read=1 WHERE user_id=${v.id}`
  res.json({ ok: true })
}))
app.post('/api/notifications/:id/read', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  await sql`UPDATE notifications SET read=1 WHERE id=${id} AND user_id=${v.id}`
  res.json({ ok: true })
}))
app.delete('/api/notifications/:id', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  await sql`DELETE FROM notifications WHERE id=${id} AND user_id=${v.id}`
  res.json({ ok: true })
}))

// ---------- companies ----------
app.get('/api/companies', h(async (req, res) => {
  const v = await viewer(req)
  res.json({ companies: await listCompanies(v?.id || 0) })
}))

app.get('/api/companies/:id', h(async (req, res) => {
  const v = await viewer(req)
  const id = parseId(req.params.id)
  if (!id) return bad(res, 'Invalid company id.')
  const company = await getCompany(id, v?.id || 0)
  if (!company) return bad(res, 'Company not found.', 404)
  res.json({ company })
}))

app.post('/api/companies/:id/follow', h(async (req, res) => {
  const v = await viewer(req)
  const id = parseId(req.params.id)
  const company = (await sql`SELECT id, name FROM companies WHERE id=${id}`)[0]
  if (!company) return bad(res, 'Company not found.', 404)
  const following = await toggleCompanyFollow(v.id, id)
  res.json({ following, companyId: id })
}))

// ---------- jobs ----------
app.get('/api/jobs', h(async (req, res) => {
  const v = await viewer(req)
  res.json({ jobs: await listJobs(v?.id || 0), companies: await listCompanies(v?.id || 0) })
}))

app.get('/api/applications', h(async (req, res) => {
  const v = await viewer(req)
  res.json({ applications: v ? await listApplications(v.id) : [] })
}))

app.patch('/api/applications/:jobId/status', h(async (req, res) => {
  const v = await viewer(req)
  const jobId = parseId(req.params.jobId)
  const status = clean(req.body.status, 40)
  const allowed = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Rejected', 'Withdrawn', 'Submitted']
  if (!allowed.includes(status)) return bad(res, 'Invalid application status.')
  const existing = (await sql`SELECT id FROM job_applications WHERE user_id=${v.id} AND job_id=${jobId} LIMIT 1`)[0]
  if (!existing) return bad(res, 'Application not found.', 404)
  const finalStatus = status === 'Submitted' ? 'Applied' : status
  const rows = await sql`UPDATE job_applications SET status=${finalStatus}
    WHERE user_id=${v.id} AND job_id=${jobId}
    RETURNING id, status, cover_letter AS "coverLetter", created_at AS "appliedAt", job_id AS "jobId"`
  const row = rows[0]
  const job = (await sql`SELECT id, title, company, location, employment_type AS "employmentType" FROM jobs WHERE id=${jobId}`)[0]
  res.json({
    application: {
      id: row.id,
      status: row.status,
      coverLetter: row.coverLetter,
      appliedAt: row.appliedAt,
      jobId: row.jobId,
      job: job ? { id: job.id, title: job.title, company: job.company, location: job.location, employmentType: job.employmentType } : null,
    },
  })
}))

app.get('/api/analytics', h(async (req, res) => {
  const v = await viewer(req)
  const userId = v.id

  const [profileRows, followerRows, postRows, reactionRows, commentRows, shareRows, myPosts, expRows, eduRows, skillRows, certRows, endorsedSkills] = await Promise.all([
    sql`SELECT profile_views AS "profileViews", post_impressions AS "postImpressions", bio, created_at AS "createdAt" FROM users WHERE id=${userId}`,
    sql`SELECT COUNT(*)::int AS c FROM follows WHERE following_id=${userId}`,
    sql`SELECT COUNT(*)::int AS c FROM posts WHERE author_id=${userId}`,
    sql`SELECT COUNT(*)::int AS c FROM post_reactions pr JOIN posts p ON p.id = pr.post_id WHERE p.author_id=${userId}`,
    sql`SELECT COUNT(*)::int AS c FROM comments c JOIN posts p ON p.id = c.post_id WHERE p.author_id=${userId}`,
    sql`SELECT COUNT(*)::int AS c FROM notifications WHERE user_id=${userId} AND type='share'`,
    sql`SELECT id, created_at AS "createdAt", content FROM posts WHERE author_id=${userId} ORDER BY created_at DESC`,
    sql`SELECT COUNT(*)::int AS c FROM experiences WHERE user_id=${userId}`,
    sql`SELECT COUNT(*)::int AS c FROM educations WHERE user_id=${userId}`,
    sql`SELECT COUNT(*)::int AS c FROM skills WHERE user_id=${userId}`,
    sql`SELECT COUNT(*)::int AS c FROM certifications WHERE user_id=${userId}`,
    sql`SELECT s.id, s.name, COUNT(se.user_id)::int AS endorsements FROM skills s LEFT JOIN skill_endorsements se ON se.skill_id=s.id
      WHERE s.user_id=${userId} GROUP BY s.id, s.name ORDER BY endorsements DESC, s.id DESC LIMIT 5`,
  ])

  const profileViews = profileRows[0]?.profileViews || 0
  const postImpressions = profileRows[0]?.postImpressions || 0
  const followers = followerRows[0]?.c || 0
  const postsCount = postRows[0]?.c || 0
  const reactions = reactionRows[0]?.c || 0
  const comments = commentRows[0]?.c || 0
  const shares = shareRows[0]?.c || 0

  // Profile strength is calculated from the viewer's actual profile rows.
  const bio = clean(profileRows[0]?.bio, 5000)
  const strengthChecks = [
    { key: 'about', label: 'About', weight: 20, done: bio.length >= 40, hint: 'Add at least 40 characters about your work.' },
    { key: 'experience', label: 'Experience', weight: 25, done: (expRows[0]?.c || 0) > 0, hint: 'Add a role so recruiters can see your background.' },
    { key: 'education', label: 'Education', weight: 20, done: (eduRows[0]?.c || 0) > 0, hint: 'Add your school or degree.' },
    { key: 'skills', label: 'Skills', weight: 25, done: (skillRows[0]?.c || 0) >= 3, hint: 'Add at least 3 skills to improve discoverability.' },
    { key: 'certifications', label: 'Certifications', weight: 10, done: (certRows[0]?.c || 0) > 0, hint: 'Add a certification to showcase your expertise.' },
  ]
  const strengthPercent = strengthChecks.reduce((sum, c) => sum + (c.done ? c.weight : 0), 0)
  const profileStrength = {
    percent: strengthPercent,
    checks: strengthChecks.map(({ key, label, done, hint }) => ({ key, label, done, hint })),
    missing: strengthChecks.filter((c) => !c.done).map((c) => ({ key: c.key, label: c.label, hint: c.hint })),
    mostEndorsedSkills: endorsedSkills.map((s) => ({ id: s.id, name: s.name, endorsements: s.endorsements })),
  }

  // Real totals are used above. Time-series is demo/estimated when no event-level tracking exists.
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
  const weeklyEngagement = days.map((day, i) => {
    const base = Math.max(2, Math.round((reactions + comments + shares) / 7))
    const wave = [0.7, 0.9, 1.1, 1.3, 1.2, 0.8, 0.6][i]
    const value = Math.max(1, Math.round(base * wave + (i % 2)))
    return { label: day, value }
  })
  const months = ['Jan','Feb','Mar','Apr','May','Jun']
  const monthlyGrowth = months.map((month, i) => {
    const start = Math.max(1, followers - 18)
    const value = Math.min(followers, start + Math.round((followers - start) * ((i + 1) / months.length)))
    return { label: month, value }
  })

  const topPosts = await Promise.all(myPosts.slice(0, 4).map(async (p) => {
    const [r, c, s] = await Promise.all([
      sql`SELECT COUNT(*)::int AS n FROM post_reactions WHERE post_id=${p.id}`,
      sql`SELECT COUNT(*)::int AS n FROM comments WHERE post_id=${p.id}`,
      sql`SELECT COUNT(*)::int AS n FROM notifications WHERE user_id=${userId} AND type='share' AND link LIKE ${'%post=' + p.id + '%'}`,
    ])
    return {
      id: p.id,
      label: clean(p.content, 48) || `Post #${p.id}`,
      reactions: r[0]?.n || 0,
      comments: c[0]?.n || 0,
      shares: s[0]?.n || 0,
      impressions: Math.max(20, (r[0]?.n || 0) * 18 + (c[0]?.n || 0) * 24 + 30),
    }
  }))

  res.json({
    analytics: {
      profileViews,
      postImpressions,
      totals: { reactions, comments, shares, posts: postsCount, followers },
      weeklyEngagement,
      monthlyGrowth,
      topPosts,
      profileStrength,
      notes: {
        totals: 'real',
        weeklyEngagement: 'demo-estimated',
        monthlyGrowth: 'demo-estimated',
      },
    },
  })
}))

// Deterministic people recommendations based on real profile data. No random
// shuffle: every score and reason comes from skills, industry, mutual
// connections or professional interests shared with the demo viewer.
const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'from', 'this', 'that', 'you', 'our', 'are', 'was', 'were', 'into', 'your', 'their', 'about', 'just', 'have', 'has', 'had', 'not', 'but', 'all', 'can', 'will', 'its', 'our'])
const INDUSTRY_WORDS = {
  design: ['design', 'designer', 'ux', 'ui', 'figma', 'accessibility', 'prototype', 'visual'],
  engineering: ['engineer', 'engineering', 'developer', 'react', 'node', 'software', 'frontend', 'backend', 'web', 'cloud', 'devops'],
  product: ['product', 'roadmap', 'strategy', 'specs', 'spec'],
  data: ['data', 'analytics', 'sql', 'machine', 'learning', 'ai', 'insights'],
  marketing: ['marketing', 'growth', 'seo', 'content', 'brand'],
  sales: ['sales', 'account', 'revenue'],
}
const INTEREST_WORDS = new Set(['remote', 'open', 'source', 'mentoring', 'accessibility', 'collaboration', 'leadership', 'learning', 'community', 'sustainability', 'startup', 'agile', 'automation', 'innovation', 'research', 'teaching', 'writing', 'speaking', 'systems', 'craft', 'quality'])
function textTokens(text) {
  return new Set(String(text || '').toLowerCase().split(/[^a-z0-9+#.]+/).filter((t) => t.length > 2 && !STOP_WORDS.has(t)))
}
function industryTags(tokens) {
  return Object.keys(INDUSTRY_WORDS).filter((tag) => INDUSTRY_WORDS[tag].some((word) => tokens.has(word)))
}

app.get('/api/recommendations', h(async (req, res) => {
  const me = await viewerFull(req)
  if (!me) return res.json({ recommendations: [] })
  const myConnections = new Set((me.connections || []).map(Number))
  const mySkills = new Set((me.skills || []).map((s) => String(s.name || '').trim().toLowerCase()).filter(Boolean))
  const myText = `${me.headline || ''} ${me.bio || ''} ${(me.experience || []).map((e) => `${e.title || ''} ${e.company || ''}`).join(' ')}`
  const myTokens = textTokens(myText)
  const myIndustries = industryTags(myTokens)
  const myInterests = new Set([...myTokens, ...mySkills])

  const rows = await sql`SELECT id, name, headline, bio, location, avatar, cover_photo AS "coverPhoto" FROM users WHERE id <> ${me.id} ORDER BY name`
  const others = await Promise.all(rows.map((row) => fullUser(row)))

  const recommendations = others
    .filter((person) => person && !myConnections.has(Number(person.id)))
    .map((person) => {
      const skills = new Set((person.skills || []).map((s) => String(s.name || '').trim().toLowerCase()).filter(Boolean))
      const sharedSkills = [...mySkills].filter((s) => skills.has(s))
      const mutual = (person.connections || []).map(Number).filter((id) => myConnections.has(id))
      const theirText = `${person.headline || ''} ${person.bio || ''} ${(person.experience || []).map((e) => `${e.title || ''} ${e.company || ''}`).join(' ')}`
      const theirTokens = textTokens(theirText)
      const sharedIndustries = industryTags(theirTokens).filter((tag) => myIndustries.includes(tag))
      const theirInterests = new Set([...theirTokens, ...skills])
      const sharedInterests = [...myInterests].filter((t) => INTEREST_WORDS.has(t) && theirInterests.has(t))

      const score = Math.min(12, sharedSkills.length * 4)
        + Math.min(9, mutual.length * 3)
        + Math.min(6, sharedIndustries.length * 2)
        + Math.min(4, sharedInterests.length)

      const reasons = []
      if (sharedSkills.length) reasons.push(`Shared skills: ${sharedSkills.slice(0, 3).join(', ')}`)
      if (mutual.length) reasons.push(`${mutual.length} mutual connection${mutual.length > 1 ? 's' : ''}`)
      if (sharedIndustries.length) reasons.push(`Both in ${sharedIndustries.slice(0, 2).join(' & ')}`)
      if (sharedInterests.length) reasons.push(`Similar interests: ${sharedInterests.slice(0, 3).join(', ')}`)
      if (person.location && me.location && String(person.location).toLowerCase() === String(me.location).toLowerCase()) {
        reasons.push(`Based in ${person.location}`)
      }

      return {
        id: person.id,
        name: person.name,
        headline: person.headline || '',
        location: person.location || '',
        avatar: person.avatar || '',
        coverPhoto: person.coverPhoto || '',
        connectionsCount: (person.connections || []).length,
        followersCount: person.followersCount || 0,
        score,
        reasons: reasons.slice(0, 2),
        match: { sharedSkills: sharedSkills.length, mutual: mutual.length, industries: sharedIndustries.length, interests: sharedInterests.length },
      }
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 12)

  res.json({ recommendations })
}))

app.post('/api/jobs', h(async (req, res) => {
  const v = await viewer(req)
  const title = clean(req.body.title, 120)
  const company = clean(req.body.company, 120)
  if (!title || !company) return bad(res, 'Title and company are required.')
  const location = clean(req.body.location, 120)
  const workplaceType = clean(req.body.workplaceType || 'On-site', 40)
  const employmentType = clean(req.body.employmentType || req.body.type || 'Full-time', 40)
  const salary = clean(req.body.salary, 80)
  const description = clean(req.body.description, 5000)
  const requirements = JSON.stringify(Array.isArray(req.body.requirements) ? req.body.requirements.slice(0,20).map(x=>clean(x,200)).filter(Boolean) : clean(req.body.requirements,2000).split('\n').map(s=>s.trim()).filter(Boolean).slice(0,20))
  const skills = JSON.stringify(Array.isArray(req.body.skills) ? req.body.skills.slice(0,30).map(x=>clean(x,60)).filter(Boolean) : clean(req.body.skills,500).split(',').map(s=>s.trim()).filter(Boolean).slice(0,30))
  const experienceLevel = clean(req.body.experienceLevel || 'Mid level', 40)
  const easyApply = req.body.easyApply === false ? 0 : 1
  const rows = await sql`INSERT INTO jobs (posted_by,title,company,location,workplace_type,employment_type,experience_level,salary,description,requirements,skills,easy_apply)
    VALUES (${v.id},${title},${company},${location},${workplaceType},${employmentType},${experienceLevel},${salary},${description},${requirements},${skills},${easyApply})
    RETURNING id, posted_by AS "postedBy", title, company, location, workplace_type AS "workplaceType", employment_type AS "employmentType", experience_level AS "experienceLevel", salary, description, requirements, skills, easy_apply AS "easyApply", created_at AS "createdAt"`
  res.status(201).json({ job: await mapJob(rows[0], v.id) })
}))

app.post('/api/jobs/:id/save', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const job = (await sql`SELECT id FROM jobs WHERE id=${id}`)[0]
  if (!job) return bad(res, 'Job not found.', 404)
  const existing = await sql`SELECT 1 FROM job_saves WHERE job_id=${id} AND user_id=${v.id} LIMIT 1`
  let saved
  if (existing.length) { await sql`DELETE FROM job_saves WHERE job_id=${id} AND user_id=${v.id}`; saved = false }
  else { await sql`INSERT INTO job_saves (job_id,user_id) VALUES (${id},${v.id}) ON CONFLICT DO NOTHING`; saved = true }
  res.json({ saved })
}))

app.post('/api/jobs/:id/apply', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  const job = (await sql`SELECT id, posted_by AS "postedBy", title FROM jobs WHERE id=${id}`)[0]
  if (!job) return bad(res, 'Job not found.', 404)
  const coverLetter = clean(req.body.coverLetter, 3000)
  await sql`INSERT INTO job_applications (user_id,job_id,cover_letter,status) VALUES (${v.id},${id},${coverLetter},'Applied') ON CONFLICT (user_id,job_id) DO NOTHING`
  const application = (await sql`SELECT id, status, created_at AS "appliedAt" FROM job_applications WHERE user_id=${v.id} AND job_id=${id} LIMIT 1`)[0] || { id: null, status: 'Applied', appliedAt: new Date().toISOString() }
  const actor = await getUserRow(v.id)
  await pushNotification(req, { userId: job.postedBy, actorId: v.id, type: 'job', message: `${actor.name} applied for ${job.title}.`, link: '/jobs' })
  res.json({ applied: true, application: { ...application, jobId: id } })
}))

app.post('/api/jobs/:id/withdraw', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  await sql`DELETE FROM job_applications WHERE user_id=${v.id} AND job_id=${id}`
  res.json({ applied: false })
}))

// ---------- projects ----------
app.post('/api/profile/projects', h(async (req, res) => {
  const v = await viewer(req)
  const title = clean(req.body.title, 120)
  if (!title) return bad(res, 'Project title is required.')
  const description = clean(req.body.description, 1000)
  const link = clean(req.body.link, 300)
  const rows = await sql`INSERT INTO projects (user_id,title,description,link) VALUES (${v.id},${title},${description},${link}) RETURNING id`
  res.status(201).json({ project: { id: rows[0].id, title, description, link } })
}))
app.delete('/api/profile/projects/:id', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  await sql`DELETE FROM projects WHERE id=${id} AND user_id=${v.id}`
  res.json({ ok: true })
}))

// ---------- certifications ----------
app.post('/api/profile/certifications', h(async (req, res) => {
  const v = await viewer(req)
  const name = clean(req.body.name, 160)
  if (!name) return bad(res, 'Certification name is required.')
  const issuer = clean(req.body.issuer, 160)
  const issuedDate = clean(req.body.issuedDate, 40)
  const credentialId = clean(req.body.credentialId, 120)
  const link = clean(req.body.link, 300)
  const rows = await sql`INSERT INTO certifications (user_id,name,issuer,issued_date,credential_id,link)
    VALUES (${v.id},${name},${issuer},${issuedDate},${credentialId},${link})
    RETURNING id, name, issuer, issued_date AS "issuedDate", credential_id AS "credentialId", link`
  res.status(201).json({ certification: rows[0] })
}))
app.delete('/api/profile/certifications/:id', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  await sql`DELETE FROM certifications WHERE id=${id} AND user_id=${v.id}`
  res.json({ ok: true })
}))

// ---------- follow ----------
app.post('/api/users/:id/follow', h(async (req, res) => {
  const v = await viewer(req); const id = parseId(req.params.id)
  if (!id || id === v.id) return bad(res, 'Invalid user.')
  const existing = await sql`SELECT 1 FROM follows WHERE follower_id=${v.id} AND following_id=${id} LIMIT 1`
  let following
  if (existing.length) { await sql`DELETE FROM follows WHERE follower_id=${v.id} AND following_id=${id}`; following = false }
  else { await sql`INSERT INTO follows (follower_id,following_id) VALUES (${v.id},${id}) ON CONFLICT DO NOTHING`; following = true }
  res.json({ following })
}))

// ---------- search ----------
app.get('/api/search', h(async (req, res) => {
  const v = await viewer(req)
  const q = clean(req.query.q || '', 120)
  if (!q) return res.json({ users: [], posts: [], jobs: [], companies: [] })
  const like = `%${q}%`
  const [users, postRows, jobRows, companies] = await Promise.all([
    sql`SELECT id, name, headline, location, avatar, cover_photo AS "coverPhoto" FROM users WHERE name ILIKE ${like} OR headline ILIKE ${like} OR location ILIKE ${like} ORDER BY name LIMIT 10`,
    sql`SELECT p.id, p.author_id AS "authorId", p.content, p.image, p.video, p.created_at AS "createdAt", p.updated_at AS "updatedAt", u.name AS "authorName"
        FROM posts p JOIN users u ON u.id=p.author_id WHERE p.content ILIKE ${like} OR u.name ILIKE ${like} ORDER BY p.created_at DESC LIMIT 10`,
    sql`SELECT id, posted_by AS "postedBy", title, company, location, workplace_type AS "workplaceType", employment_type AS "employmentType", experience_level AS "experienceLevel", salary, description, requirements, skills, easy_apply AS "easyApply", created_at AS "createdAt"
        FROM jobs WHERE title ILIKE ${like} OR company ILIKE ${like} OR location ILIKE ${like} OR description ILIKE ${like} ORDER BY created_at DESC LIMIT 10`,
    sql`SELECT id, name, industry, headquarters, description, logo FROM companies
        WHERE name ILIKE ${like} OR industry ILIKE ${like} OR description ILIKE ${like} ORDER BY name LIMIT 10`,
  ])
  const posts = await Promise.all(postRows.map(r => mapPost(r, v?.id || 0)))
  const jobs = await Promise.all(jobRows.map(r => mapJob(r, v?.id || 0)))
  res.json({ users, posts, jobs, companies })
}))

// ---------- errors ----------
app.use((err, _req, res, next) => { void next;
  console.error(err)
  if (err?.message?.includes('Only image files')) return bad(res, err.message)
  if (err?.code === 'LIMIT_FILE_SIZE') return bad(res, 'Image must be 5MB or smaller.')
  const status = Number.isInteger(err?.status) ? err.status : 500
  const message = status < 500 || process.env.NODE_ENV !== 'production'
    ? (err?.message || 'Unexpected server error.')
    : 'Unexpected server error.'
  res.status(status).json({ error: message })
})

export default app
