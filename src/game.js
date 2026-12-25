// Owns the running match: fixed-step simulation, rendering, input, sound and the pause/end screens.
import { World } from './sim/world.js';
import { AI } from './sim/ai.js';
import { DT, LEVELS, FACTIONS, COLORS } from './sim/data.js';
import { MAPS } from './sim/map.js';
import { QUALITY } from './render/engine.js';
import { loadAssets } from './render/assets.js';
import { Hud, el, TYPES } from './ui/hud.js';
import { Input } from './ui/input.js';
import { renderIcons } from './ui/icons.js';
export const SPEEDS = [.5, .75, 1, 1.25, 1.5, 2, 3];
// lets the loading bar paint; the timer keeps loading moving when the page is hidden and gets no animation frames
const frame = () => new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 80); });
export const KEYS = [['Left-click, drag', 'Select units'], ['Right-click', 'Move, attack, capture, garrison, board, collect'], ['A then click', 'Attack-move'], ['S / G / X', 'Stop, guard, scatter'], ['D', 'Deploy command truck, unload carrier or building'], ['Shift+1…9, 1…9', 'Assign and recall groups'], ['F / Shift+F', 'Select army on screen, everywhere'], ['Q W E R T', 'Build tabs'], ['K / L', 'Repair, sell'], ['H / Space', 'Go to HQ, last alert'], ['Arrows, screen edge, wheel, two fingers', 'Move the view'], ['+ / −', 'Game speed']];
// Sharpness of the 3D picture. Every fixed choice holds whatever the frame rate; only 'auto' lets it move.
export const RES = [['full', 'Every screen pixel'], ['sharp', '80 %, faster'], ['std', '60 %, fastest'], ['auto', 'Automatic: 100 to 80 %, as speed allows']];
export const resK = (res) => ({ sharp: .8, std: .6 })[res] || 1;
export class Game {
  constructor(eng, audio, opt, onExit) { this.eng = eng; this.audio = audio; eng.onThunder = (d, k) => audio.thunder(d, k); this.opt = opt; this.onExit = onExit; this.root = document.getElementById('ui'); this.cache = {}; this.running = false; this.speed = 1; this.last = performance.now(); this.errs = 0; const tick = (t) => { requestAnimationFrame(tick); const dt = Math.min(.1, Math.max(0, (t - this.last) / 1000)); this.last = t; if (this.running) this.frame(dt); }; requestAnimationFrame(tick); }
  async load(theme, onP) { return (this.cache[theme] ||= await loadAssets(theme, onP)); }
  // cfg: { map, credits, players:[{faction,color,level|null,team,name}] }, first human player is "me"
  async start(cfg) {
    this.cfg = cfg; this.starting = true; this.t0 = performance.now(); this.stop(); const map = MAPS[cfg.map], ld = el('div', '', `<h2>${map.name}</h2><div class="bar"><i style="width:0"></i></div><p>${map.desc}</p>`); ld.id = 'load'; this.root.append(ld); const bar = ld.querySelector('i'); const P = (k) => { bar.style.width = k * 100 + '%'; this.stages.push([k, Math.round(performance.now() - this.t0)]); }; this.stages = [];
    try {
      this.audio.start(); this.audio.music?.stop(); const as = await this.load(map.theme, (k) => P(k * .6)); P(.62); await frame(); const seed = cfg.seed || (Math.random() * 1e6 | 0) + 1; this.world = new World({ map, seed, credits: cfg.credits, players: cfg.players }); this.world.players.forEach((p) => { if (p.level != null) new AI(this.world, p); }); this.me = this.world.players.find((p) => p.level == null); this.theme = map.theme; P(.72); await frame();
      const q = { ...QUALITY[this.opt.quality] }; this.eng.scaleK = resK(this.opt.res); this.eng.build(this.world, as, map.theme, q); P(.85); await frame(); this.icons = renderIcons(this.eng, [...Object.values(TYPES).flat(), 'hq', 'oil', 'house', 'house2', 'barn', 'church'], this.me.faction, this.me.color); P(.92); await frame();
      const s = this.me.start; this.eng.look2(s.x, s.z, true); for (const e of this.world.events) this.eng.event(e); this.world.events.length = 0; this.acc = 0; this.speed = 1; this.paused = false; this.ended = false; this.slow = 0; this.age = 0; for (let i = 0; i < 3; i++) this.eng.render(.016, 0, this.me.id); await frame(); P(1);
      this.audio.begin(map.theme, this.me.faction); this.audio.view(s.x, s.z, this.world.map); this.input = new Input(this); this.hud = new Hud(this); this.audio.ready?.then(() => { this.audio.music?.play('match'); this.audio.say('welcome'); }); this.hud.banner(map.name, map.sub); this.last = performance.now(); this.running = true; this.starting = false; this.loadMs = Math.round(performance.now() - this.t0);
    } catch (e) { console.error(e); this.fail = e.stack; this.starting = false; ld.querySelector('p').textContent = 'Could not start the match: ' + e.message; const b = el('button', 'key', 'Back to menu'); b.style.padding = '0 20px'; b.onclick = () => { ld.remove(); this.onExit(); }; ld.append(b); return; } ld.remove();
  }
  stop() { this.running = false; clearTimeout(this.endT); this.input?.dispose(); this.hud?.dispose(); this.input = this.hud = null; this.modal?.remove(); this.modal = null; this.audio.quiet(); }
  ally(p) { return this.world.players[p]?.team === this.me.team; }
  setSpeed(d) { const i = Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(this.speed) + d)); this.speed = SPEEDS[i]; this.hud.msg('Game speed ×' + this.speed); }
  frame(dt) {
    const w = this.world; if (!this.paused) { this.acc += dt * this.speed; let n = 0; while (this.acc >= DT) { w.step(); this.events(); this.acc -= DT; if (++n >= 8) { this.acc = 0; break; } } }
    this.input.update(dt); this.eng.render(this.paused ? 0 : dt * Math.min(1.5, this.speed), Math.min(1, this.acc / DT), this.me.id); this.hud.overlay(this.input); this.hud.update(dt); this.audio.update(dt, w, this.eng); this.adapt(dt);
  }
  // Lowers the sharpness when the frame rate stays low and raises it when there is headroom. Every step draws the whole landscape anew,
  // so steps are large and rare, and one that proved too much is not tried again for a while.
  adapt(dt) { this.age += dt; if (this.opt.res !== 'auto' || this.age < 5 || this.paused || !document.hasFocus()) return; const f = this.eng.fps, k = this.eng.scaleK || 1; if (!f) return; this.slow += f < 52 ? dt * (f < 40 ? 2 : 1) : f > 58 ? -dt * .3 : 0; const to = (v) => { this.eng.scaleK = v; this.eng.resize(); this.slow = 0; }; if (this.slow > 3 && k > .81) { this.capT = this.age + 120; to(Math.max(.8, k - .1)); } else if (this.slow < -6 && k < .99 && this.age > (this.capT || 0)) to(Math.min(1, k + .1)); this.slow = Math.max(-7, this.slow); }
  events() { const w = this.world, vis = (e) => e.p === this.me.id || e.shown || w.visible(this.me.id, e); for (const o of w.events.splice(0)) { for (const f of [() => this.eng.event(o), () => this.audio.event(o, vis), () => this.hud.event(o)]) try { f(); } catch (e) { if (this.errs++ < 5) console.error('event', o.t, e); } if (o.t === 'over' || (o.t === 'defeat' && o.p === this.me.id)) this.finish(o); } }
  finish(o) { if (this.ended) return; this.ended = true; const win = o.t === 'over' && o.team === this.me.team; this.hud.banner(win ? 'Victory' : 'Defeat', win ? 'The island is yours.' : 'Command has fallen.', 3.4); this.audio.say(win ? 'win' : 'lose'); this.endT = setTimeout(() => { if (this.running) this.stats(win); }, 3600); }
  open(html, wide) { this.modal?.remove(); this.paused = true; const m = this.modal = el('div', 'modal', `<div class="box paint" ${wide ? 'style="width:640px"' : ''}>${html}</div>`); this.root.append(m); this.audio.quiet(); return (s, f) => { m.querySelector(s).onclick = () => { this.audio.click(); f(); }; }; }
  resume() { this.modal?.remove(); this.modal = null; this.paused = false; }
  pauseMenu() {
    if (this.ended) return; if (this.modal) return this.resume(); const O = this.opt, sl = (k, n) => `<label style="display:grid;grid-template-columns:90px 1fr;align-items:center">${n}<input type="range" min="0" max="1" step=".05" value="${O[k]}" data-k="${k}"></label>`;
    const on = this.open(`<h2>Paused</h2><div class="keys">${KEYS.map(([a, b]) => `<kbd>${a}</kbd><span>${b}</span>`).join('')}</div><div style="display:grid;gap:6px;font-size:16px;accent-color:var(--amber)">${sl('sfx', 'Effects')}${sl('music', 'Music')}${sl('voice', 'Voices')}<label style="display:grid;grid-template-columns:90px 1fr;align-items:center">Resolution<select class="rs">${RES.map(([k, n]) => `<option value="${k}" ${(O.res === k || (O.res === 'max' && k === 'full')) ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div><button class="key res">Resume</button><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><button class="key full">Full screen</button><button class="key re">Restart</button><button class="key qu">Surrender</button></div>`, true);
    this.modal.querySelectorAll('input').forEach((i) => { i.oninput = () => { O[i.dataset.k] = +i.value; O.save(); this.audio.apply(); }; }); this.modal.querySelector('.rs').onchange = (e) => { O.res = e.target.value; O.save(); this.eng.scaleK = resK(O.res); this.eng.resize(); this.slow = 0; this.age = 0; this.capT = 0; }; on('.res', () => this.resume()); on('.full', () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }); on('.re', () => this.start({ ...this.cfg })); on('.qu', () => { this.stop(); this.onExit(); });
  }
  stats(win) {
    const w = this.world, T = Math.floor(w.time), rows = w.players.map((p) => `<tr><td><span style="display:inline-block;width:11px;height:11px;background:#${COLORS[p.color].toString(16).padStart(6, '0')};margin-right:8px"></span>${p.name}</td><td>${p.stats.built}</td><td>${p.stats.lost}</td><td>${p.stats.kills}</td><td>${p.stats.razed}</td><td>${Math.round(p.stats.earned)}</td></tr>`).join('');
    const on = this.open(`<h2>${win ? 'Victory' : 'Defeat'}</h2><div>${MAPS[this.cfg.map].name}, ${Math.floor(T / 60)} min ${T % 60} s</div><table class="mono" style="font-size:14px"><tr><th></th><th>Built</th><th>Lost</th><th>Kills</th><th>Razed</th><th>Earned</th></tr>${rows}</table><button class="key ag">Play again</button><button class="key mn">Main menu</button>${win || w.over ? '' : '<button class="key wa">Keep watching</button>'}`, true); on('.ag', () => this.start({ ...this.cfg, seed: 0 })); on('.mn', () => { this.stop(); this.onExit(); }); if (!win && !w.over) on('.wa', () => this.resume());
  }
  // a still scene with a slow camera behind the main menu
  async backdrop() {
    try {
      const map = MAPS[0], as = await this.load(map.theme, () => {}); if (this.running || this.starting) return; const w = this.bw = new World({ map, seed: 3, credits: 0, players: [{ faction: 0, color: 0, level: 0, name: 'a' }, { faction: 1, color: 1, level: 0, name: 'b' }] }); const s = w.players[0].start; const put = (t, dx, dz, hd, f = 0) => { const c = w.freeNear(s.x + dx, s.z + dz, t); const u = w.addUnit(t, f, c.x, c.z); u.hd = u.phd = hd; return u; };
      const bl = (t, a, b) => { const cx = Math.round((s.x + a + 288) / 4), cz = Math.round((s.z + b + 288) / 4); for (let r = 0; r < 5; r++) if (w.canPlace(0, t, cx + r, cz)) return w.addBuilding(t, 0, cx + r, cz, true); }; bl('factory', -34, -14); bl('power', 20, -18); bl('power', 20, 2); bl('radar', -18, 18); bl('barracks', -40, 14); bl('repair', 12, -34); for (let i = 0; i < 5; i++) put(['tank', 'tank', 'ifv', 'tank', 'truck'][i], -14 + i * 8, 26 + i * 2, 1.2); for (let i = 0; i < 8; i++) put(i % 3 ? 'rifle' : 'at', -6 + (i % 4) * 3, 36 + (i >> 2) * 3, 1.2); w.updateVision(); w.refreshPlayers(); const k = put('tank', 24, 34, 2, 1), k2 = put('ifv', 34, 26, .4, 1); w.events.length = 0;
      this.eng.scaleK = 1; this.eng.build(w, as, map.theme, { ...QUALITY[this.opt.quality === 'low' ? 'low' : 'medium'] }); this.eng.look2(s.x + 4, s.z + 14, true); this.eng.render(.016, 0, -1); w.kill(k, null); w.kill(k2, null); for (const e of w.events) this.eng.event(e); w.events.length = 0; let l = performance.now(), t0 = l; const loop = (t) => { if (this.running || this.starting || this.bw !== w || this.eng.world !== w) return; requestAnimationFrame(loop); const dt = Math.min(.05, (t - l) / 1000); l = t; const a = (t - t0) / 1000; this.eng.look2(s.x + 4 + Math.sin(a * .045) * 26, s.z + 14 + Math.cos(a * .037) * 18 - 18); this.eng.render(dt, 1, -1); }; requestAnimationFrame(loop);
    } catch (e) { console.warn('backdrop', e); }
  }
}
