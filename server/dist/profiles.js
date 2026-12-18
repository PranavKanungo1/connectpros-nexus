import fs from 'node:fs';
import { dataDir, dataFile as runtimeDataFile } from './dataPaths.js';
const file = runtimeDataFile('profiles.json');
fs.mkdirSync(dataDir(), { recursive: true });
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
