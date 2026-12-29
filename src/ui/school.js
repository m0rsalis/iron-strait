// The panel of the training: what to do now, how far it has got, and an arrow to the place. The steps themselves are in ../school.js.
import { Lesson, STEPS } from '../school.js';
import { el } from './hud.js';
const SIDE = 276; // the panel on the right, which an arrow must not lie under
export class School {
  constructor(g) {
    this.g = g; this.L = new Lesson(g.world, g.me, () => ({ cam: g.eng.focus, sel: g.input ? g.input.selected() : [] })); g.world.events.length = 0; this.t = 0; this.pulse = 0;
    this.el = el('section', 'paint', '<small></small><h3></h3><p></p><div class="bar"><i></i></div><div class="two"><button class="key skip">Skip this step</button><button class="key quit">End training</button></div>'); this.el.id = 'school'; this.pin = el('div', '', '<svg viewBox="0 0 24 24"><path d="M12 22 4 11h5V2h6v9h5z"/></svg>'); this.pin.id = 'pin'; g.root.append(this.el, this.pin);
    const $ = (s) => this.el.querySelector(s); $('.skip').onclick = () => { g.audio.click(); g.input.setMode(null); this.L.skip(); this.draw(); if (this.L.over) g.taught(true); }; $('.quit').onclick = () => { g.audio.click(); g.leave(); }; this.draw();
  }
  dispose() { this.el.remove(); this.pin.remove(); }
  draw() { const L = this.L, s = L.step, $ = (q) => this.el.querySelector(q); if (!s) { this.el.hidden = this.pin.hidden = true; return; } $('small').textContent = `Training, step ${L.i + 1} of ${STEPS.length}`; $('h3').textContent = s.title; $('p').textContent = s.text; $('i').style.transform = 'scaleX(0)'; }
  update(dt) {
    const { g, L } = this; if (L.over) return; if ((this.t -= dt) <= 0) { this.t = .2; if (L.tick()) { g.audio.click(.8, 1.5); this.el.classList.remove('new'); void this.el.offsetWidth; this.el.classList.add('new'); this.draw(); } if (L.over) { this.light(null); return g.taught(true); } this.el.querySelector('i').style.transform = `scaleX(${L.now()})`; this.light(L.step.look); }
    this.pulse = (this.pulse + dt) % 1.6; const m = L.step.mark?.(L); this.pin.hidden = !m; if (!m) return; const k = this.pulse / 1.6, E = g.eng, r = m.d ? Math.max(m.d.w || 1, m.d.h || 1) * 2 + 2 : 3.4; E.ring(m.x, m.z, r + 3 * k, 0xffb24a, .9 * (1 - k)); E.ring(m.x, m.z, r, 0xffb24a, .8);
    if (m.a !== undefined) for (let i = 1; i < 7; i++) E.ring(m.x + Math.sin(m.a) * i * 3.4, m.z + Math.cos(m.a) * i * 3.4, .5 + (6 - i) * .12, 0xffb24a, .35 + .6 * Math.max(0, 1 - Math.abs(k * 7 - i))); // the way to pull
    // over the place, or at the edge of the picture on the way to it
    const y = (m.y ?? E.focus.y) + (m.d ? 9 : 5), p = E.project(m.x, y, m.z), w = innerWidth - SIDE, h = innerHeight, x = Math.max(40, Math.min(w - 40, p.x)), v = Math.max(60, Math.min(h - 40, p.y)), off = x !== p.x || v !== p.y, a = off ? Math.atan2(p.y - v, p.x - x) - Math.PI / 2 : 0; this.pin.style.transform = `translate(${x.toFixed(1)}px, ${(v - (off ? 0 : 6 * Math.abs(Math.sin(k * Math.PI)))).toFixed(1)}px) rotate(${a.toFixed(3)}rad)`;
  }
  // the tab and the picture in the side panel that the step is about
  light(look) { const h = this.g.hud; if (!h) return; for (const [t, b] of h.tabs) b.classList.toggle('teach', !!look && t === look[0] && h.tab !== t); for (const c of h.cams) c.b.classList.toggle('teach', !!look && c.ty === look[1]); }
}
