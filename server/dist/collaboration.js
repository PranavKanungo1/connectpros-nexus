import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(here, '..', 'data');
const teamsFile = path.join(dataDir, 'teams.json');
const messagesFile = path.join(dataDir, 'messages.json');
fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(teamsFile))
    fs.writeFileSync(teamsFile, '[]');
if (!fs.existsSync(messagesFile))
    fs.writeFileSync(messagesFile, '[]');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));
export const teams = {
    all: () => read(teamsFile),
    find: (id) => read(teamsFile).find(t => t.id === id),
    create: (team) => { const all = teams.all(); all.push(team); write(teamsFile, all); },
    update: (team) => { const all = teams.all(); const i = all.findIndex(t => t.id === team.id); if (i < 0)
        return false; all[i] = team; write(teamsFile, all); return true; },
};
export const messages = {
    all: () => read(messagesFile),
    create: (message) => { const all = messages.all(); all.push(message); write(messagesFile, all); },
};
