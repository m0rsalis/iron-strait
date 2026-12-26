// Puts the release notes together:  node deploy/notes.mjs <folder with notes/> <version> <commit> <notes.json for the game> [<notes.md for GitHub>]
// A note belongs to the first release that contains its file, so nobody has to know a number before the merge (see notes/README.md). The history is
// that of the folder, or of the repository in HISTORY.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
export const VERSION = /^v(\d+)\.(\d+)$/;
const num = (v) => { const m = VERSION.exec(v); return m ? m[1] * 1e6 + +m[2] : Infinity; };
export function read(s, name) {
  const l = s.replace(/\r/g, '').split('\n').map((x) => x.trimEnd()).filter(Boolean), title = /^# (\S.{0,79})$/.exec(l[0] || '')?.[1], items = l.slice(1).map((x) => /^- (\S.{0,299})$/.exec(x)?.[1]);
  if (!title || !items.length || items.includes(undefined)) throw new Error(`notes/${name}: a note is one line "# Title" and then lines "- What has changed", see notes/README.md`); return { title, items };
}
export function gather(dir, version, commit, repo = dir) {
  const git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), at = path.join(dir, 'notes'), day = (c) => git('log', '-1', '--format=%cs', c), by = new Map();
  if (git('rev-parse', '--is-shallow-repository') !== 'false') throw new Error('The history of the repository is needed to tell which release a note belongs to. Fetch all of it, with the tags.');
  const tags = git('tag', '--merged', commit).split('\n').filter((t) => VERSION.test(t) && t !== version).sort((a, b) => num(a) - num(b)); // the releases before this one
  const first = (f) => { const c = git('log', '--no-renames', '--format=%H', commit, '--', 'notes/' + f).split('\n').pop(); if (!c) return version; const has = new Set(git('tag', '--contains', c).split('\n')); return tags.find((t) => has.has(t)) || version; };
  for (const f of (fs.existsSync(at) ? fs.readdirSync(at) : [] /* a commit from before the notes */).filter((f) => f.endsWith('.md') && f !== 'README.md').sort()) { const own = f.slice(0, -3), v = VERSION.test(own) ? own : first(f), n = read(fs.readFileSync(path.join(at, f), 'utf8'), f); if (v !== version && !tags.includes(v)) throw new Error(`notes/${f}: there is no release ${v} before this one`); by.set(v, [...by.get(v) || [], n]); }
  if (!by.has(version)) by.set(version, [{ title: 'Repairs', items: ['Small repairs and changes behind the scenes.'] }]);
  return [...by].sort((a, b) => num(b[0]) - num(a[0])).map(([v, notes]) => ({ version: v, day: day(v === version ? commit : v), notes }));
}
export const markdown = (r) => r.notes.map((n) => `## ${n.title}\n${n.items.map((i) => '- ' + i).join('\n')}\n`).join('\n');
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dir, version, commit, json, md] = process.argv.slice(2); if (!json) { console.error('usage: node notes.mjs <source> <version> <commit> <notes.json> [<notes.md>]'); process.exit(1); }
  try { const l = gather(dir, version, commit, process.env.HISTORY || dir); fs.writeFileSync(json, JSON.stringify(l)); if (md) fs.writeFileSync(md, markdown(l.find((r) => r.version === version))); } catch (e) { console.error(e.message); process.exit(1); }
}
