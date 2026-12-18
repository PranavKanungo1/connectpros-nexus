import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { users } from '../store.js'
import { authRequired, type AuthRequest } from '../auth.js'

const router = Router()
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  password: z.string().min(8).max(72),
  role: z.enum(['Freelancer', 'Client', 'Student', 'Business']),
})
const loginSchema = z.object({ email: z.email(), password: z.string().min(1) })

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid registration data', details: parsed.error.flatten() })
  if (users.findByEmail(parsed.data.email)) return res.status(409).json({ error: 'An account with this email already exists' })
  const user = {
    id: crypto.randomUUID(),
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    passwordHash: await bcrypt.hash(parsed.data.password, 12),
    role: parsed.data.role,
    createdAt: new Date().toISOString(),
  }
  users.create(user)
  res.status(201).json({ user: publicUser(user), token: tokenFor(user.id) })
})

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid login data' })
  const user = users.findByEmail(parsed.data.email)
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ error: 'Incorrect email or password' })
  }
  res.json({ user: publicUser(user), token: tokenFor(user.id) })
})

router.post('/logout', (_req, res) => res.json({ ok: true }))

router.get('/me', authRequired, (req: AuthRequest, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null })
})

function publicUser(user: { id: string; name: string; email: string; role: string; createdAt: string }) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt }
}

function tokenFor(id: string) {
  return jwt.sign({ sub: id }, process.env.JWT_SECRET || 'development-only-secret', { expiresIn: '7d' })
}

export default router
