import type { CandidateUser, RecruiterUser, UserRole } from '@/types'

const b64 = (obj: object) => btoa(JSON.stringify(obj))

function padBase64(s: string) {
  const m = s.length % 4
  if (m === 0) return s
  return s + '='.repeat(4 - m)
}

const b64decode = (s: string) => {
  try {
    return JSON.parse(atob(padBase64(s))) as {
      sub: string
      role: UserRole
      exp: number
      email?: string
      name?: string
      company?: string
    }
  } catch {
    return null
  }
}

export function createMockJwt(
  user: CandidateUser | RecruiterUser,
  expiresInMs = 1000 * 60 * 60 * 24 * 7,
): string {
  const header = b64({ alg: 'none', typ: 'JWT' })
  const payload = b64({
    sub: user.id,
    role: user.role,
    exp: Date.now() + expiresInMs,
    email: user.email,
    name: user.name,
    company: user.role === 'recruiter' ? user.company : undefined,
  })
  return `${header}.${payload}.mock-signature`
}

export function parseMockJwt(token: string | null): {
  sub: string
  role: UserRole
  exp: number
  email?: string
  name?: string
  company?: string
} | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length < 2) return null
  return b64decode(parts[1])
}

export function isTokenExpired(token: string | null): boolean {
  const p = parseMockJwt(token)
  if (!p) return true
  return p.exp < Date.now()
}
