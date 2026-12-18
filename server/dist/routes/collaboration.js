import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../auth.js';
import { teams, messages } from '../collaboration.js';
const router = Router();
router.post('/teams', authRequired, (req, res) => {
    const parsed = z.object({ name: z.string().trim().min(3).max(80), description: z.string().trim().min(10).max(1000) }).safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Invalid team data' });
    const team = { id: crypto.randomUUID(), ...parsed.data, ownerId: req.user.id, members: [{ userId: req.user.id, role: 'Owner' }], createdAt: new Date().toISOString() };
    teams.create(team);
    res.status(201).json({ team });
});
router.get('/teams', authRequired, (req, res) => res.json({ teams: teams.all() }));
router.post('/teams/:id/join', authRequired, (req, res) => {
    const id = String(req.params.id), team = teams.find(id);
    if (!team)
        return res.status(404).json({ error: 'Team not found' });
    if (team.members.some(m => m.userId === req.user.id))
        return res.status(409).json({ error: 'Already a team member' });
    team.members.push({ userId: req.user.id, role: 'Member' });
    teams.update(team);
    res.json({ team });
});
router.patch('/teams/:id/members/:userId', authRequired, (req, res) => {
    const team = teams.find(String(req.params.id));
    if (!team)
        return res.status(404).json({ error: 'Team not found' });
    if (team.ownerId !== req.user.id)
        return res.status(403).json({ error: 'Only the team owner can assign roles' });
    const parsed = z.object({ role: z.string().trim().min(2).max(40) }).safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Invalid role' });
    const member = team.members.find(m => m.userId === String(req.params.userId));
    if (!member)
        return res.status(404).json({ error: 'Team member not found' });
    member.role = parsed.data.role;
    teams.update(team);
    res.json({ team });
});
router.get('/conversations/:userId/messages', authRequired, (req, res) => {
    const conversationId = [req.user.id, String(req.params.userId)].sort().join(':');
    res.json({ messages: messages.all().filter(m => m.conversationId === conversationId) });
});
router.post('/conversations/:userId/messages', authRequired, (req, res) => {
    const parsed = z.object({ text: z.string().trim().min(1).max(5000) }).safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Invalid message' });
    const conversationId = [req.user.id, String(req.params.userId)].sort().join(':');
    const message = { id: crypto.randomUUID(), conversationId, senderId: req.user.id, text: parsed.data.text, createdAt: new Date().toISOString() };
    messages.create(message);
    res.status(201).json({ message });
});
export default router;
