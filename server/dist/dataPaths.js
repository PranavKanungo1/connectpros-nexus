import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
export function dataDir() {
    const dir = process.env.VERCEL
        ? path.join(os.tmpdir(), 'connectpros-data')
        : path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'data');
    fs.mkdirSync(dir, { recursive: true });
    return dir;
}
export function dataFile(name) {
    return path.join(dataDir(), name);
}
