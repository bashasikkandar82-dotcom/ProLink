import process from 'node:process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import app from './app.js'

const PORT = Number(process.env.PORT || 5000)
const serverDir = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(serverDir, '..', 'dist')

const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: true, credentials: true },
  path: '/socket.io',
})

// The Express app is shared with the Vercel handler, so realtime is attached
// only here. REST routes keep working without a socket connection.
app.set('io', io)
app.set('onlineUsers', [])

const socketsByUser = new Map()
function publishPresence() {
  const ids = [...socketsByUser.keys()]
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id > 0)
    .sort((a, b) => a - b)
  app.set('onlineUsers', ids)
  io.emit('presence', { onlineUserIds: ids })
}

io.on('connection', (socket) => {
  const rawId = socket.handshake.query.userId || socket.handshake.headers['x-user-id']
  const userId = Number(rawId)
  if (!Number.isInteger(userId) || userId <= 0) return

  socket.join(`user:${userId}`)
  if (!socketsByUser.has(userId)) socketsByUser.set(userId, new Set())
  socketsByUser.get(userId).add(socket.id)
  publishPresence()

  socket.on('disconnect', () => {
    const sockets = socketsByUser.get(userId)
    if (!sockets) return
    sockets.delete(socket.id)
    if (sockets.size === 0) socketsByUser.delete(userId)
    publishPresence()
  })
})

// Serve the built Vite app from the same origin when running `npm start`.
// Vite handles the UI during `npm run dev`; both use the same /api backend.
app.use(express.static(distDir))
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next()
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) next()
  })
})

httpServer.listen(PORT, () => {
  console.log(`ProLink server running at http://localhost:${PORT}`)
})
