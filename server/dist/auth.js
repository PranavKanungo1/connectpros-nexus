import jwt from 'jsonwebtoken';
import { users } from './store.js';
export function authRequired(req, res, next) {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer '))
        return res.status(401).json({ error: 'Authentication required' });
    try {
        const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET || 'development-only-secret');
        const user = users.findById(payload.sub);
        if (!user)
            return res.status(401).json({ error: 'Invalid session' });
        req.user = user;
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid or expired session' });
    }
}
export function adminRequired(req, res, next) {
    authRequired(req, res, () => {
        const admins = (process.env.ADMIN_EMAILS || '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
        if (!req.user || !admins.includes(req.user.email.toLowerCase()))
            return res.status(403).json({ error: 'Administrator access required' });
        next();
    });
}
