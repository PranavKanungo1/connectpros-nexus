import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../auth.js';
import { projects } from '../marketplace.js';
import { profiles } from '../profiles.js';
const router = Router();
async function gemini(prompt) {
    const key = process.env.GEMINI_API_KEY;
    if (!key)
        return null;
    const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!response.ok)
        return { error: `AI provider returned ${response.status}` };
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || { error: 'AI provider returned no text' };
}
router.post('/ai/generate', authRequired, async (req, res) => {
    const parsed = z.object({ prompt: z.string().trim().min(10).max(12000) }).safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Prompt must contain at least 10 characters' });
    const text = await gemini(parsed.data.prompt);
    if (text === null)
        return res.status(503).json({ error: 'AI provider is not configured', required: ['GEMINI_API_KEY'] });
    if (typeof text === 'object' && 'error' in text)
        return res.status(502).json(text);
    res.json({ text });
});
router.get('/ai/project-matches', authRequired, (req, res) => {
    const profile = profiles.find(req.user.id);
    const skills = (profile?.skills || []).map(s => s.toLowerCase());
    const matches = projects.all().filter(p => p.status === 'open').map(p => {
        const overlap = p.skills.filter(s => skills.includes(s.toLowerCase())).length;
        const score = Math.min(99, 40 + overlap * 20 + (profile ? 10 : 0));
        return { ...p, matchScore: score };
    }).sort((a, b) => b.matchScore - a.matchScore);
    res.json({ matches, mode: 'rule-based profile skill overlap' });
});
router.get('/ai/talent-matches/:projectId', authRequired, (req, res) => {
    const project = projects.find(String(req.params.projectId));
    if (!project)
        return res.status(404).json({ error: 'Project not found' });
    const matches = profiles.all().map(p => ({
        ...p,
        matchScore: Math.min(99, p.skills.filter(s => project.skills.some(ps => ps.toLowerCase() === s.toLowerCase())).length * 25 + 40),
    })).sort((a, b) => b.matchScore - a.matchScore);
    res.json({ matches, mode: 'rule-based project skill overlap' });
});
export default router;
