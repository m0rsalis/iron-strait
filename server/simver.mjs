// A fingerprint of the rules of the game. Two computers can only play together when theirs are the same.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
export function simver(dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/sim')) { const h = createHash('sha256'); for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) h.update(f + '\n' + fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n')); return h.digest('hex').slice(0, 12); }
