import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../auth.js';
import { profiles } from '../profiles.js';
const router = Router();
const profileSchema = z.object({
    title: z.string().trim().min(2).max(120),
    bio: z.string().trim().min(20).max(3000),
    skills: z.array(z.string().trim().min(1)).max(30),
    hourlyRate: z.number().nonnegative(),
    experience: z.enum(['Entry', 'Intermediate', 'Expert']),
    availability: z.enum(['Available', 'Limited', 'Unavailable']),
    expertise: z.array(z.string()).optional(),
    city: z.string().trim().max(120).optional(),
    area: z.string().trim().max(120).optional(),
    radius: z.number().min(5).max(50).optional(),
    portfolioUrl: z.string().url().or(z.literal('')).optional(),
    experienceText: z.string().trim().max(3000).optional(),
});
router.get('/profiles/me', authRequired, (req, res) => res.json({ profile: profiles.find(req.user.id) || null }));
router.put('/profiles/me', authRequired, (req, res) => {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Invalid profile data', details: parsed.error.flatten() });
    const profile = { ...parsed.data, userId: req.user.id, updatedAt: new Date().toISOString() };
    profiles.upsert(profile);
    res.json({ profile });
});
router.get('/freelancers', (req, res) => {
    let result = profiles.all();
    const skill = req.query.skill ? String(req.query.skill).toLowerCase() : '';
    const experience = req.query.experience ? String(req.query.experience) : '';
    const maxRate = req.query.maxRate ? Number(req.query.maxRate) : Infinity;
    if (skill)
        result = result.filter(p => p.skills.some(s => s.toLowerCase().includes(skill)));
    if (experience)
        result = result.filter(p => p.experience === experience);
    result = result.filter(p => p.hourlyRate <= maxRate);
    res.json({ freelancers: result });
});
router.get('/profiles/:userId', (req, res) => {
    const profile = profiles.find(String(req.params.userId));
    if (!profile)
        return res.status(404).json({ error: 'Profile not found' });
    res.json({ profile });
});
export default router;
