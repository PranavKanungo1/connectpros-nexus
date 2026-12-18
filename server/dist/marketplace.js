import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(here, '..', 'data');
const projectsFile = path.join(dataDir, 'projects.json');
const applicationsFile = path.join(dataDir, 'applications.json');
function ensure(file, seed) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!fs.existsSync(file))
        fs.writeFileSync(file, JSON.stringify(seed, null, 2));
}
ensure(projectsFile, [
    { id: 'seed-fintech', ownerId: 'seed-client', title: 'AI Dashboard for a Fintech Startup', description: 'Design an analytics dashboard for a fintech operations team.', category: 'Product Design', skills: ['Figma', 'SaaS'], budgetMin: 4000, budgetMax: 7000, experience: 'Intermediate', status: 'open', createdAt: new Date().toISOString() },
    { id: 'seed-react', ownerId: 'seed-client', title: 'React Developer for Logistics Platform', description: 'Build responsive workflows for a logistics management platform.', category: 'Development', skills: ['React', 'TypeScript'], budgetMin: 3000, budgetMax: 5000, experience: 'Intermediate', status: 'open', createdAt: new Date().toISOString() },
]);
ensure(applicationsFile, []);
export function readJson(file) {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
}
export function writeJson(file, value) {
    fs.writeFileSync(file, JSON.stringify(value, null, 2));
}
export const projects = {
    all: () => readJson(projectsFile),
    find: (id) => readJson(projectsFile).find(p => p.id === id),
    create: (project) => { const all = projects.all(); all.push(project); writeJson(projectsFile, all); },
    update: (id, update) => { const all = projects.all(); const i = all.findIndex(p => p.id === id); if (i < 0)
        return false; all[i] = { ...all[i], ...update, id: all[i].id, ownerId: all[i].ownerId }; writeJson(projectsFile, all); return true; },
    delete: (id) => { const all = projects.all(); const next = all.filter(p => p.id !== id); if (next.length === all.length)
        return false; writeJson(projectsFile, next); return true; },
};
export const applications = {
    all: () => readJson(applicationsFile),
    create: (application) => { const all = applications.all(); all.push(application); writeJson(applicationsFile, all); },
    updateStatus: (id, status) => {
        const all = applications.all();
        const index = all.findIndex(a => a.id === id);
        if (index < 0)
            return undefined;
        all[index] = { ...all[index], status };
        writeJson(applicationsFile, all);
        return all[index];
    },
};
