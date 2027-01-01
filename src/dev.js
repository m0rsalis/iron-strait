// Developer scene: /?dev&map=0&q=high&min=3 runs AI against AI from minute `min` and exposes everything on window.
import { World } from './sim/world.js';
import { AI } from './sim/ai.js';
import { MAPS } from './sim/map.js';
import { DT, BUILDINGS } from './sim/data.js';
import { Engine, QUALITY } from './render/engine.js';
import { bench } from './bench.js';
import { loadAssets, loadNorth, unpack } from './render/assets.js';
export async function dev(q) {
  const mi = +(q.get('map') || 0), quality = { ...QUALITY[q.get('q') || 'high'] };
  const world = new World({ map: MAPS[mi], seed: 7, credits: 10000, players: [{ faction: 0, color: 0, level: 2, team: 0, name: 'A' }, { faction: 1, color: 1, level: 2, team: 1, name: 'B' }] });
  world.players.forEach((p) => { if (!p.ai) new AI(world, p); });
  const T = +(q.get('min') || 0) * 60 / DT; for (let i = 0; i < T; i++) { world.step(); world.events.length = 0; }
  if (q.has('zoo')) { // every unit of both sides in two rows on the flattest ground
    const T = ['rifle', 'mgun', 'at', 'aa', 'eng', 'mortar', 'flame', 'spec', 'truck', 'jeep', 'apc', 'ifv', 'tank', 'heavy', 'td', 'spaa', 'arty', 'mlrs', 'mcv', 'heli', 'lift']; const st = world.map.starts[2] || world.map.starts[0]; let x = 0; const kill = [...world.units]; for (const u of kill) { u.x = -280; }
    for (const [i, t] of T.entries()) { const inf = i < 8; for (const f of [0, 1]) { const a = (inf ? i * 3 - 24 : (i - 8) * 8.5 - 48), b = (inf ? 14 : 0) + f * (inf ? 5 : -13); const u = world.addUnit(t, f, st.x + a * .707 + b * .707, st.z - a * .707 + b * .707); u.hd = .3; } } world.zoo = st; }
  if (q.has('town')) { // every building of one side laid out for inspection
    const st = world.map.starts[2] || world.map.starts[0], f = +(q.get('town') || 0); for (const u of [...world.units]) u.x = -280; const B = ['hq', 'power', 'depot', 'barracks', 'factory', 'radar', 'airfield', 'repair', 'tech', 'silo', 'bunker', 'atgun', 'sam', 'hospital', 'fuel', 'tower', 'howpit', 'vulcan', 'gunfort', 'tankpit', 'teeth', 'mines', 'oil', 'house', 'house2', 'barn', 'church']; let i = 0; for (const t of B) { const gx = i % 5, gy = (i / 5) | 0; const id = 90000 + i; const x = st.x - 44 + gx * 23, z = st.z - 40 + gy * 22; const like = world.blds.find((b) => b.p === f); const e = Object.assign(Object.create(Object.getPrototypeOf(like)), like, { id, type: t, d: BUILDINGS[t], x, z, y: like.y, build: 1, hp: 1, mhp: 1, tur: .4, ptur: .4 }); world.blds.push(e); i++; } world.zoo = st; }
  const eng = new Engine(document.getElementById('view')); const theme = MAPS[mi].theme; const as = await unpack(eng.r, await loadAssets(theme, () => {})); await loadNorth(as);
  eng.build(world, as, theme, quality); const s = world.blds.find((b) => b.p === 0) || { x: 0, z: 0 }; eng.look2(s.x, s.z, true); if (world.zoo) eng.look2(world.zoo.x, world.zoo.z, true);
  const D = window.D = { world, eng, run: q.has('run'), pid: -1, err: null, ms: 0 }; let last = performance.now(), acc = 0;
  const loop = (t) => { requestAnimationFrame(loop); const dt = Math.min(.1, (t - last) / 1000); last = t; if (D.err) return; try { if (D.run) { acc += dt; while (acc >= DT) { world.step(); for (const e of world.events) eng.event(e); world.events.length = 0; acc -= DT; } } const a = performance.now(); eng.render(dt, acc / DT, D.pid); D.ms = performance.now() - a; } catch (e) { D.err = e.stack; console.error(e); } }; requestAnimationFrame(loop);
}
window.bench = (n, l = '') => l + ' ' + bench(window.D.eng, window.D.pid, n);
// Posts exact pixels of the canvas to a local receiver: shot(name, x, y, w, h, scale). Renders a few frames first so the image settles.
window.shot = async (name, x = 0, y = 0, w = 1400, h = 900, sc = 1, n = 24) => { const e = window.D.eng; for (let i = 0; i < n; i++) e.render(1 / 60, 0, window.D.pid); const c = e.r.domElement, k = c.width / innerWidth, o = new OffscreenCanvas(w, h), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, x * k, y * k, w / sc * k, h / sc * k, 0, 0, w, h); const b = await o.convertToBlob({ type: 'image/jpeg', quality: .93 }); await fetch('http://127.0.0.1:5199/' + name, { method: 'POST', body: b }); return b.size; };
window.ready = async () => { for (let i = 0; i < 100 && !(window.D && window.D.eng.out && window.D.eng.frame > 4); i++) await new Promise((r) => setTimeout(r, 200)); await new Promise((r) => setTimeout(r, 800)); };
window.tune = (o) => { const e = window.D.eng, L = e.look, F = e.out.fin.uniforms; Object.assign(L, o); e.scene.environmentIntensity = L.env; e.sun.intensity = L.int; e.sun.color.set(L.col); for (const [k, u] of [['exp', 'exp_'], ['con', 'con'], ['toe', 'toe'], ['sat', 'sat'], ['clar', 'clar'], ['bloom', 'bloom']]) if (L[k] != null) F[u].value = L[k]; for (const k of ['lift', 'shad', 'high']) if (L[k]) F[k].value.set(...L[k]); };
// Plays the match for `sec` seconds at a fixed 60 frames per second, whatever the real speed; on(i) runs after every frame.
window.play = (sec, on) => { const { world, eng, pid } = window.D; for (let i = 0; i < sec * 60; i++) { if (i % 3 === 0) { world.step(); for (const e of world.events) eng.event(e); world.events.length = 0; } eng.render(1 / 60, (i % 3 + 1) / 3, pid); on?.(i); } };
// Copies pieces of the running picture into one contact sheet: strip(name, cols, w, h) returns { add(x, y), send() }.
window.strip = (name, cols, w, h) => { const l = [], c = window.D.eng.r.domElement; return { add: (x, y, sc = 1) => { const o = new OffscreenCanvas(w, h), k = c.width / innerWidth; o.getContext('2d').drawImage(c, (x - w / sc / 2) * k, (y - h / sc / 2) * k, w / sc * k, h / sc * k, 0, 0, w, h); l.push(o); }, send: async () => { const o = new OffscreenCanvas(cols * w, Math.ceil(l.length / cols) * h), g = o.getContext('2d'); l.forEach((q, i) => g.drawImage(q, i % cols * w, Math.floor(i / cols) * h)); const b = await o.convertToBlob({ type: 'image/jpeg', quality: .93 }); await fetch('http://127.0.0.1:5199/' + name, { method: 'POST', body: b }); return l.length; } }; };
// Eight vehicles drive across open ground at x, z; pictures of the given frames follow the first one (later the truck).
window.convoy = async (name, X = -150, Z = -150, dist = 80, frames = [60, 110, 170, 240], w0 = 900, h0 = 560, sc = 1) => {
  const w = window.D.world, e = window.D.eng; for (const p of w.players) p.ai = null; for (const u of window.us || []) if (!u.dead) { w.kill(u, null); } w.step(); w.events.length = 0; e.look2(X, Z, true); e.dist = e.tdist = dist;
  window.us = ['tank', 'tank', 'ifv', 'ifv', 'truck', 'jeep', 'arty', 'spaa'].map((t, i) => { const u = w.addUnit(t, 0, X - 32 - ((i / 4) | 0) * 9, Z - 12 + (i % 4) * 7); u.hd = u.phd = 1.57; return u; }); window.play(.5); w.command(0, window.us.map((u) => u.id), { t: 'move', x: X + 30, z: Z });
  const st = window.strip(name, 2, w0, h0); window.play(Math.max(...frames) / 60 + .05, (i) => { if (frames.includes(i)) { const s = e.ents.state(window.us[i < 140 ? 0 : 4]), p = e.project(s.x, s.y + 1, s.z); st.add(p.x, p.y, sc); } }); await st.send(); return window.D.err;
};
// A small battle at x, z: two lines of armour and infantry, five seconds in. Good for looking at fire, smoke and wrecks.
window.battle = (X, Z, sec = 5) => { const w = window.D.world, e = window.D.eng; for (const p of w.players) p.ai = null; e.look2(X, Z, true); for (const f of [0, 1]) for (let i = 0; i < 16; i++) { const t = ['tank', 'tank', 'ifv', 'jeep', 'rifle', 'rifle', 'at', 'tank'][i % 8], c = w.freeNear(X + (f ? 17 : -17) + (f ? 6 : -6) * (i >> 3), Z - 21 + (i % 8) * 6, t); const u = w.addUnit(t, f, c.x, c.z); u.hd = u.phd = f ? -1.57 : 1.57; } window.play(sec); };
// Alternating A/B timing: other programs make single readings drift, so each round measures both states and the median difference counts.
window.ab = (off, on, rounds = 7, n = 8) => { const b = () => bench(window.D.eng, window.D.pid, n), md = (a) => a.sort((x, y) => x - y)[a.length >> 1], A = [], F = []; for (let i = 0; i < rounds; i++) { on(); const a = b(); off(); const f = b(); A.push(a); F.push(a - f); } on(); return `${md(A)} ms, saves ${md(F).toFixed(1)}`; };
