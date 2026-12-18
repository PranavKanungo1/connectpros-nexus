import { Router } from 'express';
import { adminRequired } from '../auth.js';
import { users } from '../store.js';
import { projects, applications } from '../marketplace.js';
const router = Router();
router.get('/admin/stats', adminRequired, (_req, res) => res.json({
    users: users.all().length,
    projects: projects.all().length,
    applications: applications.all().length,
    note: 'Counts from local development data',
}));
router.get('/admin/users', adminRequired, (_req, res) => res.json({ users: users.all().map(({ passwordHash, ...u }) => u) }));
export default router;
