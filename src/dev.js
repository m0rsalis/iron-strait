// Developer scene: /?dev&map=0&q=high&min=3 runs AI against AI from minute `min` and exposes everything on window.
import { World } from './sim/world.js';
import { AI } from './sim/ai.js';
import { MAPS } from './sim/map.js';
import { DT, BUILDINGS } from './sim/data.js';
import { Engine, QUALITY } from './render/engine.js';
import { bench } from './bench.js';
import { loadAssets } from './render/assets.js';
export async function dev(q) {
  const mi = +(q.get('map') || 0), quality = { ...QUALITY[q.get('q') || 'high'] };
  const world = new World({ map: MAPS[mi], seed: 7, credits: 10000, players: [{ faction: 0, color: 0, level: 2, team: 0, name: 'A' }, { faction: 1, color: 1, level: 2, team: 1, name: 'B' }] });
  world.players.forEach((p) => { if (!p.ai) new AI(world, p); });
  const T = +(q.get('min') || 0) * 60 / DT; for (let i = 0; i < T; i++) { world.step(); world.events.length = 0; }
  if (q.has('zoo')) { // every unit of both sides in two rows on the flattest ground
    const T = ['rifle', 'at', 'aa', 'eng', 'spec', 'truck', 'jeep', 'ifv', 'tank', 'spaa', 'arty', 'mlrs', 'mcv', 'heli']; const st = world.map.starts[2] || world.map.starts[0]; let x = 0; const kill = [...world.units]; for (const u of kill) { u.x = -280; }
    for (const [i, t] of T.entries()) { const inf = i < 5; for (const f of [0, 1]) { const a = (inf ? i * 3 - 24 : (i - 5) * 8.5 - 27), b = (inf ? 14 : 0) + f * (inf ? 5 : -13); const u = world.addUnit(t, f, st.x + a * .707 + b * .707, st.z - a * .707 + b * .707); u.hd = .3; } } world.zoo = st; }
  if (q.has('town')) { // every building of one side laid out for inspection
    const st = world.map.starts[2] || world.map.starts[0], f = +(q.get('town') || 0); for (const u of [...world.units]) u.x = -280; const B = ['hq', 'power', 'depot', 'barracks', 'factory', 'radar', 'airfield', 'repair', 'tech', 'silo', 'bunker', 'atgun', 'sam', 'oil', 'house', 'house2', 'barn', 'church']; let i = 0; for (const t of B) { const gx = i % 5, gy = (i / 5) | 0; const id = 90000 + i; const x = st.x - 44 + gx * 23, z = st.z - 40 + gy * 22; const like = world.blds.find((b) => b.p === f); const e = Object.assign(Object.create(Object.getPrototypeOf(like)), like, { id, type: t, d: BUILDINGS[t], x, z, y: like.y, build: 1, hp: 1, mhp: 1, tur: .4, ptur: .4 }); world.blds.push(e); i++; } world.zoo = st; }
  const eng = new Engine(document.getElementById('view')); const theme = MAPS[mi].theme; const as = await loadAssets(theme, () => {});
  eng.build(world, as, theme, quality); const s = world.blds.find((b) => b.p === 0) || { x: 0, z: 0 }; eng.look2(s.x, s.z, true); if (world.zoo) eng.look2(world.zoo.x, world.zoo.z, true);
  const D = window.D = { world, eng, run: q.has('run'), pid: -1, err: null, ms: 0 }; let last = performance.now(), acc = 0;
  const loop = (t) => { requestAnimationFrame(loop); const dt = Math.min(.1, (t - last) / 1000); last = t; if (D.err) return; try { if (D.run) { acc += dt; while (acc >= DT) { world.step(); for (const e of world.events) eng.event(e); world.events.length = 0; acc -= DT; } } const a = performance.now(); eng.render(dt, acc / DT, D.pid); D.ms = performance.now() - a; } catch (e) { D.err = e.stack; console.error(e); } }; requestAnimationFrame(loop);
}
window.bench = (n, l = '') => l + ' ' + bench(window.D.eng, window.D.pid, n);
