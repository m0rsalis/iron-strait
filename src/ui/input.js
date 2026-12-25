// Mouse, trackpad and keyboard control of the match.
import { UNITS, BUILDINGS, POWERS, CELL, WEAPONS } from '../sim/data.js';
import { cellOf } from '../sim/world.js';
import { N, HALF } from '../sim/map.js';
import { model } from '../render/models.js';
const cur = (p, hx = 12, hy = 12) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 24 24' fill='none' stroke-linejoin='round'><g stroke='#000' stroke-width='4.4'>${p}</g><g stroke='COL' stroke-width='2'>${p}</g></svg>`)}") ${hx} ${hy}, `;
const mk = (p, c, fb, hx, hy) => cur(p, hx, hy).replace('COL', encodeURIComponent(c)) + fb;
const CUR = { none: mk("<path d='M4 3l14 9-6 1.4L9 20z' fill='#e9e6d6'/>", '#2a2c22', 'default', 5, 4), move: mk("<path d='M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3'/>", '#cfe39a', 'move', 14, 14), attack: mk("<circle cx='12' cy='12' r='7'/><path d='M12 1v7M12 16v7M1 12h7M16 12h7'/>", '#ff6a4a', 'crosshair', 14, 14), enter: mk("<path d='M12 3v11M7 10l5 5 5-5M4 20h16'/>", '#ffd98a', 'pointer', 14, 18), harvest: mk("<path d='M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9'/>", '#ffd98a', 'pointer', 14, 14), no: mk("<circle cx='12' cy='12' r='8'/><path d='M6 6l12 12'/>", '#ff6a4a', 'not-allowed', 14, 14), sell: mk("<path d='M16 7c-1-2-8-3-8 1s8 3 8 7-7 4-8 1M12 2v20'/>", '#ffd98a', 'pointer', 14, 14), repair: mk("<path d='M4 20l9-9M13 11a5 5 0 016-7l-3 4 1 2 3 0 2-2a5 5 0 01-8 4z'/>", '#ffd98a', 'pointer', 14, 14), select: mk("<path d='M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'/>", '#cfe39a', 'pointer', 14, 14) };
export class Input {
  constructor(g) {
    this.g = g; this.ids = new Set(); this.groups = {}; this.mode = null; this.hover = 0; this.m = { x: innerWidth / 2, y: innerHeight / 2, over: false }; this.keys = new Set(); this.box = null; this.marks = []; this.ac = new AbortController(); const o = { signal: this.ac.signal }, cv = g.eng.r.domElement; this.cv = cv;
    addEventListener('gesturestart', (e) => e.preventDefault(), { ...o, passive: false }); /* Safari's own pinch */ cv.addEventListener('mousedown', (e) => this.down(e), o); addEventListener('mousemove', (e) => this.move(e), o); addEventListener('mouseup', (e) => this.up(e), o); cv.addEventListener('contextmenu', (e) => e.preventDefault(), o); cv.addEventListener('dblclick', (e) => this.dbl(e), o); cv.addEventListener('wheel', (e) => this.wheel(e), { ...o, passive: false }); addEventListener('keydown', (e) => this.key(e), o); addEventListener('keyup', (e) => this.keys.delete(e.code), o); addEventListener('blur', () => { this.keys.clear(); this.box = null; this.press = null; this.m.out = true; }, o); document.addEventListener('mouseleave', () => { this.m.out = true; }, o);
  }
  dispose() { this.ac.abort(); this.cv.style.cursor = 'default'; }
  selected() { const l = []; for (const id of this.ids) { const e = this.g.world.ents.get(id); if (!e || e.dead || e.inside > 0 && e.kind === 'u' || (e.p !== this.g.me.id && !e.shown)) this.ids.delete(id); else l.push(e); } return l; }
  mine() { return this.selected().filter((e) => e.kind === 'u' && e.p === this.g.me.id); }
  set(l) { this.ids = new Set(l.map((e) => e.id)); this.g.hud.pk = ''; } clear() { this.ids.clear(); }
  groupOf(id) { for (const k in this.groups) if (this.groups[k].has(id)) return k; return 0; }
  setMode(m) { this.mode = m; if (!m || m.k !== 'place') this.g.eng.showGhost(null); }
  toggle(k) { this.g.audio.click(); this.setMode(this.mode?.k === k ? null : { k }); }
  // entity under the pointer: units first, then buildings by testing their footprint at several heights
  pick(mx, my) {
    const { world: w, eng: E } = this.g; let best = null, bd = 1e9; for (const u of w.units) { if (u.inside || !u.shown || !E.ents.inView(u.x, u.z, 6)) continue; const p = E.project(u.x, u.y + (u.d.cls === 'inf' ? 1 : 1.2), u.z), r = Math.max(11, u.r * (u.d.cls === 'inf' ? 1.5 : 1.35) * p.s), d = Math.hypot(p.x - mx, p.y - my); if (d < r && d / r < bd) { bd = d / r; best = u; } } if (best) return best;
    for (const b of w.blds) { if (!b.shown || !E.ents.inView(b.x, b.z, 16)) continue; const H = Math.min(8, model(b.type, 0).h || 4); for (let h = 0; h <= H; h += 1.3) { const p = E.flat(mx, my, b.y + h), k = b.y + h - (E.flat(mx, my, b.y).x * 0); if (Math.abs(p.x - b.x) < b.d.w * 1.85 && Math.abs(p.z - b.z) < b.d.h * 1.85) { const dist = -(b.x + b.z); if (!best || dist < bd) { best = b; bd = dist; } break; } } } return best;
  }
  node(x, z) { return this.g.world.nodes.find((n) => n.amt > 0 && Math.hypot(n.x - x, n.z - z) < 8.5); }
  // what a right-click would do here
  intent(t, x, z) {
    const w = this.g.world, me = this.g.me.id, us = this.mine(); if (!us.length) return null; const any = (f) => us.some(f);
    if (t && t.p >= 0 && w.enemy(me, t.p)) { if (t.kind === 'b' && !t.d.slots && any((u) => u.d.eng)) return { t: 'enter', id: t.id, c: 'enter' }; if (any((u) => w.canHit(u, t))) return { t: 'attack', id: t.id, c: 'attack' }; return { t: 'move', x: t.x, z: t.z, c: 'no' }; }
    if (t && t.kind === 'u' && t.p === me && t.d.carry && t.cargo.length < t.d.carry && any((u) => u.d.cls === 'inf')) return { t: 'enter', id: t.id, c: 'enter', f: (u) => u.d.cls === 'inf' };
    if (t && t.kind === 'b') { if (t.d.slots && (t.p < 0 || t.p === me) && t.inside.length < t.d.slots && any((u) => u.d.garrison)) return { t: 'enter', id: t.id, c: 'enter', f: (u) => u.d.garrison }; if (any((u) => u.d.eng) && ((t.p < 0 && !t.d.slots) || (t.p === me && t.hp < t.mhp))) return { t: 'enter', id: t.id, c: 'enter', f: (u) => u.d.eng }; if (t.p === me) { if (t.type === 'depot' && any((u) => u.d.harv)) return { t: 'harvest', c: 'harvest', f: (u) => u.d.harv }; if (t.type === 'airfield' && any((u) => u.d.alt)) return { t: 'rearm', c: 'enter', f: (u) => u.d.alt }; } }
    const n = this.node(x, z); if (n && any((u) => u.d.harv)) return { t: 'harvest', node: n.id, c: 'harvest', f: (u) => u.d.harv }; return { t: 'move', x, z, c: 'move' };
  }
  order(x, z, t, queue) {
    const { world: w, me, audio } = this.g, us = this.mine(); if (!us.length) { for (const e of this.selected()) if (e.kind === 'b' && e.p === me.id && e.d.prod) { w.setRally(me.id, e, x, z); audio.click(.5, 1.3); } return; }
    const o = this.intent(t, x, z); if (!o) return; const a = o.f ? us.filter(o.f) : us, b = o.f ? us.filter((u) => !o.f(u)) : []; const { f, c, ...ord } = o; ord.queue = queue; w.command(me.id, a.map((u) => u.id), ord); if (b.length) w.command(me.id, b.map((u) => u.id), { t: 'move', x, z, queue }); audio.ack(us[0], o.t === 'attack' ? 'a' : 'm'); this.marks.push({ x: t ? t.x : x, z: t ? t.z : z, t: 0, c: o.t === 'attack' ? 0xff5a3a : o.t === 'move' ? 0xcfe39a : 0xffd98a, r: t ? Math.max(2, t.r * 1.2) : 1.8 });
  }
  cmd(t) { const { world: w, me, audio } = this.g, us = this.mine(); if (!us.length) return; w.command(me.id, us.map((u) => u.id), { t }); audio.ack(us[0], 'm'); }
  fireMode(x, z, shift) {
    const { world: w, me, audio, hud } = this.g, m = this.mode; if (!m) return; if (m.k === 'amove') { const us = this.mine(); w.command(me.id, us.map((u) => u.id), { t: 'amove', x, z, queue: shift }); if (us[0]) audio.ack(us[0], 'a'); this.marks.push({ x, z, t: 0, c: 0xff8a4a, r: 2.4 }); if (!shift) this.setMode(null); }
    if (m.k === 'power') { if (w.usePower(me.id, m.type, x, z)) { audio.click(.8, .7); this.setMode(null); } else hud.msg(m.type === 'para' ? 'Paratroopers need scouted ground' : 'Not ready', 'bad'); }
  }
  down(e) {
    this.g.audio.start(); document.activeElement?.blur?.(); if (this.g.paused) return; const right = e.button === 2 || (e.button === 0 && e.ctrlKey); this.press = { x: e.clientX, y: e.clientY, b: right ? 2 : e.button, drag: false, shift: e.shiftKey }; if (e.button === 1) e.preventDefault(); if (this.press.b === 0 && !this.mode) this.box0 = { x: e.clientX, y: e.clientY };
  }
  move(e) {
    const p = this.press; const dx = e.clientX - this.m.x, dy = e.clientY - this.m.y; this.m.x = e.clientX; this.m.y = e.clientY; this.m.out = false; this.m.over = e.target === this.cv; if (!p) return; if (!p.drag && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) p.drag = true; if (!p.drag) return;
    if (p.b === 0 && this.box0) this.box = { x0: p.x, y0: p.y, x1: e.clientX, y1: e.clientY }; else if (p.b) { const a = this.g.eng.flat(e.clientX - dx, e.clientY - dy), b = this.g.eng.flat(e.clientX, e.clientY); this.g.eng.look2(this.g.eng.tf.x + a.x - b.x, this.g.eng.tf.z + a.z - b.z); }
  }
  up(e) {
    const p = this.press; this.press = null; const bx = this.box; this.box = this.box0 = null; if (!p || this.g.paused) return; const { eng: E, world: w, me, audio, hud } = this.g; if (p.b === 1) return; const g = E.ground(p.x, p.y);
    if (p.b === 2) { if (p.drag) return; if (this.mode) return this.setMode(null); return this.order(g.x, g.z, this.pick(p.x, p.y), e.shiftKey); }
    const m = this.mode; if (m) {
      if (m.k === 'place') { const c = this.placeCell(m.type); if (w.place(me.id, m.type, c.cx, c.cz)) { audio.click(.8, .8); this.setMode(null); } else { audio.say('noplace'); hud.msg('Cannot build there', 'bad'); } return; }
      if (m.k === 'sell' || m.k === 'repair') { const t = this.pick(p.x, p.y); if (t?.kind === 'b' && t.p === me.id && !t.d.neutral) { if (m.k === 'sell') { w.sell(me.id, t); audio.say('sold'); } else { t.repair = !t.repair; audio.say(t.repair ? 'repair' : 'cancel'); } } return; } return this.fireMode(g.x, g.z, e.shiftKey);
    }
    if (bx) { const a = Math.min(bx.x0, bx.x1), b = Math.max(bx.x0, bx.x1), c = Math.min(bx.y0, bx.y1), d = Math.max(bx.y0, bx.y1); let l = w.units.filter((u) => { if (u.p !== me.id || u.inside) return false; const q = E.project(u.x, u.y + 1, u.z); return q.x > a && q.x < b && q.y > c && q.y < d; }); if (l.some((u) => u.d.w.length)) l = l.filter((u) => u.d.w.length); if (e.shiftKey) l = [...this.mine(), ...l]; if (l.length) { this.set(l); audio.ack(l[0], 's'); } else if (!e.shiftKey) this.clear(); return; }
    const t = this.pick(p.x, p.y); if (!t) { if (!e.shiftKey) this.clear(); return; } if (e.shiftKey && t.kind === 'u' && t.p === me.id) { const c = this.mine(); this.set(c.includes(t) ? c.filter((u) => u !== t) : [...c, t]); return; } this.set([t]); if (t.p === me.id && t.kind === 'u') audio.ack(t, 's'); else audio.click(.35, 1.1);
  }
  dbl(e) { if (this.mode) return; const t = this.pick(e.clientX, e.clientY); if (t?.kind === 'u' && t.p === this.g.me.id) this.set(this.g.world.units.filter((u) => u.p === t.p && u.type === t.type && !u.inside && this.onScreen(u))); }
  onScreen(u) { const q = this.g.eng.project(u.x, u.y, u.z); return q.x > 0 && q.x < innerWidth - 276 && q.y > 0 && q.y < innerHeight; }
  // the wheel and two fingers move the view; there is one distance, so a pinch does nothing (and must not enlarge the page)
  wheel(e) { e.preventDefault(); if (this.g.paused || e.ctrlKey) return; const k = e.deltaMode ? 16 : 1, c = (v) => Math.max(-120, Math.min(120, v * k)); this.g.eng.pan(c(e.deltaX) * .11, c(e.deltaY) * .15); }
  placeCell(type) { const d = BUILDINGS[type], g = this.g.eng.ground(this.m.x, this.m.y); return { cx: Math.max(0, Math.min(N - d.w, Math.round((g.x + HALF) / CELL - d.w / 2))), cz: Math.max(0, Math.min(N - d.h, Math.round((g.z + HALF) / CELL - d.h / 2))) }; }
  key(e) {
    if (e.metaKey || /INPUT|SELECT/.test(e.target.tagName)) return; const g = this.g, w = g.world, c = e.code; if (c === 'Escape') { if (this.mode) this.setMode(null); else g.pauseMenu(); return; } if (c === 'KeyP') return g.pauseMenu(); if (g.paused) return; this.keys.add(c); if (/^(Arrow|Space|Tab)/.test(c)) e.preventDefault(); if (e.repeat) return;
    const T = { KeyQ: 's', KeyW: 'd', KeyE: 'inf', KeyR: 'veh', KeyT: 'air' }; if (T[c]) return g.hud.setTab(T[c]);
    const dg = /^Digit([1-9])$/.exec(c); if (dg) { const k = dg[1]; if (e.shiftKey || e.ctrlKey) { const l = this.mine(); for (const q in this.groups) l.forEach((u) => this.groups[q].delete(u.id)); this.groups[k] = new Set(l.map((u) => u.id)); g.audio.click(.6, 1.4); } else { const l = [...(this.groups[k] || [])].map((i) => w.ents.get(i)).filter((u) => u && !u.inside); if (!l.length) return; this.set(l); g.audio.ack(l[0], 's'); const now = performance.now(); if (this.lk === k && now - this.lt < 400) g.eng.look2(l.reduce((a, u) => a + u.x, 0) / l.length, l.reduce((a, u) => a + u.z, 0) / l.length); this.lk = k; this.lt = now; } return; }
    switch (c) {
      case 'KeyA': if (this.mine().some((u) => u.d.w.length)) this.setMode({ k: 'amove' }); break; case 'KeyS': this.cmd('stop'); break; case 'KeyG': this.cmd('guard'); break; case 'KeyX': this.cmd('scatter'); break;
      case 'KeyD': { const b = this.selected()[0]; if (b?.kind === 'b' && b.p === g.me.id && b.inside.length) w.eject(b); else this.cmd('deploy'); break; } case 'KeyF': { const l = w.units.filter((u) => u.p === g.me.id && u.d.w.length && !u.inside && (e.shiftKey || this.onScreen(u))); if (l.length) this.set(l); break; }
      case 'KeyK': this.toggle('repair'); break; case 'KeyL': this.toggle('sell'); break; case 'KeyH': { const b = w.blds.find((q) => q.p === g.me.id && q.type === 'hq') || w.blds.find((q) => q.p === g.me.id && !q.d.neutral); if (b) g.eng.look2(b.x, b.z); break; } case 'Space': if (this.lastEv) g.eng.look2(this.lastEv.x, this.lastEv.z); break;
      case 'Equal': case 'NumpadAdd': g.setSpeed(1); break; case 'Minus': case 'NumpadSubtract': g.setSpeed(-1); break;
    }
  }
  // how far a building shoots, and how far it spots mines
  reach(d, x, z, a) { const E = this.g.eng, w = WEAPONS[d.wp[0]]; if (w) { E.ring(x, z, w.range, 0xffd98a, a, 2); if (w.min) E.ring(x, z, w.min, 0xff8a4a, a * .7, 2); } if (d.detect) E.ring(x, z, d.detect, 0x9fd0e8, a, 2); }
  update(dt) {
    const { eng: E, world: w, me } = this.g, K = this.keys; let px = 0, py = 0; if (K.has('ArrowLeft')) px--; if (K.has('ArrowRight')) px++; if (K.has('ArrowUp')) py--; if (K.has('ArrowDown')) py++; const m = this.m; if (!m.out && !this.press && this.g.opt.edge && document.hasFocus()) { const e = 5; if (m.x <= e) px--; if (m.x >= innerWidth - 1 - e) px++; if (m.y <= e) py--; if (m.y >= innerHeight - 1 - e) py++; } if (px || py) E.pan(px * dt * 78, py * dt * 92);
    const over = m.over && !m.out, t = over && !this.box ? this.pick(m.x, m.y) : null; this.hover = t?.id || 0; const g = over ? E.ground(m.x, m.y) : null; E.ents.cursor = g; let c = 'none'; const md = this.mode;
    if (md && g) { if (md.k === 'place') { const d = BUILDINGS[md.type], q = this.placeCell(md.type), ok = w.canPlace(me.id, md.type, q.cx, q.cz); const x = (q.cx + d.w / 2) * CELL - HALF, z = (q.cz + d.h / 2) * CELL - HALF; E.showGhost(md.type, me.faction, x, w.h(x, z), z, ok, model(md.type, me.faction)); for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) E.ring((q.cx + i + .5) * CELL - HALF, (q.cz + j + .5) * CELL - HALF, 2, ok && w.cellOk(me, q.cx + i, q.cz + j) ? 0x9cc25a : 0xe0523a, .55, 1); this.reach(d, x, z, .8); }
      else if (md.k === 'power') { E.ring(g.x, g.z, POWERS[md.type].r, md.type === 'recon' || md.type === 'para' ? 0xcfe39a : 0xff5a3a, 1, 2); c = 'attack'; } else if (md.k === 'amove') c = 'attack'; else if (md.k === 'sell' || md.k === 'repair') c = t?.kind === 'b' && t.p === me.id && !t.d.neutral ? md.k : 'no'; }
    else if (over) { const i = this.intent(t, g.x, g.z); c = t && t.p === me.id && (!i || i.c === 'move') ? 'select' : i ? i.c : t ? 'select' : 'none'; } if (md?.k === 'place') c = 'none'; if (c !== this.cc) { this.cc = c; this.cv.style.cursor = CUR[c]; }
    for (const e of this.selected()) { const own = e.p === me.id, col = own ? 0xcfe39a : e.p >= 0 && w.enemy(me.id, e.p) ? 0xff5a3a : 0xd9d8cb, s = e.kind === 'u' ? E.ents.state(e) : e; E.ring(s.x, s.z, e.kind === 'b' ? Math.hypot(e.d.w, e.d.h) * 2.15 : e.r * (e.d.cls === 'inf' ? 1.35 : 1.5), col, .85); if (e.kind === 'b' && own) this.reach(e.d, e.x, e.z, .5); }
    if (t && !this.ids.has(t.id)) E.ring(t.x, t.z, t.kind === 'b' ? Math.hypot(t.d.w, t.d.h) * 2.15 : t.r * 1.5, t.p === me.id ? 0xcfe39a : t.p >= 0 && w.enemy(me.id, t.p) ? 0xff5a3a : 0xd9d8cb, .35);
    for (const q of this.marks) { q.t += dt; const k = q.t / .55; if (k < 1) E.ring(q.x, q.z, q.r * (1.7 - k * .9), q.c, 1 - k); } this.marks = this.marks.filter((q) => q.t < .55);
  }
}
