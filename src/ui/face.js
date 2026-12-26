// The picture of a player: choosing a part of a photo, and keeping what is known about the players in a list. The photo itself never leaves this computer,
// only the colours of the 128 by 128 dots that are left of it.
import { el } from './hud.js';
import { sign, insignia } from './profile.js';
export const SIDE = 128;
const VIEW = 256, MOST = 1024, btn = (cls, text, f) => { const b = el('button', cls); b.textContent = text; b.onclick = f; return b; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return [c, x]; };
// a file as a canvas of a handy size, made smaller step by step, which keeps it smooth
export async function photo(file) {
  if (file.size > 40e6) throw new Error('This file is too big.'); let b; try { b = await createImageBitmap(file); } catch { throw new Error('This file cannot be read as a picture.'); } let w = b.width, h = b.height; if (Math.min(w, h) < 16 || Math.max(w, h) / Math.min(w, h) > 20) { b.close(); throw new Error('This picture is too small or too narrow.'); }
  const k = Math.min(1, MOST / Math.min(w, h)), W = Math.round(w * k), H = Math.round(h * k); let src = b; for (;;) { const nw = Math.max(W, Math.ceil(w / 2)), nh = Math.max(H, Math.ceil(h / 2)), [c, x] = canvas(nw, nh); x.fillStyle = '#2a2f24'; x.fillRect(0, 0, nw, nh); x.drawImage(src, 0, 0, w, h, 0, 0, nw, nh); src = c; w = nw; h = nh; if (w === W && h === H) break; } b.close(); return src;
}
// the chosen square of it as bare colours
export function dots(src, x, y, side) { let [c, g] = canvas(SIDE * 4, SIDE * 4); g.drawImage(src, x, y, side, side, 0, 0, SIDE * 4, SIDE * 4); for (const n of [2, 1]) { const [d, q] = canvas(SIDE * n, SIDE * n); q.drawImage(c, 0, 0, SIDE * n, SIDE * n); c = d; g = q; } const a = g.getImageData(0, 0, SIDE, SIDE).data, out = new Uint8Array(SIDE * SIDE * 3); for (let i = 0, j = 0; i < a.length; i += 4) { out[j++] = a[i]; out[j++] = a[i + 1]; out[j++] = a[i + 2]; } return out; }
// Moving and zooming a photo in a square window. done(colours or null)
export function cropper(src, done) {
  const d = el('div', 'crop'), [c, g] = canvas(VIEW, VIEW), z = el('input'), least = Math.min(src.width, src.height); let side = least, x = (src.width - side) / 2, y = (src.height - side) / 2, at = null;
  const draw = () => { x = Math.max(0, Math.min(src.width - side, x)); y = Math.max(0, Math.min(src.height - side, y)); g.drawImage(src, x, y, side, side, 0, 0, VIEW, VIEW); }, zoom = (s) => { s = Math.max(Math.min(least, 48), Math.min(least, s)); x += (side - s) / 2; y += (side - s) / 2; side = s; z.value = 100 * least / side; draw(); };
  c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Your photo. Drag it or use the arrow keys to move it'); z.type = 'range'; z.min = 100; z.max = Math.max(101, Math.min(600, 100 * least / 48)); z.value = 100; z.setAttribute('aria-label', 'Zoom'); z.oninput = () => zoom(100 * least / z.value);
  // on the window, not on the canvas: the lobby may be drawn anew in the middle of it
  const move = (e) => { if (!at) return; const k = side / c.getBoundingClientRect().width; x = at.x - (e.clientX - at.px) * k; y = at.y - (e.clientY - at.py) * k; draw(); }, up = () => { at = null; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  c.onpointerdown = (e) => { e.preventDefault(); c.focus(); at = { px: e.clientX, py: e.clientY, x, y }; addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); }; c.onwheel = (e) => { e.preventDefault(); zoom(side * 1.0015 ** e.deltaY); };
  c.onkeydown = (e) => { const s = side / 32, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (!m) return; e.preventDefault(); x += m[0]; y += m[1]; draw(); };
  const t = el('div', 'side'), g2 = el('div', 'two'), hint = el('p', 'hint'); hint.textContent = 'Drag the photo to move it. Only this square is sent, as a small picture of 128 by 128 dots; the photo stays on your computer. Everybody can see the picture.'; g2.append(btn('key', 'Use this picture', () => { up(); done(dots(src, x, y, side)); }), btn('key', 'Cancel', () => { up(); done(null); })); const l = el('label', 'zoom', 'Zoom'); l.append(z); t.append(hint, l, g2); d.append(c, t); draw(); return d;
}
// asks for a file; f(file) if one is chosen
export function choose(f) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif,image/heic'; i.onchange = () => { if (i.files[0]) f(i.files[0]); }; i.click(); }
// What is known about the players in a list: { name, pic, rank } by their public number. Asked for together, kept for a minute
class People {
  constructor() { this.m = new Map(); this.due = new Set(); }
  get(id) { return this.m.get(id)?.v || null; }
  // done is called when there is something new
  want(ids, done) { const t = Date.now(); let some = false; for (const id of ids) if (id && !this.due.has(id) && t - (this.m.get(id)?.t ?? -1e9) > 60000) { this.due.add(id); some = true; } if (some) { this.done = done; this.timer ||= setTimeout(() => this.ask(), 50); } }
  async ask() { this.timer = 0; const ids = [...this.due].slice(0, 20), t = Date.now(); try { const r = await fetch('/account/players?ids=' + ids.join(), { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (!r.ok) throw 0; const { l } = await r.json(); for (const id of ids) this.m.set(id, { t, v: l.find((p) => p.id === id) || null }); } catch { for (const id of ids) this.m.set(id, { t, v: this.get(id) }); } for (const id of ids) this.due.delete(id); if (this.due.size) this.timer = setTimeout(() => this.ask(), 50); this.done?.(); }
  forget(id) { this.m.delete(id); }
  know(l) { const t = Date.now(); for (const v of l) this.m.set(v.id, { t, v }); }
}
export const people = new People();
// a small sign of a player with the rank, which opens the profile
export function chip(id, name, open) { const p = people.get(id), b = el('button', 'chip'); b.append(sign(p?.name || name, p?.pic)); if (p) b.append(insignia(p.rank.n)); b.title = `${p?.name || name}${p ? ', ' + p.rank.name : ''}: show the profile`; b.setAttribute('aria-label', b.title); b.onclick = () => open(id); return b; }
