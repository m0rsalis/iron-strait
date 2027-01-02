// The referee: asks the account service for single-player matches somebody has sent in, plays each again and reports what came out. One at a time, and in
// a process of its own that has no way to the outside; see deploy/server/iron-strait-referee.service.
//   node accounts/referee.mjs /run/iron-strait-accounts/game.sock /srv/iron-strait/releases
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { simver } from '../server/simver.mjs';
const REPLAY = path.join(path.dirname(fileURLToPath(import.meta.url)), 'replay.mjs'), sleep = (t) => new Promise((r) => { setTimeout(r, t); });
export class Referee {
  // o: { rest: ms between questions when there is nothing to do, wait: ms a match may take }
  constructor(sock, dir, o = {}) { this.sock = sock; this.dir = dir; this.o = { rest: 2000, wait: 1500000 /* half an hour with eight armies is 35000 steps, and all that in the time nobody else needs */, ...o }; this.known = new Map(); }
  ask(path, m) { return new Promise((ok, no) => { const q = http.request({ socketPath: this.sock, path, method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(10000) }, (r) => { const l = []; r.on('data', (d) => l.push(d)); r.on('error', no); r.on('end', () => { try { if (r.statusCode !== 200) throw new Error('answer ' + r.statusCode); ok(JSON.parse(Buffer.concat(l))); } catch (e) { no(e); } }); }); q.on('error', no); q.end(JSON.stringify(m)); }); }
  // the release with the rules a match was played with; the last few are still there
  release(sim) { for (const d of fs.readdirSync(this.dir)) { if (!this.known.has(d)) try { this.known.set(d, simver(path.join(this.dir, d, 'src/sim'))); } catch { continue; /* not a release, or one that is just arriving */ } if (this.known.get(d) === sim && fs.existsSync(path.join(this.dir, d))) return path.join(this.dir, d); } return null; }
  play(j) {
    const root = this.release(j.sim); if (!root) return Promise.resolve({ no: 'version' });
    return new Promise((ok) => { const c = this.child = spawn(process.execPath, ['--max-old-space-size=400', REPLAY, root, String(j.most), String(j.seed)], { stdio: ['pipe', 'pipe', 'ignore'], env: {}, timeout: this.o.wait, killSignal: 'SIGKILL' }); let s = ''; c.stdout.on('data', (d) => { if (s.length < 1e5) s += d; }); c.stdin.on('error', () => {}); c.on('error', () => ok({ no: 'failed' })); c.on('close', () => { this.child = null; try { ok(JSON.parse(s)); } catch { ok({ no: 'failed' }); } }); c.stdin.end(Buffer.from(j.data, 'base64')); });
  }
  // true: there was one
  async once() { const { job } = await this.ask('/job', {}); if (!job) return false; const v = await this.play(job); if (this.shut) return false; await this.ask('/verdict', { id: job.id, ...v }); if (v.no) console.log(`${job.id}: ${v.no}`); return true; }
  async run() { while (!this.shut) { let some = false; try { some = await this.once(); this.bad = false; } catch (e) { if (!this.bad) console.error('accounts:', e.message); this.bad = true; } if (!some && !this.shut) await sleep(this.o.rest); } }
  stop() { this.shut = true; this.child?.kill('SIGKILL'); }
}
if (process.argv[1] === fileURLToPath(import.meta.url) || fs.realpathSync(process.argv[1] || '/') === fs.realpathSync(fileURLToPath(import.meta.url))) { const [sock, dir] = process.argv.slice(2); if (!path.isAbsolute(sock || '') || !path.isAbsolute(dir || '')) { console.error('usage: node accounts/referee.mjs <game.sock> <folder with the releases>'); process.exit(1); } const r = new Referee(sock, dir); process.on('SIGTERM', () => { r.stop(); process.exit(0); }); console.log('The referee is ready.'); r.run(); }
