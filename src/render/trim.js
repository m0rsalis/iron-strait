// Leaves out of a model what this camera can never show. It looks down at one angle and never turns, so the underside of a hull, the
// inner side of its wheels and whatever is buried in the armour are never seen, whichever way the vehicle is heading. Every triangle is
// painted in its own colour, the model is looked at from all sides and on every slope, and what never shows is dropped. After that
// triangles are joined as long as nothing moves by more than a fraction of a pixel. Shadows and the mirror keep their own version.
import * as THREE from 'three'; import { MeshoptSimplifier as MS } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { CAM_DIR } from './globals.js'; import { model } from './models.js'; import { UNITS, mayHave, armyOf, playerOf } from '../sim/data.js';
const W = 10, H = 6, S = 256, TILT = .40; // 60 headings, in turn on level ground and leaning 23 degrees to each of four sides
let rt = null, buf = null, mat = null, sc = null, cam = null;
export const ready = MS.ready;
export function free() { rt?.dispose(); mat?.dispose(); rt = buf = mat = sc = cam = null; }
// which of the first n / 3 triangles can be seen at all
export function seen(r, geo, n) {
  if (!rt) { rt = new THREE.WebGLRenderTarget(W * S, H * S, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); buf = new Uint8Array(W * H * S * S * 4); sc = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400); cam.position.copy(CAM_DIR).multiplyScalar(200); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.FrontSide, vertexShader: 'in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; flat out int vI; void main(){ vI = gl_VertexID / 3 + 1; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; flat in int vI; out vec4 o; void main(){ o = vec4(vI & 255, (vI >> 8) & 255, (vI >> 16) & 255, 255) / 255.; }' }); }
  const P = geo.attributes.position, I = geo.index.array, a = new Float32Array(n * 3), b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, I[i]).toArray(a, i * 3); b.expandByPoint(v); } const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), m = new THREE.Mesh(g, mat), c = b.getCenter(new THREE.Vector3()), R = b.getSize(v).length() / 2 + .05; m.frustumCulled = false; m.matrixAutoUpdate = false; sc.add(m); cam.left = cam.bottom = -R; cam.right = cam.top = R; cam.updateProjectionMatrix();
  const keep = [r.getRenderTarget(), r.getClearColor(new THREE.Color()), r.getClearAlpha(), r.autoClear], Q = new THREE.Matrix4(), T = new THREE.Matrix4(), side = new THREE.Vector3(CAM_DIR.z, 0, -CAM_DIR.x).normalize(), fro = new THREE.Vector3(CAM_DIR.x, 0, CAM_DIR.z).normalize(); r.setRenderTarget(rt); r.setClearColor(0, 0); rt.scissorTest = false; rt.viewport.set(0, 0, W * S, H * S); r.setRenderTarget(rt); r.clear(); r.autoClear = false;
  for (let k = 0; k < W * H; k++) { const t = k % 5; Q.identity(); if (t) Q.makeRotationAxis(t < 3 ? side : fro, t & 1 ? TILT : -TILT); m.matrix.copy(Q).multiply(T.makeRotationY(k / (W * H) * Math.PI * 2)).multiply(T.makeTranslation(-c.x, -c.y, -c.z)); m.matrixWorldNeedsUpdate = true; rt.viewport.set((k % W) * S, Math.floor(k / W) * S, S, S); r.setRenderTarget(rt); r.render(sc, cam); }
  r.readRenderTargetPixels(rt, 0, 0, W * S, H * S, buf); r.setRenderTarget(keep[0]); r.setClearColor(keep[1], keep[2]); r.autoClear = keep[3]; sc.remove(m); g.dispose();
  const out = new Uint8Array(n / 3), px = new Uint32Array(buf.buffer); let last = 0; for (let i = 0; i < px.length; i++) { const q = px[i]; if (q !== last && q) out[(q & 0xffffff) - 1] = 1; last = q; } return out;
}
// Shape, colour, place on the skin and joint a corner belongs to: what may not be blurred when triangles are joined, and how much each counts.
const KEEP = [['normal', 3, .018], ['aCol', 3, .025], ['aUv', 3, 1.4], ['aEdge', 1, .010], ['aBone', 1, 1]];
// A soldier is 30 pixels tall and made of a hundred loose bits, which the careful way cannot join. Here whatever lies close together is merged,
// but only within one limb and one material: nothing stretches when he walks and no colour strays.
// A merged triangle that would reach across two patches of the painted skin takes one single colour: that of the middle of a triangle its first corner belonged to (the rim of a patch is mixed with the empty skin around it).
const PART = .4;
function figure(geo, ix) {
  const g = geo.attributes, P = new Float32Array(g.position.array), by = new Map(), out = [], wide = [], far = (a, b) => Math.hypot(g.aUv.getX(a) - g.aUv.getX(b), g.aUv.getY(a) - g.aUv.getY(b)) > .05, at = (i) => g.aBone.getX(i) + '|' + Math.round(g.aEdge.getX(i) * 2) /* the kind of cloth */ + '|' + [0, 1, 2, 3].map((c) => Math.round(g.aMat.getComponent(i, c) * 20)).join() + '|' + [0, 1, 2].map((c) => Math.round(g.aCol.getComponent(i, c) * 40)).join() + '|' + g.aUv.getZ(i);
  for (let i = 0; i < ix.length; i += 3) { const a = at(ix[i]), t = [ix[i], ix[i + 1], ix[i + 2]]; if (at(t[1]) !== a || at(t[2]) !== a) { out.push(...t); continue; } let l = by.get(a); if (!l) by.set(a, l = []); l.push(...t); }
  for (const l of by.values()) { if (l.length < 72) { out.push(...l); continue; } /* it is given its own corners only: of several in one place it returns just any */ const own = [...new Set(l)], no = new Map(own.map((v, i) => [v, i])), s = MS.simplifySloppy(Uint32Array.from(l, (v) => no.get(v)), Float32Array.from({ length: own.length * 3 }, (_, i) => P[own[i / 3 | 0] * 3 + i % 3]), 3, null, Math.max(24, Math.round(l.length * PART / 3) * 3), 1)[0].map((v) => own[v]); for (let i = 0; i < s.length; i += 3) (g.aUv.getZ(s[i]) >= 0 && (far(s[i], s[i + 1]) || far(s[i], s[i + 2])) ? wide : out).push(s[i], s[i + 1], s[i + 2]); }
  const mid = new Map(); for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) if (!mid.has(ix[i + k])) mid.set(ix[i + k], [0, 1, 2].map((c) => (g.aUv.getComponent(ix[i], c) + g.aUv.getComponent(ix[i + 1], c) + g.aUv.getComponent(ix[i + 2], c)) / 3));
  const n = g.position.count, m = wide.length; if (m) for (const k in g) { const o = g[k], z = o.itemSize, A = new o.array.constructor((n + m) * z); A.set(o.array.subarray(0, n * z)); for (let i = 0; i < m; i++) { const v = wide[i]; for (let c = 0; c < z; c++) A[(n + i) * z + c] = k === 'aUv' ? mid.get(wide[i - i % 3])[c] : o.array[v * z + c]; } geo.setAttribute(k, new THREE.BufferAttribute(A, z, o.normalized)); }
  for (let i = 0; i < m; i++) out.push(n + i); return new Uint32Array(out);
}
// A wheel turns (see tyres.js), so what is hidden now comes round: of the pieces that repeat along its rim all stay as soon as one is seen anywhere.
export function wheels(geo, ix, s) {
  const P = geo.attributes.position, U = geo.attributes.aUv, by = new Map(); if (!U) return;
  for (let t = 0; t < s.length; t++) { const z = U.getZ(ix[t * 3]); if (z > -1.5) continue; const r = -z - (z < -3.5 ? 4 : 2), k = [0, 1, 2].map((c) => { const v = ix[t * 3 + c], x = U.getX(v); return Math.round((P.getX(v) - x) * Math.sign(x) * 200) + ',' + Math.round(Math.hypot(P.getY(v) - r, P.getZ(v) - U.getY(v)) * 200); }).sort().join(); let q = by.get(k); if (!q) by.set(k, q = [0, []]); q[0] |= s[t]; q[1].push(t); }
  for (const [on, l] of by.values()) if (on) for (const t of l) s[t] = 1;
}
// Gun barrels, rods and rails: pieces of their own that are long and no thicker than a good arm. The distance anything may move is as large as their radius, so whole tubes
// were folded flat and the muzzle hung in the air. Their corners stay where they are.
export function thin(geo, ix) {
  const P = geo.attributes.position.array, n = P.length / 3, up = new Int32Array(n).fill(-1), at = new Map(), lock = new Uint8Array(n), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (const i of ix) if (up[i] < 0) { const k = (Math.round(P[i * 3] * 500) + 8192) * 268435456 + (Math.round(P[i * 3 + 1] * 500) + 8192) * 16384 + Math.round(P[i * 3 + 2] * 500) + 8192, j = at.get(k); if (j === undefined) at.set(k, up[i] = i); else up[i] = j; }
  for (let i = 0; i < ix.length; i += 3) { const a = top(ix[i]); up[top(ix[i + 1])] = a; up[top(ix[i + 2])] = a; }
  const box = new Map(); for (const i of ix) { const k = top(i); let b = box.get(k); if (!b) box.set(k, b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]); for (let c = 0; c < 3; c++) { const v = P[i * 3 + c]; if (v < b[c * 2]) b[c * 2] = v; if (v > b[c * 2 + 1]) b[c * 2 + 1] = v; } }
  const slim = new Set(); for (const [k, b] of box) { const s = [b[1] - b[0], b[3] - b[2], b[5] - b[4]].sort((a, b) => a - b); if (s[1] < .34 && s[2] > .3 && s[2] > s[1] * 2.2) slim.add(k); } if (!slim.size) return null; for (const i of ix) if (slim.has(top(i))) lock[i] = 1; return lock;
}
// err: how far anything may move, in metres; see: also leave out what is never seen
export function trim(r, geo, err, see) {
  const L = geo.userData.draw, old = geo.index.array, n = L[0][1], keep = n - (geo.userData.fine || 0) /* what lies flat on the surface, such as a badge, would be merged into it: it stays as it is */; let ix = [], fine = []; const s = see && seen(r, geo, n), Z = geo.attributes.aUv, rolls = (t) => Z && Z.getZ(old[t * 3]) < -1.1; if (s) wheels(geo, old, s); for (let t = 0; t < n / 3; t++) if (!s || s[t]) (t * 3 < keep && !rolls(t) /* unevenly joined, a wheel would wobble */ ? ix : fine).push(old[t * 3], old[t * 3 + 1], old[t * 3 + 2]);
  const g = geo.attributes, c = g.position.count, on = KEEP.filter(([k]) => g[k]), W = on.flatMap(([, s, f]) => Array(s).fill(f)), A = new Float32Array(c * W.length); let k = 0; for (const [q, s] of on) for (let j = 0; j < s; j++, k++) for (let i = 0; i < c; i++) A[i * W.length + k] = g[q].getComponent(i, j);
  [ix] = MS.simplifyWithAttributes(new Uint32Array(ix), new Float32Array(g.position.array), 3, A, W.length, W, g.aBone ? null : thin(geo, ix), 0, err, ['ErrorAbsolute']);
  if (g.aBone && g.aUv && g.aMat && g.aCol) ix = figure(geo, ix);
  if (fine.length) { const all = new Uint32Array(ix.length + fine.length); all.set(ix); all.set(fine, ix.length); ix = all; }
  const X = new old.constructor(ix.length + L[1][1]); X.set(ix); X.set(old.subarray(L[1][0], L[1][0] + L[1][1]), ix.length); geo.setIndex(new THREE.BufferAttribute(X, 1)); geo.setDrawRange(0, ix.length); geo.userData.draw = [[0, ix.length], [ix.length, L[1][1]]]; geo.userData.trim = [n / 3, ix.length / 3];
}
// Every unit, once. Aircraft bank, ships roll over when they sink and turrets fly off burning tanks: those can show any side and are only simplified.
export function* trimAll(r, w) {
  const all = new Set([0, 1, ...w.players.map(armyOf)]); // captured and neutral things use the first army of a side
  for (const t in UNITS) for (const f of all) { const d = UNITS[t]; if (!mayHave(d, playerOf(f)) || d.cls === 'inf') continue; /* a soldier bends: what his arm covers now is in plain sight later */ const m = model(t, f); for (const p of m.parts) { const L = p.geo.userData.draw; if (!L || L[0][0] || p.geo.userData.trim || p.spin && p.spin !== 'tur') continue; trim(r, p.geo, m.inf ? .03 : .08, d.cls === 'veh' && !d.alt && !p.spin); yield; } } free();
}
