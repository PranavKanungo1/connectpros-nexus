import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(here, '..', 'data', 'users.json');
function readUsers() {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    if (!fs.existsSync(dataFile))
        fs.writeFileSync(dataFile, '[]');
    return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}
function writeUsers(users) {
    fs.writeFileSync(dataFile, JSON.stringify(users, null, 2));
}
export const users = {
    all: readUsers,
    findByEmail: (email) => readUsers().find(u => u.email.toLowerCase() === email.toLowerCase()),
    findById: (id) => readUsers().find(u => u.id === id),
    create: (user) => {
        const all = readUsers();
        all.push(user);
        writeUsers(all);
    },
};
