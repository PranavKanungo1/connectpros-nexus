import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { users } from './store.js'

export interface AuthRequest extends Request {
  user?: ReturnType<typeof users.findById>
}

export function resolveUserFromHeader(header?: string) {
  if (!header?.startsWith('Bearer ')) return null
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET || 'development-only-secret') as { sub: string }
    return users.findById(payload.sub) ?? null
  } catch {
    return null
  }
}

export function authRequired(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required' })
  const user = resolveUserFromHeader(header)
  if (!user) return res.status(401).json({ error: 'Invalid or expired session' })
  req.user = user
  next()
}

export function adminRequired(req: AuthRequest, res: Response, next: NextFunction) {
  authRequired(req,res,()=>{
    const admins=(process.env.ADMIN_EMAILS||'').split(',').map(v=>v.trim().toLowerCase()).filter(Boolean)
    if(!req.user || !admins.includes(req.user.email.toLowerCase())) return res.status(403).json({error:'Administrator access required'})
    next()
  })
}
