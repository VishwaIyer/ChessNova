import axios from 'axios'
import { useAuthStore } from '@/store/authStore'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
})

// Attach the sign-in token to every request.
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// An expired or revoked token signs the user out; the router then shows the sign-in page.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && useAuthStore.getState().token) {
      useAuthStore.getState().signOut()
    }
    return Promise.reject(error)
  }
)

/** A human-readable message for any API error (the backend always sends { code, message }). */
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (data?.fieldErrors) {
    const [field, problem] = Object.entries(data.fieldErrors)[0]
    return `${field}: ${problem}`
  }
  if (data?.message) return data.message
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Check your connection.'
  return fallback
}

export function errorCode(error) {
  return error?.response?.data?.code
}

export default api
