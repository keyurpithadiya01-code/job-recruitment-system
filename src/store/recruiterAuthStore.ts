import axios from 'axios'
import { create } from 'zustand'
import type { RecruiterUser } from '@/types'
import { isTokenExpired, parseMockJwt } from '@/utils/jwt'
import { STORAGE } from '@/services/storageKeys'

const apiBase = import.meta.env.VITE_API_URL ?? ''

interface RecruiterAuthState {
  user: RecruiterUser | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (input: {
    name: string
    email: string
    company: string
    password: string
  }) => Promise<void>
  logout: () => void
  hydrate: () => void
}

function readUserFromStorage(): RecruiterUser | null {
  const token = localStorage.getItem(STORAGE.RECRUITER_TOKEN)
  if (!token || isTokenExpired(token)) return null
  const p = parseMockJwt(token)
  if (!p || p.role !== 'recruiter') return null
  return {
    id: p.sub,
    email: p.email ?? '',
    name: p.name ?? 'Recruiter',
    company: p.company ?? 'Company',
    role: 'recruiter',
  }
}

export const useRecruiterAuthStore = create<RecruiterAuthState>((set) => ({
  user: null,
  token: null,
  login: async (email, password) => {
    const { data } = await axios.post<{
      token: string
      user: RecruiterUser
    }>(`${apiBase}/api/auth/recruiter/login`, { email, password })
    localStorage.setItem(STORAGE.RECRUITER_TOKEN, data.token)
    set({ token: data.token, user: data.user })
  },
  register: async ({ name, email, company, password }) => {
    const { data } = await axios.post<{
      token: string
      user: RecruiterUser
    }>(`${apiBase}/api/auth/recruiter/register`, {
      name,
      email,
      company,
      password,
    })
    localStorage.setItem(STORAGE.RECRUITER_TOKEN, data.token)
    set({ token: data.token, user: data.user })
  },
  logout: () => {
    localStorage.removeItem(STORAGE.RECRUITER_TOKEN)
    set({ token: null, user: null })
  },
  hydrate: () => {
    const token = localStorage.getItem(STORAGE.RECRUITER_TOKEN)
    const user = readUserFromStorage()
    set({ token: user ? token : null, user })
  },
}))
