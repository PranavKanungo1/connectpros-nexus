import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '..', 'data', 'profiles.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
if (!fs.existsSync(file))
    fs.writeFileSync(file, '[]');
export const profiles = {
    all: () => JSON.parse(fs.readFileSync(file, 'utf8')),
    find: (userId) => JSON.parse(fs.readFileSync(file, 'utf8')).find((p) => p.userId === userId),
    upsert: (profile) => {
        const all = JSON.parse(fs.readFileSync(file, 'utf8'));
        const i = all.findIndex(p => p.userId === profile.userId);
        if (i >= 0)
            all[i] = profile;
        else
            all.push(profile);
        fs.writeFileSync(file, JSON.stringify(all, null, 2));
    },
};
