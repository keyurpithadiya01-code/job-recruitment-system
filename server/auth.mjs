import bcrypt from 'bcryptjs'

export function b64(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64')
}

export function parsePayload(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length < 2) return null
  try {
    return JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'))
  } catch {
    try {
      return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
    } catch {
      return null
    }
  }
}

export function signToken(userDoc) {
  const u = userDoc
  const header = b64({ alg: 'none', typ: 'JWT' })
  const payload = b64({
    sub: u._id.toString(),
    role: u.role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    email: u.email,
    name: u.name,
    company: u.role === 'recruiter' ? u.company : undefined,
  })
  return `${header}.${payload}.mock-signature`
}

export function authMiddleware(requiredRole) {
  return (req, res, next) => {
    const h = req.headers.authorization
    if (!h?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' })
    }
    const token = h.slice(7)
    const p = parsePayload(token)
    if (!p || !p.sub || !p.role || !p.exp) {
      return res.status(401).json({ error: 'Invalid token' })
    }
    if (p.exp < Date.now()) {
      return res.status(401).json({ error: 'Token expired' })
    }
    if (requiredRole && p.role !== requiredRole) {
      return res.status(403).json({ error: 'Forbidden' })
    }
    req.auth = p
    next()
  }
}

export async function hashPassword(plain) {
  return bcrypt.hash(plain, 10)
}

export async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash)
}
