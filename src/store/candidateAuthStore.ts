import axios from 'axios'
import { create } from 'zustand'
import type { CandidateUser } from '@/types'
import { isTokenExpired, parseMockJwt } from '@/utils/jwt'
import { STORAGE } from '@/services/storageKeys'

const apiBase = import.meta.env.VITE_API_URL ?? ''

interface CandidateAuthState {
  user: CandidateUser | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (input: {
    name: string
    email: string
    password: string
  }) => Promise<void>
  logout: () => void
  hydrate: () => void
}

function readUserFromStorage(): CandidateUser | null {
  const token = localStorage.getItem(STORAGE.CANDIDATE_TOKEN)
  if (!token || isTokenExpired(token)) return null
  const p = parseMockJwt(token)
  if (!p || p.role !== 'candidate') return null
  return {
    id: p.sub,
    email: p.email ?? '',
    name: p.name ?? 'Candidate',
    role: 'candidate',
  }
}

export const useCandidateAuthStore = create<CandidateAuthState>((set) => ({
  user: null,
  token: null,
  login: async (email, password) => {
    const { data } = await axios.post<{
      token: string
      user: CandidateUser
    }>(`${apiBase}/api/auth/candidate/login`, { email, password })
    localStorage.setItem(STORAGE.CANDIDATE_TOKEN, data.token)
    set({ token: data.token, user: data.user })
  },
  register: async ({ name, email, password }) => {
    const { data } = await axios.post<{
      token: string
      user: CandidateUser
    }>(`${apiBase}/api/auth/candidate/register`, { name, email, password })
    localStorage.setItem(STORAGE.CANDIDATE_TOKEN, data.token)
    set({ token: data.token, user: data.user })
  },
  logout: () => {
    localStorage.removeItem(STORAGE.CANDIDATE_TOKEN)
    set({ token: null, user: null })
  },
  hydrate: () => {
    const token = localStorage.getItem(STORAGE.CANDIDATE_TOKEN)
    const user = readUserFromStorage()
    set({ token: user ? token : null, user })
  },
}))
