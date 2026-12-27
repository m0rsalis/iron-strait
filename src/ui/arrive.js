// The first seconds of a match: the troops arrive, the player only watches. What happens is part of the rules (sim/arrive.js); this follows
// it with the camera, keeps the panels away and, against the computer, lets the player skip it.
import { el } from './hud.js';
import { MAPS } from '../sim/map.js';
import { armyName } from './menu.js';
import { BRIEF } from './brief.js';
import { CAM_RIGHT } from '../render/globals.js';
const ease = (k) => (k = Math.max(0, Math.min(1, k)), k * k * (3 - 2 * k));
// the place on the ground that lies behind something at height h above x, z, as the camera sees it
const g_up = (g, x, z, h) => { const e = g.eng, p = e.flat(...Object.values(e.project(x, h, z)).slice(0, 2), 0); const k = h * .32; return { x: p.x - CAM_RIGHT.x * k, z: p.z - CAM_RIGHT.z * k }; }; // a little to the right of the middle: the text stands on the left
export class Arrival {
  constructor(g) {
    this.g = g; this.t = 0; const s = this.home = g.me.start, m = MAPS[g.cfg.map], solo = !g.net; g.root.classList.add('arriving'); g.eng.open = true;
    const d = this.el = el('div', '', `<i></i><i></i><p><b></b><span></span><em></em></p>${solo ? '<button>Skip</button>' : ''}`); d.id = 'arrive'; d.querySelector('b').textContent = m.name; const say = BRIEF[m.id]; d.querySelector('span').textContent = `${say.op}. ${armyName(g.me)}`; d.querySelector('em').textContent = say.brief; g.root.append(d);
    this.off = new AbortController(); if (solo) { const o = { signal: this.off.signal }, go = (e) => { if (e.type === 'keydown' && (e.repeat || e.metaKey || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key))) return; e.preventDefault(); e.stopPropagation(); g.audio.click(); this.skip(); }; d.addEventListener('click', go, o); addEventListener('keydown', go, { ...o, capture: true }); }
    const c = this.goal(); this.x = c.x; this.z = c.z; g.eng.look2(c.x, c.z, true); void s;
  }
  // what is worth looking at: the command vehicle or whatever carries it, more and more the place where it is going to stand
  goal() {
    const w = this.g.world, s = this.home, c = w.camp?.[this.g.me.id]; if (!c) return s; let v = w.ents.get(c.mcv); if (v?.inside) v = w.ents.get(v.inside); const k = ease((w.time - 4) / 9);
    if (!v || c.way === 'air') { const q = 1 - ease(w.time / 9), l = Math.hypot(s.x, s.z) || 1; return g_up(this.g, s.x - s.x / l * 26 * q, s.z - s.z / l * 26 * q, 40 * (1 - ease((w.time - 4) / 5.5))); } // from the middle of the map towards the camp, as the aeroplanes come, and with the parachutes down to the ground
    return { x: v.x + (s.x - v.x) * (.12 + .55 * k), z: v.z + (s.z - v.z) * (.12 + .55 * k) };
  }
  update(dt) { if (!this.g.world.camp) return this.end(); this.t += dt; const c = this.goal(), k = 1 - Math.exp(-dt * 1.5); this.x += (c.x - this.x) * k; this.z += (c.z - this.z) * k; this.g.eng.look2(this.x, this.z); }
  // the rest of it at once and unseen. The rules run through every step of it all the same, so a recorded match stays exact
  skip() { const { g } = this, w = g.world; if (!w.camp || g.net) return; for (let i = 0; i < 900 && w.camp; i++) { w.step(); for (const o of w.events.splice(0)) if (o.t === 'fell' || o.t === 'arrived') g.eng.event(o); } g.acc = 0; g.eng.fx?.clear?.(); g.eng.look2(this.home.x, this.home.z, true); this.end(); }
  end() { const { g } = this; this.dispose(); g.eng.look2(this.home.x, this.home.z); g.audio.say('welcome'); }
  dispose() { this.off.abort(); this.g.eng.open = false; this.g.root.classList.remove('arriving'); this.el.classList.add('out'); const e = this.el; setTimeout(() => e.remove(), 700); this.g.cine = null; }
}
