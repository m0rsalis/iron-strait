// The test range for the owner of the game: choose two units and watch them fight, exactly as the balance table measures it (../range.js). What you think of it can be noted down
// beside the numbers and copied. It is reached from the menu by whoever may also see the numbers of the game.
import { UNITS, BUILDINGS, WEAPONS, unitDef, isOf } from '../sim/data.js';
import { Fight, reach, statesOf } from '../range.js';
import { FULL, SHARE, ALIKE, SOFTER, NEVER, KIND, COVER, MEET } from '../../tools/balance/targets.mjs';
import { el, TYPES } from './hud.js'; import { sel, shut } from './pick.js';
const SIDES = ['NATO', 'Soviet', 'Nordic'], foe = (q) => q.fb ?? (q.fa ? 0 : 1), WIDE = 316, KEY = 'iron-strait-range', SPEED = [.25, .5, 1, 2, 4];
export const STANDS = { open: 'in the open', hole: 'dug in', trench: 'in a trench', house: 'in a house', wood: 'in a wood', bags: 'behind sandbags', front: 'facing the attacker', side: 'side on', rear: 'turned away', berm: 'dug in', pit: 'in a tank position' };
export const WAYS = { duel: 'Both shoot', kill: 'Only the attacker shoots', trade: 'Same money on both sides', sortie: 'One flight', salvo: 'One salvo', guard: 'It flies past', load: 'One load of ammunition' };
const GROUPS = [['inf', 'Soldiers'], ['veh', 'Vehicles'], ['air', 'Aircraft'], ['ship', 'Ships'], ['d', 'Positions'], ['s', 'Buildings']];
const bld = (t) => !!BUILDINGS[t], side = (t, f) => isOf(bld(t) ? BUILDINGS[t] : UNITS[t], f);
export const nameOf = (t, f) => { const n = (bld(t) ? BUILDINGS[t] : unitDef(t, f)).name; return Array.isArray(n) ? n[f] : n; };
const armed = (t) => (bld(t) ? BUILDINGS[t].wp : UNITS[t].w)?.some((k) => WEAPONS[k]);
// everything one side has that shoots, or that can be shot at
export const pool = (f, shoots) => GROUPS.flatMap(([g, name]) => { const l = TYPES[g].filter((t) => side(t, f) && (g === 's' ? !shoots : g === 'd' ? BUILDINGS[t].wp : !shoots || armed(t))); return l.length ? [{ group: name }, ...l.map((t) => [t, nameOf(t, f)])] : []; });
// how these two can meet. A position does not walk up to anybody, and a plane flies past
export const waysOf = (a, b) => UNITS[a]?.role ? ['sortie'] : UNITS[b]?.role ? ['guard'] : [...(SHARE.salvo[a] ? ['salvo'] : []), ...(SHARE.load[a] ? ['load'] : []), ...(bld(b) && !BUILDINGS[b].wp?.length ? ['kill'] : bld(a) ? ['kill', 'trade'] : a === 'scud' ? [] /* it fires only when it is told to */ : ['duel', 'kill', 'trade'])];
export const can = (a, b, fa) => !(bld(a) && bld(b)) && reach(a, fa, b) > 0 && waysOf(a, b).length > 0;
// what the table wants for this fight, in words
export function wanted(q) {
  const { kind, a, b, state, fa } = q;
  if (kind === 'kill') { const m = ALIKE[b], hp = (t) => (BUILDINGS[t] || UNITS[t]).hp, base = bld(b) && !BUILDINGS[b].wp?.length, t = FULL[a]?.[b] ?? (base ? FULL[a]?.factory * hp(b) / hp('factory') || null : m && FULL[a]?.[m] ? FULL[a][m] >= NEVER ? NEVER : FULL[a][m] * hp(b) / hp(m) * (KIND[a] === 'arc' ? 1 : SOFTER[b] || 1) : null); if (t == null) return 'no rule for this one'; if (t >= NEVER) return 'no use against it'; const c = COVER[state], k = c === undefined ? 1 : typeof c === 'number' ? c : c[KIND[a]] ?? 1; return Math.round(t * k) + ' s'; }
  if (SHARE[kind]) { const T = SHARE[kind][a], v = T?.[b] ?? (bld(b) && !BUILDINGS[b].wp?.length ? T?.factory : null); return v == null ? 'no rule for this one' : v + (q.state !== statesOf(b)[0] && kind !== 'guard' && kind !== 'sortie' ? ' % gone ' + STANDS[statesOf(b)[0]] : kind === 'guard' ? ' % of the plane gone' : ' % gone'); }
  if (kind === 'duel') { const m = MEET.find((x) => x[0] === a && x[1] === b && x[2] === state); return !m ? 'no rule for this one' : (m[3] ? nameOf(m[3] === 'a' ? a : b, m[3] === 'a' ? fa : foe(q)) + ' wins' : 'either may win') + `, ${m[4]} to ${m[5]} % left`; }
  return 'no rule for this one';
}
// kinds of fight in which nobody chooses how the target stands
const plain = (q) => q.kind === 'trade' || !!SHARE[q.kind] && q.kind !== 'salvo' && q.kind !== 'load';
// how the target stands, where there is a choice
const told = (q) => (statesOf(q.b).length < 2 || plain(q) ? '' : ', target ' + STANDS[q.state]);
// one line of the notes: enough to run the very same fight again
export const line = (q, r, say, note) => `${nameOf(q.a, q.fa)} (${q.a}) against ${nameOf(q.b, foe(q))} (${q.b})${told(q)}, ${WAYS[q.kind].toLowerCase()}, try ${q.seed}: ${r}; table: ${wanted(q)}. ${say}${note ? '. ' + note : ''}`;
// what the field looks like, and the curtain while it is being laid out
export const FIELD = { theme: 'clear', name: 'Test range', sub: '' }, fight = (q) => new Fight(q);
export class Wait {
  constructor(cfg, leave) { const q = cfg.range, d = this.el = el('div', '', '<p role="status"></p><div class="bar"><i></i></div><button class="key" hidden>Back to menu</button>'); d.id = 'lay'; this.say = d.querySelector('p'); this.say.textContent = `${nameOf(q.a, q.fa)} against ${nameOf(q.b, foe(q))}`; this.bar = d.querySelector('i'); this.go = d.querySelector('button'); this.go.onclick = leave; }
  progress(k) { this.bar.style.transform = `scaleX(${k})`; } marks() {} remove() { this.el.remove(); } fail(s) { this.say.textContent = s; this.go.hidden = false; }
}
export const FIRST = { kind: 'duel', a: 'tank', b: 'tank', state: 'front', fa: 0, seed: 1 };
// the match that shows a fight
export const outing = (q = FIRST) => ({ range: q, map: 0, credits: 0, seed: q.seed, arrive: false, sky: false, players: [0, 1].map((i) => i ? foe(q) : q.fa).map((f, i) => ({ faction: f, nat: 0, color: i && f === q.fa ? 3 : f, level: null, team: i, name: SIDES[f], start: i })) });
const notes = { get l() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, set l(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* a page without a memory */ } } };
export class RangeUI {
  constructor(g) {
    this.g = g; this.q = { ...g.cfg.range }; g.root.classList.add('ranging'); this.was = g.eng.side; g.eng.side = WIDE; g.speed = g.cfg.speed || 1;
    this.el = el('aside', 'paint', '<h2>Test range</h2><div class="set"></div><p class="no" role="status"></p><div class="two"><button class="key run">Start this fight</button><button class="key more" title="The same fight with other luck">Once more</button></div><div class="sp"></div><div class="res"><div class="t mono"></div><div class="w"></div></div><div class="say"><span>How does it feel?</span><div class="three"></div><textarea rows="2" maxlength="300" placeholder="What feels wrong, if anything" aria-label="Note"></textarea><p class="hint ok" role="status"></p><div class="two"><button class="key cp">Copy my notes</button><button class="key cl">Delete them</button></div></div><button class="key mn">Main menu</button>'); this.el.id = 'range'; g.root.append(this.el);
    const $ = (s) => this.el.querySelector(s), on = (s, f) => { $(s).onclick = () => { g.audio.click(); f(); }; }; this.$ = $;
    on('.run', () => this.start({ ...this.q, seed: 1 })); on('.more', () => this.start({ ...g.cfg.range, seed: g.cfg.range.seed + 1 })); on('.mn', () => { g.stop(); g.onExit(); }); on('.cp', () => this.copy()); on('.cl', () => { if (this.sure) { notes.l = []; this.sure = false; $('.cl').textContent = 'Delete them'; this.told('All notes are deleted.'); } else if (notes.l.length) { this.sure = true; $('.cl').textContent = 'Really delete?'; } });
    this.sp = SPEED.map((v) => { const b = el('button', 'key', '×' + ({ .25: '¼', .5: '½' }[v] || v)); b.onclick = () => { g.audio.click(); g.speed = v; this.speeds(); }; $('.sp').append(b); return [v, b]; });
    for (const t of ['Too fast', 'Just right', 'Too slow']) { const b = el('button', 'key', t); b.onclick = () => { g.audio.click(); this.note(t); }; $('.three').append(b); }
    for (const k of ['keydown', 'keyup']) $('textarea').addEventListener(k, (e) => e.stopPropagation()); // letters are orders everywhere else
    const f = g.fight, name = (i) => nameOf(i ? g.cfg.range.b : g.cfg.range.a, i ? foe(g.cfg.range) : g.cfg.range.fa); this.bars = [0, 1].map((i) => { const d = el('div', 'one', '<b></b><em class="mono"></em><div class="bar"><i></i></div>'); d.querySelector('b').textContent = (f.n?.[i] > 1 ? f.n[i] + ' × ' : '') + name(i); $('.res').insertBefore(d, $('.w')); return d; });
    this.speeds(); this.draw(); this.told(notes.l.length ? `${notes.l.length} noted so far.` : ''); const [x, z] = this.middle(); g.eng.look2(x, z, true); this.update(1);
  }
  dispose() { shut(); this.el.remove(); this.g.root.classList.remove('ranging'); this.g.eng.side = this.was; }
  middle() { const { A, B } = this.g.fight, m = (l, k) => l.reduce((s, u) => s + u[k], 0) / l.length; const { a, kind } = this.g.cfg.range; return kind === 'guard' ? [m(A, 'x'), m(A, 'z')] : UNITS[a]?.role ? [m(B, 'x'), m(B, 'z')] : [(m(A, 'x') + m(B, 'x')) / 2, (m(A, 'z') + m(B, 'z')) / 2]; }
  start(q) { this.g.start({ ...outing(q), speed: this.g.speed }); }
  speeds() { for (const [v, b] of this.sp) b.classList.toggle('on', v === this.g.speed); }
  told(s) { this.$('.ok').textContent = s; }
  // the choices. Whatever does not go together is put right on the way
  draw() {
    const q = this.q, S = this.$('.set'), row = (t, ...e) => { const l = el('label', '', `<span>${t}</span>`), d = el('div'); d.append(...e); l.append(d); return l; }, pick = (v, l, f) => { const s = sel(v, l); s.onchange = (e) => { f(e.target.value); this.draw(); }; return s; };
    const A = pool(q.fa, true), B = pool(foe(q)), has = (l, t) => l.some((x) => x[0] === t); if (!has(A, q.a)) q.a = 'tank'; if (!has(B, q.b)) q.b = 'tank'; const st = statesOf(q.b), ways = waysOf(q.a, q.b); if (!st.includes(q.state)) q.state = st[0]; if (ways.length && !ways.includes(q.kind)) q.kind = ways[0]; if (plain(q) && q.state !== st[0]) q.state = st[0];
    const rows = [row('Attacker', pick(q.fa, SIDES.map((s, i) => [i, s]), (v) => { q.fa = +v; }), pick(q.a, A, (v) => { q.a = v; })), row('Target', pick(foe(q), SIDES.map((s, i) => [i, s]), (v) => { q.fb = +v; }), pick(q.b, B, (v) => { q.b = v; }))]; if (st.length > 1 && !plain(q)) rows.push(row('It stands', pick(q.state, st.map((s) => [s, STANDS[s]]), (v) => { q.state = v; }))); if (ways.length) rows.push(row('Rules', pick(q.kind, ways.map((w) => [w, WAYS[w]]), (v) => { q.kind = v; })));
    S.replaceChildren(...rows); const ok = can(q.a, q.b, q.fa); this.$('.run').disabled = !ok; this.$('.no').textContent = ok ? '' : bld(q.a) && bld(q.b) ? 'Two positions never meet.' : 'The attacker cannot aim at this target.';
  }
  // how it went, in one piece
  get went() { const f = this.g.fight, r = f.over, [a, b] = f.left.map((v) => Math.round(v * 100)), k = this.g.cfg.range.kind; return k === 'sortie' ? `${100 - b} % gone, the plane keeps ${a} %` : SHARE[k] ? `${100 - b} % ${k === 'guard' ? 'of the plane ' : ''}gone` : (r ? '' : 'still going, ') + `${(r ? r.t : f.time).toFixed(1)} s` + (k === 'kill' ? (b ? `, ${b} % left` : `, ${f.hits} hits`) : `, attacker keeps ${a} %, target ${b} %`); }
  note(say) { const T = this.$('textarea'), l = notes.l; l.push(line(this.g.cfg.range, this.went, say, T.value.trim())); notes.l = l; T.value = ''; T.blur(); this.told(`Noted: ${say.toLowerCase()}. ${l.length} so far.`); }
  async copy() { const l = notes.l; if (!l.length) return this.told('Nothing noted yet.'); try { await navigator.clipboard.writeText(l.join('\n')); this.told(`${l.length} ${l.length > 1 ? 'notes' : 'note'} copied.`); } catch { this.told('The browser does not allow copying here.'); } }
  update(dt) {
    if ((this.t = (this.t || 0) - dt) > 0) return; this.t = .1; const f = this.g.fight, q = this.g.cfg.range, up = (l) => l.filter((u) => !u.dead).length; f.left.forEach((v, i) => { const d = this.bars[i], l = i ? f.B : f.A; d.querySelector('i').style.transform = `scaleX(${v})`; d.querySelector('em').textContent = `${Math.round(v * 100)} %` + (l.length > 1 ? `, ${up(l)} of ${l.length}` : ''); });
    this.$('.t').textContent = f.over || f.t0 ? (f.over ? f.over.t : f.time).toFixed(1) + ' s' : 'No shot yet'; const w = `${f.over ? 'Over. ' : ''}${WAYS[q.kind]}${told(q)}. Table: ${wanted(q)}.`; if (this.said !== w) this.$('.w').textContent = this.said = w;
  }
}
