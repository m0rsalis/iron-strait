// The sheets of what only one army has (public/armies): a line drawing of the model itself, in ink on old paper, as if it came out of a folder nobody
// should have opened. What is hidden is drawn faintly, as on a wire model. In a page of the dev server, once the game has loaded: (await import('/tools/maps/blueprints.js')).sheet('tos') gives a canvas; save it as JPEG.
import * as THREE from 'three';
import { model } from '/src/render/models.js';
import { UNITS, BUILDINGS, NATIONS } from '/src/sim/data.js';

export const W = 960, H = 600; const S = 2.5, INK = '#2b2f36';
// how each sheet is marked, in the language of the army that is looking at the thing. l: the length of the real one in metres, w: its width, h: its height
export const SHEETS = {
  stealth: { mark: 'TOP SECRET', no: 'TO 1F-117A-1', l: 20.09, w: 13.2, el: 38, az: 32 }, harrier: { mark: 'SECRET', no: 'AP 101B-0603', l: 14.27, w: 7.7, el: 34, az: 36 },
  arv: { mark: 'GEHEIM', no: 'TDv 2320/012', l: 7.68, w: 3.25 }, redoubt: { mark: 'SECRET DÉFENSE', no: 'MAT 1085', el: 30 },
  tos: { mark: 'СОВ. СЕКРЕТНО', no: 'Экз. № 3', l: 9.5, w: 3.6 }, dana: { mark: 'TAJNÉ', no: 'Děl-27-14', l: 11.16, w: 3 },
  border: { mark: 'GEHEIME VERSCHLUSSSACHE', no: 'GVS 085/417', h: 11, el: 18 }, hoplite: { mark: 'TAJNE', no: 'Egz. nr 2', l: 17.42, el: 30, az: 36 },
};
const rnd = (s) => () => ((s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 4294967296, V = (...a) => new THREE.Vector3(...a);
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
let R;
// The parts of the model as they stand in the game, without what is only added in some places
function parts(type, army) {
  const m = model(type, army), g = new THREE.Group(); for (const p of m.parts) { if (p.spin === 'rig' || p.shape >= 0 || p.load) continue; const me = new THREE.Mesh(p.geo); if (p.pivot) me.position.set(...p.pivot); g.add(me); } g.updateMatrixWorld(true); return { g, m };
}
// one view as three pictures: the outline filled in, the lines that can be seen, and all lines
function view(g, dir, w, h, box, pad = .9, ground = false) {
  R ||= new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(w, h, false); R.setClearColor(0, 0); R.clippingPlanes = ground ? [new THREE.Plane(V(0, 1, 0), -.01)] : [];
  const c = box.getCenter(V()), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 400); cam.position.copy(c).addScaledVector(dir, 150); cam.up.set(0, 1, 0); if (Math.abs(dir.y) > .99) cam.up.set(1, 0, 0); cam.lookAt(c); cam.updateMatrixWorld();
  const e = [1e9, -1e9, 1e9, -1e9], q = V(); g.traverse((o) => { const P = o.geometry?.attributes.position; if (P) for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse); e[0] = Math.min(e[0], q.x); e[1] = Math.max(e[1], q.x); e[2] = Math.min(e[2], q.y); e[3] = Math.max(e[3], q.y); } });
  const k = Math.min(w * pad / (e[1] - e[0]), h * pad / (e[3] - e[2])), cx = (e[0] + e[1]) / 2, cy = (e[2] + e[3]) / 2; Object.assign(cam, { left: cx - w / 2 / k, right: cx + w / 2 / k, top: cy + h / 2 / k, bottom: cy - h / 2 / k }); cam.updateProjectionMatrix();
  const sc = new THREE.Scene(), junk = [], fill = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 }), line = new THREE.LineBasicMaterial({ color: 0 }), F = new THREE.Group(), L = new THREE.Group(); sc.add(F, L);
  g.traverse((o) => { if (!o.isMesh) return; const f = new THREE.Mesh(o.geometry, fill), ed = new THREE.EdgesGeometry(o.geometry, 24), l = new THREE.LineSegments(ed, line); for (const x of [f, l]) { x.matrixAutoUpdate = false; x.matrix.copy(o.matrixWorld); x.frustumCulled = false; } junk.push(ed); F.add(f); L.add(l); });
  const shot = () => { R.render(sc, cam); const o = canvas(w, h); o.getContext('2d').drawImage(R.domElement, 0, 0); return o; }, out = {}; L.visible = false; out.mask = shot(); L.visible = true; fill.colorWrite = false; out.seen = shot(); F.visible = false; out.all = shot(); junk.forEach((j) => j.dispose()); fill.dispose(); line.dispose();
  out.at = (p) => { const s = p.clone().project(cam); return [(s.x + 1) / 2 * w, (1 - s.y) / 2 * h]; }; return out;
}
// ink: the lines a little thicker than one point, the outline thicker still
function ink(x, v, px, py, fine = 1, bold = 2.4) {
  const w = v.mask.width, h = v.mask.height, tint = (src, a, off) => { const o = canvas(w, h), c = o.getContext('2d'); for (const [i, j] of off) c.drawImage(src, i, j); c.globalCompositeOperation = 'source-in'; c.fillStyle = INK; c.fillRect(0, 0, w, h); x.globalAlpha = a; x.drawImage(o, px, py); x.globalAlpha = 1; };
  const ring = (r, n = 16) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * r, Math.sin(i / n * 6.283) * r]); tint(v.all, .17, [[0, 0]]); tint(v.seen, .86, [[0, 0], [fine * .6, 0], [0, fine * .6]]);
  const o = canvas(w, h), c = o.getContext('2d'); for (const [i, j] of ring(bold)) c.drawImage(v.mask, i, j); c.globalCompositeOperation = 'destination-out'; c.drawImage(v.mask, 0, 0); tint(o, .95, [[0, 0]]);
}
// paper from a file that has been in a cellar: fibres, a fold down the middle, damp at the edges, two holes
function paper(x, w, h, r) {
  x.fillStyle = '#cfc09a'; x.fillRect(0, 0, w, h); const blot = (n, a, lo, hi, c) => { for (let i = 0; i < n; i++) { const px = r() * w, py = r() * h, s = lo + r() * (hi - lo), g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, `rgba(${c},${a * r()})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px - s, py - s, 2 * s, 2 * s); } };
  blot(70, .16, w * .08, w * .3, '232,220,186'); blot(50, .12, w * .05, w * .24, '122,92,48'); x.lineWidth = 1; for (let i = 0; i < 5200; i++) { const px = r() * w, py = r() * h, a = r() * 6.3, l = 4 + r() * 16; x.strokeStyle = r() < .5 ? `rgba(90,68,38,${r() * .13})` : `rgba(250,242,216,${r() * .16})`; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  for (const [f, c] of [[-1.5, 'rgba(255,248,224,.35)'], [1.5, 'rgba(70,50,24,.34)']]) { x.fillStyle = c; x.fillRect(0, h * .5 + f, w, 2.4); x.fillRect(w * .5 + f, 0, 2.4, h); } for (const [px, py, l] of [[w * .5, h * .5, w * .09]]) { const g = x.createRadialGradient(px, py, 0, px, py, l); g.addColorStop(0, 'rgba(250,240,212,.4)'); g.addColorStop(1, 'rgba(250,240,212,0)'); x.fillStyle = g; x.fillRect(px - l, py - l, 2 * l, 2 * l); }
  const e = x.createRadialGradient(w / 2, h / 2, h * .42, w / 2, h / 2, w * .64); e.addColorStop(0, 'rgba(84,58,24,0)'); e.addColorStop(1, 'rgba(84,58,24,.5)'); x.fillStyle = e; x.fillRect(0, 0, w, h); for (const y of [h * .36, h * .64]) { x.fillStyle = '#14160f'; x.beginPath(); x.arc(w * .026, y, h * .021, 0, 7); x.fill(); x.strokeStyle = 'rgba(70,48,20,.5)'; x.lineWidth = 3; x.stroke(); }
}
const num = (v, side) => v.toFixed(2).replace(/0$/, '').replace('.', side) + ' m';
export async function sheet(type) {
  const o = SHEETS[type], f = NATIONS.findIndex((l) => l.some((n) => n.own === type)), nat = NATIONS[f].findIndex((n) => n.own === type), d = UNITS[type] || BUILDINGS[type], name = Array.isArray(d.name) ? d.name[f] : d.name, w = W * S, h = H * S, c = canvas(w, h), x = c.getContext('2d'), r = rnd(type.length * 977 + type.charCodeAt(0) * 31);
  await Promise.all(['400 40px "Saira Stencil One"', '500 40px "IBM Plex Mono"'].map((q) => document.fonts.load(q, 'АбčÉ1'))); paper(x, w, h, r); const { g } = parts(type, f + 2 * nat), box = new THREE.Box3().setFromObject(g);
  // frame and a faint grid, as on squared drawing paper
  x.strokeStyle = 'rgba(60,62,60,.10)'; x.lineWidth = 2; const m = .055 * w; for (let i = m; i <= w - .03 * w + 1; i += w * .0305) { x.beginPath(); x.moveTo(i, .04 * h); x.lineTo(i, .96 * h); x.stroke(); } for (let j = .04 * h; j <= .96 * h + 1; j += w * .0305) { x.beginPath(); x.moveTo(m, j); x.lineTo(.97 * w, j); x.stroke(); } x.strokeStyle = INK; x.globalAlpha = .8; x.lineWidth = 4; x.strokeRect(m, .04 * h, .97 * w - m, .92 * h); x.globalAlpha = 1;
  const el = (o.el ?? 27) * Math.PI / 180, az = (o.az ?? 38) * Math.PI / 180, dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), tall = !!o.h, A = tall ? [.5, .06, .46, .73] : d.cls === 'air' ? [.24, .045, .71, .62] : [.17, .045, .78, .68]; ink(x, view(g, dir, Math.round(A[2] * w), Math.round(A[3] * h), box, .94, !d.cls), A[0] * w, A[1] * h, 2, 5);
  // the small view from the side, with the measure of the real thing under it
  const B = tall ? [.09, .22, .26, .60] : [.085, .675, .37, .20], v = view(g, V(1, 0, 0), Math.round(B[2] * w), Math.round(B[3] * h), box, .96, !d.cls); ink(x, v, B[0] * w, B[1] * h, 1, 3);
  x.strokeStyle = x.fillStyle = INK; x.lineWidth = 3; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `500 ${.047 * h}px "IBM Plex Mono"`; const [x0, y0] = v.at(V(0, box.min.y, box.max.z)), [x1, y1] = v.at(V(0, box.max.y, box.min.z)), ar = (px, py, a) => { x.beginPath(); x.moveTo(px, py); for (const t of [-.3, .3]) x.lineTo(px + Math.cos(a + t) * 22, py + Math.sin(a + t) * 22); x.fill(); }, seg = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[2], p[3]); x.stroke(); }, dot = f || nat > 1 ? ',' : '.';
  if (o.l) { const ya = B[1] * h + y0 + 34, a = B[0] * w + Math.min(x0, x1), b = B[0] * w + Math.max(x0, x1), t = num(o.l, dot), q = x.measureText(t).width / 2 + 16; seg(a, ya - 24, a, ya + 14); seg(b, ya - 24, b, ya + 14); seg(a, ya, (a + b) / 2 - q, ya); seg((a + b) / 2 + q, ya, b, ya); ar(a, ya, 0); ar(b, ya, Math.PI); x.fillText(t, (a + b) / 2, ya); }
  if (o.h) { const xa = B[0] * w + Math.max(x0, x1) + 40, a = B[1] * h + y1, b = B[1] * h + y0; seg(xa - 26, a, xa + 14, a); seg(xa - 26, b, xa + 14, b); seg(xa, a, xa, b); ar(xa, a, Math.PI / 2); ar(xa, b, -Math.PI / 2); x.save(); x.translate(xa + 42, (a + b) / 2); x.rotate(-Math.PI / 2); x.fillText(num(o.h, dot), 0, 0); x.restore(); }
  // title block
  x.textAlign = 'right'; x.font = `500 ${.062 * h}px "IBM Plex Mono"`; x.fillText(name, .955 * w, .862 * h, .46 * w); x.font = `500 ${.043 * h}px "IBM Plex Mono"`; x.globalAlpha = .75; x.fillText(o.no, .955 * w, .92 * h); x.globalAlpha = 1;
  // the stamp: red, crooked and not evenly inked
  const st = canvas(w, h), s = st.getContext('2d'); s.font = `400 ${(o.mark.length > 14 ? .062 : .085) * h}px "Saira Stencil One", Impact`; const tw = s.measureText(o.mark).width, sh = (o.mark.length > 14 ? .1 : .13) * h; s.translate(m + 60 + tw / 2 + 30, .135 * h); s.rotate(-.045); s.strokeStyle = s.fillStyle = '#a3271e'; s.lineWidth = 9; s.strokeRect(-tw / 2 - 34, -sh / 2, tw + 68, sh); s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText(o.mark, 0, 6); s.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { s.globalAlpha = r() * .7; s.beginPath(); s.arc((r() - .5) * (tw + 90), (r() - .5) * sh * 1.2, 1 + r() * r() * 9, 0, 7); s.fill(); } x.globalCompositeOperation = 'multiply'; x.globalAlpha = .86; x.drawImage(st, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  const out = canvas(W, H), z = out.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(c, 0, 0, W, H); return out;
}
