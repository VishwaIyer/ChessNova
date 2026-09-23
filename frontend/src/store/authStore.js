import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Who is signed in. The token and user are kept in localStorage so a page refresh keeps you signed in
 * until the token expires; the user is refreshed from the server on start-up.
 */
export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      expiresAt: null,
      user: null,
      signIn: ({ token, expiresAt, user }) => set({ token, expiresAt, user }),
      setUser: (user) => set({ user }),
      signOut: () => set({ token: null, expiresAt: null, user: null }),
    }),
    { name: 'chessnova-auth' }
  )
)

export const isAdmin = (user) => user?.role === 'ADMIN'
export const isStudent = (user) => user?.role === 'STUDENT'
