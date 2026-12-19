import { io } from 'socket.io-client'

const baseURL = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '') || undefined

let socket = null

export function connectSocket(userId, handlers = {}) {
  const id = Number(userId)
  if (!Number.isInteger(id) || id <= 0) return null
  if (socket && socket.userId === id) return socket

  disconnectSocket()
  socket = io(baseURL, {
    path: '/socket.io',
    query: { userId: String(id) },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  })
  socket.userId = id

  if (handlers.notification) socket.on('notification', handlers.notification)
  if (handlers.message) socket.on('message', handlers.message)
  if (handlers.presence) socket.on('presence', handlers.presence)
  if (handlers.conversationDeleted) socket.on('conversation:deleted', handlers.conversationDeleted)

  return socket
}

export function disconnectSocket() {
  if (!socket) return
  socket.removeAllListeners()
  socket.disconnect()
  socket = null
}
