// The sheets of what only one army has (public/armies): a line drawing of the model itself, in ink on old paper, as if it came out of a folder nobody
// should have opened. What is hidden is drawn faintly, as on a wire model. In a page of the dev server, once the game has loaded: (await import('/tools/maps/blueprints.js')).sheet('tos') gives a canvas; save it as JPEG.
import * as THREE from 'three';
import { model } from '/src/render/models.js';
import { UNITS, BUILDINGS, NATIONS, armyOf } from '/src/sim/data.js';

export const W = 960, H = 600; const S = 2.5, INK = '#2b2f36';
// how each sheet is marked, in the language of the army that is looking at the thing. l: the length of the real one in metres, w: its width, h: its height
// hull: draws the hull anew. The one in the game was taken from photographs: right from the camera, but its many small folds turn into scribble here
export const SHEETS = {
  stealth: { mark: 'TOP SECRET', no: 'TO 1F-117A-1', l: 20.09, w: 13.2, el: 38, az: 32 }, harrier: { mark: 'SECRET', no: 'AP 101B-0603', l: 14.27, w: 7.7, el: 34, az: 36 },
  arv: { mark: 'GEHEIM', no: 'TDv 2320/012', l: 7.68, w: 3.25 }, redoubt: { mark: 'SECRET DÉFENSE', no: 'MAT 1085', el: 30 },
  tos: { mark: 'СОВ. СЕКРЕТНО', no: 'Экз. № 3', l: 9.5, w: 3.6 }, dana: { mark: 'TAJNÉ', no: 'Děl-27-14', l: 11.16, w: 3 },
  border: { mark: 'GEHEIME VERSCHLUSSSACHE', no: 'GVS 085/417', h: 11, el: 18 }, hoplite: { mark: 'TAJNE', no: 'Egz. nr 2', l: 17.42, el: 30, az: 36 },
  ikv: { mark: 'HEMLIG', no: 'M7786-001441', l: 8.84, w: 3 }, sav57: { mark: 'SALAINEN', no: 'Kpl. 4', l: 8.48, w: 3.27 }, nm116: { mark: 'HEMMELIG', no: 'TH 9-1116', l: 5.49, w: 2.98 }, leo1: { mark: 'HEMMELIGT', no: 'HTK 185-03', l: 9.54, w: 3.37, hull: leopard },
};
// The hull of a Leopard 1 for its sheet, in the place and size b of the one in the game: z forward, all measures as shares of half its length, its height and half its width
function leopard(b) {
  const g = new THREE.Group(), L = (b.max.z - b.min.z) / 2, H = b.max.y - Math.max(0, b.min.y), X = (b.max.x - b.min.x) / 2, z0 = (b.max.z + b.min.z) / 2, add = (geo, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo); m.position.set(x * X, y * H, z0 + z * L); g.add(m); return m; };
  const box = (w, h, l, x, y, z) => add(new THREE.BoxGeometry(w * X, h * H, l * L), x, y, z), wheel = (r, w, x, y, z) => { const c = add(new THREE.CylinderGeometry(r * H, r * H, w * X, 28), x, y, z); c.rotation.z = Math.PI / 2; return c; };
  // an outline seen from the side, [z, y]..., drawn out to the width w
  const side = (pts, w, x = 0) => { const q = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z * L, y * H))), e = new THREE.ExtrudeGeometry(q, { depth: w * X, bevelEnabled: false }); e.translate(0, 0, -w * X / 2); e.rotateY(Math.PI / 2); return add(e, x); };
  side([[.99, .56], [.80, .2], [-.90, .2], [-1, .42], [-1, .9], [-.1, .9], [.45, .86]], 1.16); // between the tracks
  { const P = [[1, .62, .90], [1, .62, -.99], [.84, .98, -.97], [.84, .98, -.06], [.84, .92, .0], [.84, .90, .46]], T = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]], v = [], at = (i, s) => [P[i][0] * X * s, P[i][1] * H, z0 + P[i][2] * L], tri = (...t) => v.push(...t.flat()); for (const [a, c, d] of T) { tri(at(a, 1), at(c, 1), at(d, 1)); tri(at(a, -1), at(d, -1), at(c, -1)); } for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri(at(i, 1), at(i, -1), at(j, 1)); tri(at(j, 1), at(i, -1), at(j, -1)); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); e.computeVertexNormals(); g.add(new THREE.Mesh(e)); } // over them, leaning in
  for (const s of [-1, 1]) {
    const R0 = .17, k = L / H, P = []; /* the track: round the front wheel, round the drive wheel, along the ground */ for (let i = 0; i <= 14; i++) { const a = -.9 + i / 14 * 2.6; P.push([.84 + Math.cos(a) * R0 / k, .37 + Math.sin(a) * R0]); } for (let i = 0; i <= 14; i++) { const a = 1.45 + i / 14 * 2.6; P.push([-.85 + Math.cos(a) * R0 / k, .37 + Math.sin(a) * R0]); } P.push([-.64, .02], [.62, .02]); side(P, .30, s * .80);
    for (let i = 0; i < P.length; i++) { const [az, ay] = P[i], [bz, by] = P[(i + 1) % P.length], d = Math.hypot((bz - az) * L, (by - ay) * H), n = Math.max(1, Math.round(d / (.045 * L))); for (let q = 0; q < n; q++) { const m = box(.33, .035, .022, s * .80, ay + (by - ay) * q / n, az + (bz - az) * q / n); m.rotation.x = -Math.atan2((by - ay) * H, (bz - az) * L); } }
    for (let i = 0; i < 7; i++) for (const [q, w] of [[.215, .36], [.15, .38], [.06, .41]]) wheel(q, w, s * .80, .235, .60 - i * .2); for (const z of [.84, -.85]) for (const [q, w] of [[.14, .36], [.06, .40]]) wheel(q, w, s * .80, .37, z);
    for (let i = 0; i < 6; i++) box(.02, .24, .268, s * .985, .52, .70 - i * .28); box(.16, .012, 1.9, s * .92, .635, -.05); // skirts of rubber, mudguards
    for (let i = 0; i < 9; i++) box(.03, .018, .2, s * .93, .70 + i * .022, -.86); box(.1, .1, .34, s * .87, .84, .1); wheel(.05, .1, s * .62, .78, .68).rotation.set(Math.PI / 2, 0, 0); box(.2, .03, .07, s * .5, .99, -.35); // grilles of the exhaust, boxes, headlights
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 13; i++) box(.56, .016, .012, (j - .5) * .66, .99, -.52 - i * .03); box(1.3, .012, .012, 0, .99, -.46); { const h = add(new THREE.CylinderGeometry(.19 * X, .19 * X, .03 * H, 30), .36, .925, .28); h.rotation.x = .05; } for (const a of [-.07, 0, .07]) box(.1, .05, .03, .36 + a * 1.6, .94, .42 - Math.abs(a) * .3); // engine deck, the driver's hatch and his periscopes
  return g;
}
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
  const o = SHEETS[type], f = NATIONS.findIndex((l) => l.some((n) => n.own === type)), nat = NATIONS[f].findIndex((n) => n.own === type), d = UNITS[type] || BUILDINGS[type], name = Array.isArray(d.name) ? d.name[f] : d.name, army = armyOf({ faction: f, nat }), w = W * S, h = H * S, c = canvas(w, h), x = c.getContext('2d'), r = rnd(type.length * 977 + type.charCodeAt(0) * 31);
  await Promise.all(['400 40px "Saira Stencil One"', '500 40px "IBM Plex Mono"'].map((q) => document.fonts.load(q, 'АбčÉ1'))); paper(x, w, h, r); const { g } = parts(type, army); if (o.hull) { const b = new THREE.Box3().setFromObject(g.children[0]); g.remove(g.children[0]); g.add(o.hull(b)); g.updateMatrixWorld(true); } const box = new THREE.Box3().setFromObject(g);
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
