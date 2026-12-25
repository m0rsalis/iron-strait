// The landscape as a kept picture. Ground, woods, houses and street furniture do not move, so they are not drawn again sixty times a
// second: they are drawn once into square tiles at the full sharpness of the screen, several times over with a tiny shift until every
// edge is smooth, and then simply slid along while the view scrolls. Only what moves is drawn live on top of it.
// The camera looks straight along one direction without perspective, which is what makes a tile valid wherever it stands on the screen.
import * as THREE from 'three';
import { G, COMMON, ENC, CAM_DIR, CAM_RIGHT, CAM_UP } from './globals.js';
import { HALF, HN } from '../sim/map.js';

export const TILE = 512, PAD = 48, DIST = 500, NEAR = 20, FAR = 1000, FIRST = 5, FULL = 14; // px, px, m, m, m, passes before a tile may replace another, passes until it is finished
const MAP = 32; // the look-up picture that says where a tile lies; larger than the whole map is wide in tiles
const VERT = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
export const tri = () => { const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); m.frustumCulled = false; return m; };
// metres across and up the screen, the same for every view
export const sx = (x, z) => x * CAM_RIGHT.x + z * CAM_RIGHT.z, sy = (x, y, z) => x * CAM_UP.x + y * CAM_UP.y + z * CAM_UP.z;
// the point at height y that lies behind a spot on the screen plane
export const under = (X, Y, y, out = {}) => { const t = (y - CAM_UP.y * Y) / CAM_DIR.y; out.x = CAM_RIGHT.x * X + CAM_UP.x * Y + CAM_DIR.x * t; out.z = CAM_RIGHT.z * X + CAM_UP.z * Y + CAM_DIR.z * t; out.y = y; return out; };
// screen rectangle in metres around a box on the ground and the shadow it throws
export function rectOf(x, z, hw, hh, y0, y1, pad = 0) {
  const d = G.uSunDir.value, k = Math.min(3.2, 1 / Math.max(.2, d.y)), r = [1e9, 1e9, -1e9, -1e9], add = (a, b, c) => { const X = sx(a, c), Y = sy(a, b, c); r[0] = Math.min(r[0], X); r[1] = Math.min(r[1], Y); r[2] = Math.max(r[2], X); r[3] = Math.max(r[3], Y); };
  for (const i of [-1, 1]) for (const j of [-1, 1]) { const a = x + i * (hw + pad), c = z + j * (hh + pad); add(a, y0 - 1, c); add(a, y1, c); add(a - d.x * (y1 - y0) * k, y0, c - d.z * (y1 - y0) * k); } return r;
}
const hit = (r, X, Y, w) => r[0] < X + w && r[2] > X && r[1] < Y + w && r[3] > Y;

