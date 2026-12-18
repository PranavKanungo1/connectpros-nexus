import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../auth.js';
import { applications, projects } from '../marketplace.js';
const router = Router();
const projectSchema = z.object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(20).max(5000),
    category: z.string().trim().min(2).max(80),
    skills: z.array(z.string().trim().min(1)).max(20),
    budgetMin: z.number().nonnegative(),
    budgetMax: z.number().positive(),
    experience: z.enum(['Entry', 'Intermediate', 'Expert']),
    status: z.enum(['draft', 'open', 'closed']).default('open'),
});
router.get('/projects', (req, res) => {
    const { search, category, skill, experience, minBudget, maxBudget } = req.query;
    let result = projects.all();
    if (search)
        result = result.filter(p => `${p.title} ${p.description}`.toLowerCase().includes(String(search).toLowerCase()));
    if (category)
        result = result.filter(p => p.category.toLowerCase() === String(category).toLowerCase());
    if (skill)
        result = result.filter(p => p.skills.some(s => s.toLowerCase().includes(String(skill).toLowerCase())));
    if (experience)
        result = result.filter(p => p.experience === experience);
    if (minBudget)
        result = result.filter(p => p.budgetMax >= Number(minBudget));
    if (maxBudget)
        result = result.filter(p => p.budgetMin <= Number(maxBudget));
    res.json({ projects: result });
});
router.get('/projects/:id', (req, res) => {
    const project = projects.find(String(req.params.id));
    if (!project)
        return res.status(404).json({ error: 'Project not found' });
    res.json({ project });
});
router.post('/projects', authRequired, (req, res) => {
    const parsed = projectSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Invalid project data', details: parsed.error.flatten() });
    if (parsed.data.budgetMax < parsed.data.budgetMin)
        return res.status(400).json({ error: 'Maximum budget cannot be below minimum budget' });
    const project = { id: crypto.randomUUID(), ownerId: req.user.id, ...parsed.data, createdAt: new Date().toISOString() };
    projects.create(project);
    res.status(201).json({ project });
});
router.patch('/projects/:id', authRequired, (req, res) => {
    const projectId = String(req.params.id);
    const project = projects.find(projectId);
    if (!project)
        return res.status(404).json({ error: 'Project not found' });
    if (project.ownerId !== req.user.id)
        return res.status(403).json({ error: 'You do not own this project' });
    const parsed = projectSchema.partial().safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Invalid project data', details: parsed.error.flatten() });
    projects.update(project.id, parsed.data);
    res.json({ project: projects.find(project.id) });
});
router.delete('/projects/:id', authRequired, (req, res) => {
    const projectId = String(req.params.id);
    const project = projects.find(projectId);
    if (!project)
        return res.status(404).json({ error: 'Project not found' });
    if (project.ownerId !== req.user.id)
        return res.status(403).json({ error: 'You do not own this project' });
    projects.delete(project.id);
    res.status(204).send();
});
router.post('/projects/:id/applications', authRequired, (req, res) => {
    const projectId = String(req.params.id);
    if (!projects.find(projectId))
        return res.status(404).json({ error: 'Project not found' });
    const parsed = z.object({ proposal: z.string().trim().min(20).max(5000) }).safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Proposal must be at least 20 characters' });
    if (applications.all().some(a => a.projectId === projectId && a.applicantId === req.user.id))
        return res.status(409).json({ error: 'You already applied to this project' });
    const application = { id: crypto.randomUUID(), projectId, applicantId: req.user.id, proposal: parsed.data.proposal, status: 'submitted', createdAt: new Date().toISOString() };
    applications.create(application);
    res.status(201).json({ application });
});
router.get('/applications/mine', authRequired, (req, res) => {
    res.json({ applications: applications.all().filter(a => a.applicantId === req.user.id) });
});
router.get('/projects/:id/applications', authRequired, (req, res) => {
    const projectId = String(req.params.id);
    const project = projects.find(projectId);
    if (!project)
        return res.status(404).json({ error: 'Project not found' });
    if (project.ownerId !== req.user.id)
        return res.status(403).json({ error: 'You do not own this project' });
    res.json({ applications: applications.all().filter(a => a.projectId === projectId) });
});
router.patch('/applications/:id/status', authRequired, (req, res) => {
    const applicationId = String(req.params.id);
    const application = applications.all().find(a => a.id === applicationId);
    if (!application)
        return res.status(404).json({ error: 'Application not found' });
    const project = projects.find(application.projectId);
    if (!project || project.ownerId !== req.user.id)
        return res.status(403).json({ error: 'Only the project owner can update this application' });
    const parsed = z.object({ status: z.enum(['submitted', 'shortlisted', 'accepted', 'rejected']) }).safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Invalid application status' });
    const updated = applications.updateStatus(applicationId, parsed.data.status);
    res.json({ application: updated });
});
export default router;
