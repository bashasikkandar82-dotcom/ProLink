// Axios REST client for the Express API. Same-origin /api by default; set
// VITE_API_BASE only for a split frontend/backend deployment.
import axios from 'axios'

const baseURL = `${(import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')}/api`

export const client = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000,
})

async function unwrap(request) {
  try {
    const response = await request
    return response.data
  } catch (err) {
    if (!err.response) {
      throw new Error('Cannot reach the server. Please check your connection or server configuration.', { cause: err })
    }
    const status = err.response.status
    const data = err.response.data
    const error = new Error(data?.error || `Request failed (${status}).`, { cause: err })
    error.status = status
    error.data = data
    throw error
  }
}

export const api = {
  get: (path, config) => unwrap(client.get(path, config)),
  post: (path, body, config) => unwrap(client.post(path, body ?? {}, config)),
  patch: (path, body, config) => unwrap(client.patch(path, body ?? {}, config)),
  del: (path, config) => unwrap(client.delete(path, config)),
}