export class Plate {
  // host: fill(test) hands over the still things in a region, shadow(rect) and mirror(rect) draw what the tiles look up
  constructor(r, scene, host, look, o) {
    this.r = r; this.scene = scene; this.host = host; this.o = o; this.tiles = new Map(); this.queue = []; this.group = null; this.now = 0; this.K = 0; this.passes = 0; this.looks = { shadow: {}, mirror: {} }; this.stale = true; const U = (v) => ({ value: v });
    this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, NEAR, FAR); this.cam.position.copy(CAM_DIR).multiplyScalar(DIST); this.cam.lookAt(0, 0, 0); this.cam.layers.set(1); this.cam.updateMatrixWorld(); this.cam.matrixAutoUpdate = false;
    const n = TILE + PAD * 2; this.S = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(n, n, THREE.FloatType) }); this.S.scissorTest = true;
    this.im = new Uint8Array(MAP * MAP * 4); this.it = new THREE.DataTexture(this.im, MAP, MAP, THREE.RGBAFormat); this.q = tri(); this.sc = new THREE.Scene(); this.sc.add(this.q); this.oc = new THREE.Camera(); this.haze = new THREE.Color(look.haze);
    // one pass into its tile: shade gathers in corners and under eaves, then the pass is averaged with those before it
    this.ao = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 1, vertexShader: VERT,
      uniforms: { t: U(this.S.texture), d: U(this.S.depthTexture), uAt: U(new THREE.Vector2()), uS: U(1), uN: U(0), uK: U(13), uW: U(n) },
      fragmentShader: ENC + /* glsl */`uniform sampler2D t; uniform highp sampler2D d; uniform vec2 uAt; uniform float uS, uN, uK, uW;
        float z(vec2 p) { return texelFetch(d, ivec2(clamp(p, vec2(0.), vec2(uW * uS - 1.))), 0).r * ${(FAR - NEAR).toFixed(1)}; }
        void main(){ vec2 p = (gl_FragCoord.xy - uAt + ${PAD.toFixed(1)}) * uS; vec4 c = uS > .99 ? texelFetch(t, ivec2(p), 0) : texture2D(t, p / uW); float k = uK * uS, z0 = z(p);
          float a = z(p + vec2(1., 0.)) - z0, b = z0 - z(p - vec2(1., 0.)), e = z(p + vec2(0., 1.)) - z0, f = z0 - z(p - vec2(0., 1.)); vec3 n = normalize(vec3((abs(a) < abs(b) ? a : b) * k, (abs(e) < abs(f) ? e : f) * k, 1.));
          // two circles: a tight one for the foot of a wall, a wide one for the yard between two houses
          float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uN, vec2(.06711056, .00583715)))) * 6.2831853, o1 = 0., o2 = 0.;
          for (int i = 0; i < 14; i++) { bool wide = i > 5; float R = wide ? 3.5 : .9, g = wide ? (float(i - 6) + .5) / 8. : (float(i) + .5) / 6., th = ph + float(i) * 2.399963; vec2 q = vec2(cos(th), sin(th)) * sqrt(g) * R; vec3 v = vec3(q, z0 - z(p + q * k)); float vv = dot(v, v), s = max(0., dot(v, n) - .04) / (vv + .06) * max(0., 1. - vv / (R * R)) * R; if (wide) o2 += s; else o1 += s; }
          float ao = 1. / (1. + o1 / 6. * 1.5 + o2 / 8. * 2.1); ao = mix(ao, mix(1., ao, .55), c.a); /* where the sun falls there is less to take away */ gl_FragColor = clamp(vec4(enc(dec(c.rgb) * ao), c.a), 0., 1.); /* one bad number would stay in the average for good */ }` });
    this.zm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VERT, uniforms: this.ao.uniforms, fragmentShader: `uniform highp sampler2D d; uniform vec2 uAt; uniform float uS; void main(){ gl_FragColor = vec4(texelFetch(d, ivec2((gl_FragCoord.xy - uAt + ${PAD.toFixed(1)}) * uS), 0).r, 0., 0., 1.); }` });
    // lays the tiles under everything live and gives them what changes from moment to moment: drifting clouds, the shadows of whatever
    // moves, wheel tracks and scorch marks, fog of war, wind in the crowns
    const V = this.U = { ...G, tC: U(null), tZ: U(null), tI: U(this.it), uO: U(new THREE.Vector2()), uK: U(13), uRat: U(new THREE.Vector3()), uFlash: U(0), uShB: U(null), uShBM: U(new THREE.Matrix4()), uCan: U(null), uHz: U(this.haze), uSway: U(1), uCR: U(CAM_RIGHT), uCU: U(CAM_UP), uCD: U(CAM_DIR), uMud: U(new THREE.Vector3(.60, .52, .43)) };
    this.mat = new THREE.ShaderMaterial({ uniforms: V, depthTest: true, depthFunc: THREE.AlwaysDepth, vertexShader: VERT, fragmentShader: 'precision highp float; precision highp int;\n' + COMMON + /* glsl */`
      uniform highp sampler2D tZ, tC; uniform sampler2D tI, uShB, uCan, uHeight, uGround; uniform vec2 uO; uniform float uK, uFlash, uSway; uniform vec3 uRat, uHz, uCR, uCU, uCD, uMud, uSunDir; uniform mat4 uShBM;
      bool find(ivec2 p, out ivec2 q) { ivec2 t = ivec2(floor(vec2(p) / ${TILE.toFixed(1)})); vec4 s = texelFetch(tI, t & ${MAP - 1}, 0); q = ivec2(s.rg * 255. + .5) * ${TILE} + (p - t * ${TILE}); return s.a > .5; }
      vec3 at(vec2 p, float z) { return uCR * (p.x / uK) + uCU * (p.y / uK) + uCD * (${(DIST - NEAR).toFixed(1)} - z * ${(FAR - NEAR).toFixed(1)}); }
      void main(){ vec2 P = floor(gl_FragCoord.xy) + uO; ivec2 p = ivec2(P), q; if (!find(p, q)) { gl_FragColor = vec4(enc(uHz * .5), 1.); gl_FragDepth = 1.; return; }
        vec4 c = texelFetch(tC, q, 0); float z = texelFetch(tZ, q, 0).r; if (z > .9999) { gl_FragColor = vec4(c.rgb, 1.); gl_FragDepth = 1.; return; } vec3 w = at(P + .5, z); vec2 mu = mapUv(w.xz); float H = texture2D(uHeight, (mu * ${(HN - 1).toFixed(1)} + .5) / ${HN.toFixed(1)}).r, h = w.y - H;
        // crowns lean and swing with the gusts: the picture is bent by a few pixels, more towards the tops
        float can = texture2D(uCan, mu).r; if (can > .04 && h > .4) { float g = texture2D(uNoise, w.xz * .012 - uWind * uTime * .06).g, s = floor(w.x * .25) * .84 + floor(w.z * .25) * .68, k = min(h * h * .0052, h * .07) * smoothstep(.04, .4, can) * uSway;
          vec2 sw = uWind * k * ((g - .3) * 1.7 + .30 * sin(uTime * 1.5 + w.x * .21 + w.z * .17) * (.4 + g)) + vec2(sin(uTime * 2.9 + w.x * .9 + w.y * .8), cos(uTime * 2.3 + w.z * .9 + w.y * .7)) * min(h * .008, .07) * (.5 + g) * smoothstep(.04, .4, can) * uSway; vec2 d = vec2(dot(sw, uCR.xz), dot(sw, uCU.xz) * .6) * uK;
          vec2 e = P + .5 - d - .5, b = floor(e), f = e - b; f = smoothstep(.12, .88, f); ivec2 i = ivec2(b), q0, q1, q2, q3; bool ok = find(i, q0) && find(i + ivec2(1, 0), q1) && find(i + ivec2(0, 1), q2) && find(i + ivec2(1), q3);
          if (ok) { c = mix(mix(texelFetch(tC, q0, 0), texelFetch(tC, q1, 0), f.x), mix(texelFetch(tC, q2, 0), texelFetch(tC, q3, 0), f.x), f.y); z = texelFetch(tZ, f.x < .5 ? (f.y < .5 ? q0 : q2) : (f.y < .5 ? q1 : q3), 0).r; w = at(P + .5, z); } }
        vec3 C = dec(c.rgb); float a = min(c.a, .98), v = cloudShadow(w.xz); { vec4 s = uShBM * vec4(w + uSunDir * .10, 1.); v *= smoothSh(uShB, s.xyz, .0004); }
        if (v < .999 && a > .004) { vec3 x = uRat * (a / (1. - a)); C *= 1. - x / (1. + x) * (1. - v); }
        vec2 gw = texture2D(uGround, mu).rg; if (gw.r + gw.g > .01 && abs(h) < .7) { float e = .16; vec2 sd = normalize(uSunDir.xz) * e; float dl = texture2D(uGround, mapUv(w.xz + sd)).r - texture2D(uGround, mapUv(w.xz - sd)).r; float l = dot(C, vec3(.3, .59, .11)); vec3 m = mix(C, vec3(l), .35) * mix(uMud, vec3(.50, .47, .44), uSnow); C = mix(C, m, min(gw.r * 1.15, .92)) * (1. + dl * .55 * v * a * 1.6); C *= mix(vec3(1.), vec3(.115, .105, .10), clamp(gw.g * 1.1, 0., .93)); }
        C *= 1. + uFlash; if (uFowOn > .5) C = fowMix(C, w); gl_FragColor = vec4(enc(C), 1.); gl_FragDepth = z; }` });
    this.mesh = tri(); this.mesh.material = this.mat; this.mesh.renderOrder = -1000; scene.add(this.mesh); this.sun = null;
  }
  // K: pixels per metre. Everything kept so far is worthless when it changes.
  size(w, h, K) {
    const nx = Math.ceil(w / TILE) + 1, ny = Math.ceil(h / TILE) + 1, want = nx * ny + nx + ny + 6, ax = Math.min(16, Math.ceil(Math.sqrt(want))), ay = Math.ceil(want / ax); this.w = w; this.h = h; this.K = K;
    if (ax !== this.ax || ay !== this.ay) { this.ax = ax; this.ay = ay; this.C?.dispose(); this.Z?.dispose(); const o = { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; this.C = new THREE.WebGLRenderTarget(ax * TILE, ay * TILE, { ...o, type: THREE.HalfFloatType }); this.Z = new THREE.WebGLRenderTarget(ax * TILE, ay * TILE, { ...o, type: THREE.FloatType, format: THREE.RedFormat }); for (const t of [this.C, this.Z]) t.scissorTest = true; this.U.tC.value = this.C.texture; this.U.tZ.value = this.Z.texture; }
    this.U.uK.value = K; this.drop();
  }
  drop() { this.free = Array.from({ length: this.ax * this.ay }, (_, i) => [i % this.ax, Math.floor(i / this.ax)]); this.tiles.clear(); this.looks = { shadow: {}, mirror: {} }; if (this.group) this.settle(); }
  // Something still has changed. rect: where, in metres on the screen plane; apply: changes the still scene; done: the new picture is up.
  change(rect, apply, done) { this.queue.push({ rect, apply, done }); }
  settle() { const g = this.group; this.group = null; for (const c of g.items) c.done?.(); }
  slot(keep) { if (this.free.length) return this.free.pop(); let o = null; for (const t of this.tiles.values()) if (!keep.has(t.k) && !t.back && (!o || t.seen < o.seen)) o = t; if (!o) return null; this.tiles.delete(o.k); return o.s; }
  // ox, oy: lower left corner of the view in whole pixels; vx, vy: which way it is going
  update(ox, oy, vx, vy, budget) {
    this.now++; const T = TILE, U = this.U; U.uO.value.set(ox, oy); const i0 = Math.floor(ox / T), i1 = Math.floor((ox + this.w - 1) / T), j0 = Math.floor(oy / T), j1 = Math.floor((oy + this.h - 1) / T), vis = [], soon = [], keep = new Set(); const cx = (ox + this.w / 2) / T - .5, cy = (oy + this.h / 2) / T - .5;
    const a0 = i0 - (vx < 0 ? 1 : 0), a1 = i1 + (vx > 0 ? 1 : 0), b0 = j0 - (vy < 0 ? 1 : 0), b1 = j1 + (vy > 0 ? 1 : 0); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const k = i * 4096 + j; keep.add(k); (i >= i0 && i <= i1 && j >= j0 && j <= j1 ? vis : soon).push([k, i, j, (i - cx) ** 2 + (j - cy) ** 2]); }
    if (!this.group && this.queue.length) { // take over all changes at once; tiles on view are redrawn aside, the others forgotten
      const items = this.queue; this.queue = []; for (const c of items) c.apply?.(); this.stale = true; const l = []; for (const t of [...this.tiles.values()]) { if (!items.some((c) => hit(c.rect, t.i * T / this.K, t.j * T / this.K, T / this.K))) continue; if (keep.has(t.k) && t.n > 0) l.push(t); else { this.free.push(t.s); this.tiles.delete(t.k); } }
      this.group = { items, tiles: [] }; for (const t of l) { const s = this.slot(keep); if (s) { t.back = s; t.bn = 0; this.group.tiles.push(t); } else { t.n = 0; } } if (!this.group.tiles.length) this.settle();
    }
    if (this.group) { const g = this.group; for (const t of g.tiles.slice()) if (!keep.has(t.k)) { g.tiles.splice(g.tiles.indexOf(t), 1); this.free.push(t.back, t.s); this.tiles.delete(t.k); } if (!g.tiles.length) this.settle(); }
    // What the tiles look up (sun shadows, mirror image) covers a patch wider than the view. Each is renewed on its own when the view nears
    // the rim, if possible a little early and never both in one frame, so that scrolling does not stumble.
    // It lies ahead of the way the view is going; tiles not yet on view wait until it covers them.
    const m = T / this.K, L = this.looks, over = (A, i, j) => A && i * m >= A[0] && j * m >= A[1] && (i + 1) * m <= A[2] && (j + 1) * m <= A[3]; {
      const x0 = ox / this.K, y0 = oy / this.K, x1 = x0 + this.w / this.K, y1 = y0 + this.h / this.K, sgn = Math.sign, ax = 1.4 * m * sgn(vx), ay = 1.4 * m * sgn(vy), M = 2.65 * m, ask = (v) => (v > 0 ? 2.25 : 1.1) * m, holds = (A, l, b, r, t) => A && x0 - l >= A[0] && y0 - b >= A[1] && x1 + r <= A[2] && y1 + t <= A[3]; let did = 0;
      for (const k of ['shadow', 'mirror']) { const l = L[k]; if (this.stale) l.stale = true; const hard = !over(l.R, i0, j0) || !over(l.R, i1, j1); if (hard || !did && (l.stale || !holds(l.R, ask(-vx), ask(-vy), ask(vx), ask(vy)))) { l.R = [x0 - M + ax, y0 - M + ay, x1 + M + ax, y1 + M + ay]; l.stale = false; this.host.region(k, l.R); did++; } } this.stale = false; if (did && this.now > 3) budget = 0; }
    const get = ([k, i, j]) => { let t = this.tiles.get(k); if (!t) { const s = this.slot(keep); if (!s) return null; t = { k, i, j, s, n: 0, seen: 0, back: null, bn: 0 }; this.tiles.set(k, t); } t.seen = this.now; return t; }; const V = [], W = []; for (const e of vis) { const t = get(e); if (t) { t.d = e[3]; V.push(t); } } for (const e of soon) { if (!over(L.shadow.R, e[1], e[2]) || !over(L.mirror.R, e[1], e[2])) continue; const t = get(e); if (t) { t.d = 9 + e[3]; W.push(t); } }
    this.did = 0; for (const t of V) if (!t.n) { this.pass(t, t.s, 0, .5); t.n = .5; } const quiet = (t) => !t.back && !this.queue.some((c) => hit(c.rect, t.i * T / this.K, t.j * T / this.K, T / this.K));
    while (budget-- > 0) {
      let b = null, w = 1e9; for (const t of V) if (t.n < 1 && t.d < w) { b = t; w = t.d; } if (b) { this.pass(b, b.s, 0, 1); b.n = 1; continue; }
      if (this.group) { const t = this.group.tiles.reduce((a, q) => (q.bn < a.bn ? q : a)); this.pass(t, t.back, t.bn, 1); t.bn++; if (this.group.tiles.every((q) => q.bn >= FIRST)) { for (const q of this.group.tiles) { this.free.push(q.s); q.s = q.back; q.n = q.bn; q.back = null; } this.settle(); } continue; }
      w = 1e9; for (const t of W) { const v = t.n * 3 + t.d * .1; if (t.n < 4 && v < w && quiet(t)) { b = t; w = v; } } for (const t of V) { const v = t.n + 1.5 + t.d * .02; if (t.n < FULL && v < w && quiet(t)) { b = t; w = v; } } if (!b) break; const n = b.n < 1 ? 0 : b.n; this.pass(b, b.s, n, 1); b.n = n + 1;
    }
    this.im.fill(0); for (const t of V) if (t.n) { const o = ((t.j & (MAP - 1)) * MAP + (t.i & (MAP - 1))) * 4; this.im[o] = t.s[0]; this.im[o + 1] = t.s[1]; this.im[o + 3] = 255; } this.it.needsUpdate = true;
  }
  // one picture of a tile, shifted by a fraction of a pixel; n: how many are already in it; s: half size for a quick first look
  pass(t, slot, n, s) {
    const r = this.r, K = this.K, c = this.cam, jx = n ? (.5 + n * .7548777) % 1 - .5 : 0, jy = n ? (.5 + n * .5698403) % 1 - .5 : 0, x = t.i * TILE - PAD + jx, y = t.j * TILE - PAD + jy, N = TILE + PAD * 2, m = Math.round(N * s); c.left = x / K; c.right = (x + N) / K; c.bottom = y / K; c.top = (y + N) / K; c.updateProjectionMatrix();
    const R = [x / K, y / K, (x + N) / K, (y + N) / K]; this.host.tile(R, n); this.S.viewport.set(0, 0, m, m); this.S.scissor.set(0, 0, m, m); r.setRenderTarget(this.S); r.setClearColor(this.hz ||= new THREE.Color(...['r', 'g', 'b'].map((k) => Math.sqrt(this.haze[k] / (1 + Math.max(this.haze.r, this.haze.g, this.haze.b))))), 0); r.clear(); G.uJit.value = (n * 7 + 3) % 64; r.render(this.scene, c);
    const U = this.ao.uniforms, ax = slot[0] * TILE, ay = slot[1] * TILE; U.uAt.value.set(ax, ay); U.uS.value = s; U.uN.value = n; U.uK.value = K; this.ao.blendAlpha = 1 / (n + 1); this.C.viewport.set(ax, ay, TILE, TILE); this.C.scissor.set(ax, ay, TILE, TILE); this.q.material = this.ao; r.setRenderTarget(this.C); r.render(this.sc, this.oc);
    if (!n) { this.Z.viewport.set(ax, ay, TILE, TILE); this.Z.scissor.set(ax, ay, TILE, TILE); this.q.material = this.zm; r.setRenderTarget(this.Z); r.render(this.sc, this.oc); } this.passes++; this.did++;
  }
  dispose() { for (const t of [this.S, this.C, this.Z, this.it]) t?.dispose(); this.S.depthTexture.dispose(); for (const m of [this.ao, this.zm, this.mat]) m.dispose(); this.q.geometry.dispose(); }
}
