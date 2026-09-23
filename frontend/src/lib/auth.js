import api from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { disconnectRealtime } from '@/lib/realtime'

export async function login(email, password) {
  const { data } = await api.post('/auth/login', { email, password })
  useAuthStore.getState().signIn(data)
  return data.user
}

export async function refreshMe() {
  const { data } = await api.get('/auth/me')
  useAuthStore.getState().setUser(data)
  return data
}

export async function changePassword(currentPassword, newPassword) {
  const { data } = await api.post('/auth/change-password', { currentPassword, newPassword })
  useAuthStore.getState().setUser(data)
  return data
}

export function logout() {
  disconnectRealtime()
  useAuthStore.getState().signOut()
}
