// Many cheap local lights. Each one is a camera-facing disc drawn after the scene: the surface behind every pixel is
// rebuilt from the depth buffer and brightened in proportion to its own colour, so lamps, headlights, fires and muzzle
// flashes fall on ground, walls and vehicles alike.
import * as THREE from 'three';
import { G, COMMON, CAM_RIGHT, CAM_UP, CAM_DIR } from './globals.js';
import { DEPTH } from './fx.js'; import { SWELL_GLSL } from './swell.js'; import { model } from './models.js'; import { sweep } from './entities.js'; import { lampsOf, shed, veil, blink, GLOW, KIND } from './lamps.js';
const MAX = 340, v = new THREE.Vector3();
export const shareLight = (n) => 1 / (1 + Math.max(0, n - 3) * .34);
// The quad a light is drawn on. A lamp that shines all round needs the whole disc. A beam only reaches into its cone, so the quad is laid
// around the outline of that cone on the screen: up to three quarters of the disc would be worked out for nothing.
export const QUAD = `attribute vec4 lP, lC, lD; uniform vec3 uCR, uCU; varying vec4 vP, vC, vD;
  vec3 corner() { vec2 a = vec2(-1.), b = vec2(1.), u = vec2(1., 0.); if (lD.w > -.5) { vec3 d = normalize(lD.xyz); vec2 q = vec2(dot(d, uCR), dot(d, uCU)); float l = length(q); if (l > .05) { u = q / l; float be = acos(min(l, 1.)), th = acos(lD.w), s = sin(min(th, 1.5708)); a = vec2(min(0., cos(min(3.1416, be + th))), -s); b = vec2(cos(max(0., be - th)), s); } }
    vec2 c = mix(a, b, position.xy * .5 + .5) * lP.w * 1.02 + position.xy * .3; return lP.xyz + uCR * (u.x * c.x - u.y * c.y) + uCU * (u.y * c.x + u.x * c.y); }\n`;
export class Lights {
  constructor(group, world, ents, night) {
    this.w = world; this.en = ents; this.night = night; this.n = 0; this.flashes = [];
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = ['lP', 'lC', 'lD'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.g = g;
    this.inv = { value: new THREE.Matrix4() };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor /* light adds up in a picture of its own, the last pass multiplies the surfaces with it */,
      uniforms: { ...G, ...DEPTH, uInv: this.inv, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uCD: { value: CAM_DIR } },
      vertexShader: QUAD + 'void main(){ vP = lP; vC = lC; vD = lD; gl_Position = projectionMatrix * viewMatrix * vec4(corner(), 1.); }',
      fragmentShader: COMMON + SWELL_GLSL + /* glsl */`uniform sampler2D uHeight; uniform highp sampler2D tDepth; uniform vec2 uRes; uniform mat4 uInv; uniform vec3 uCR, uCU, uCD; varying vec4 vP, vC, vD;
        /* half size: the middle of a small pixel is the corner where four big ones meet, and rounding would pick another of them in every row. So always take the same one, at its own place */ float dp(ivec2 q) { return texelFetch(tDepth, clamp(q * 2, ivec2(0), textureSize(tDepth, 0) - 1), 0).r; }
        void main(){ ivec2 u = ivec2(gl_FragCoord.xy); ivec2 ts = textureSize(tDepth, 0); float z0 = dp(u); /* no perspective: three steps along fixed directions lead to the place */ vec3 q0 = vec3((vec2(min(u * 2, ts - 1)) + .5) / vec2(ts), z0) * 2. - 1., p = uInv[0].xyz * q0.x + uInv[1].xyz * q0.y + uInv[2].xyz * q0.z + uInv[3].xyz; vec3 L = vP.xyz - p; float d2 = dot(L, L), R2 = vP.w * vP.w; if (d2 > R2) discard;
          // dark water mirrors a lamp (glints.js) and hardly glows itself: lit like ground it would lie there under a brown haze
          float wet = texture2D(uHeight, mapUv(p.xz)).r; if (wet < .2) wet = smoothstep(.2, -.2, wet) * smoothstep(.65, .35, abs(p.y - .32 - swell(p.xz, uWind, uTime).x)); else wet = 0.;
          // one-sided differences on the nearer neighbour keep normals clean along silhouettes
          float a = dp(u + ivec2(1, 0)) - z0, b = z0 - dp(u - ivec2(1, 0)), c = dp(u + ivec2(0, 1)) - z0, d = z0 - dp(u - ivec2(0, 1)); vec3 k0 = vec3(length(uInv[0].xyz) / float(ts.x), length(uInv[1].xyz) / float(ts.y), length(uInv[2].xyz)) * vec3(4., 4., 2.); /* metres for two pixels, and for the whole depth */ vec3 N = normalize(uCD + uCR * ((abs(a) < abs(b) ? a : b) * k0.z / k0.x) + uCU * ((abs(c) < abs(d) ? c : d) * k0.z / k0.y));
          float f = 1. - d2 / R2; f *= f; f *= mix(.32, 1., smoothstep(1., 26., d2)); /* a hull right beside its own fire must not bleach */ vec3 l = normalize(L); float nl = max(dot(N, l), 0.) * .68 + .32; float sp = 1.; if (vD.w > -.5) { float k = dot(-l, normalize(vD.xyz)); sp = smoothstep(vD.w, 1., k); sp *= sp * 1.5; }
          float fog = uFowOn > .5 ? smoothstep(.1, .7, texture2D(uFow, mapUv(p.xz)).r) : 1.; vec3 v = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); float gl = pow(max(dot(N, normalize(l + v)), 0.), 40.) * uWet * .7;
          gl_FragColor = vec4(vC.rgb * f * (nl + gl) * sp * fog * (1. - .78 * wet), 1.); }` });
    this.me = new THREE.Mesh(g, m); this.me.frustumCulled = false; this.me.renderOrder = 1; group.add(this.me);
  }
  // the highest point of a tall house: that is where its red lamp for aircraft stands
  tip(b) { const c = this.tips ||= new Map(); let t = c.get(b.id); if (t === undefined) { const lk = this.en.state(b).lk || this.en.look(b), p = model(b.type, lk.f).parts[0].geo.attributes.position; let m = 0; for (let i = 1; i < p.count; i++) if (p.getY(i) > p.getY(m)) m = i; const a = (lk.r || 0) * Math.PI / 2, C = Math.cos(a), S = Math.sin(a), x = p.getX(m), z = p.getZ(m); c.set(b.id, t = [b.x + x * C + z * S, b.y + p.getY(m) * (lk.up || 1) + .3, b.z + z * C - x * S]); } return t; }
  // position, radius, colour, strength, and for beams a direction with the cosine of the half angle
  add(x, y, z, r, c, i, dx = 0, dy = -1, dz = 0, cs = -1) { if (this.n >= MAX || i <= .01) return; i *= this.gain || 1; const j = this.n++ * 4, [P, C, D] = this.at.map((a) => a.array); P[j] = x; P[j + 1] = y; P[j + 2] = z; P[j + 3] = r; C[j] = c[0] * i; C[j + 1] = c[1] * i; C[j + 2] = c[2] * i; D[j] = dx; D[j + 1] = dy; D[j + 2] = dz; D[j + 3] = cs; }
  // flashes piling up on one spot share a budget, and darker themes (longer exposure) get proportionally less, so nothing whites out
  flash(x, y, z, r, c, i, t) { let n = 0; for (const f of this.flashes) { const d = Math.hypot(f.x - x, f.z - z); if (d < 16) n += f.i / 7 * f.t / f.T * (1 - d / 16); } i *= Math.min(1, 1.9 / (this.exp || 1.9)) / (1 + n * 1.6); if (this.flashes.length < 90) this.flashes.push({ x, y, z, r, c, i, t, T: t }); }
  update(dt, cam, fires) {
    this.n = 0; const w = this.w, en = this.en, T = G.uTime.value, k = this.night, dim = this.gain > 1.6; /* a truly dark night: weaker, warmer lamps, or pale ground under them turns white */ this.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    for (let i = this.flashes.length - 1; i >= 0; i--) { const f = this.flashes[i]; if (en.inView(f.x, f.z, f.r)) this.add(f.x, f.y, f.z, f.r, f.c, f.i * f.t / f.T); f.t -= dt; if (f.t <= 0) this.flashes.splice(i, 1); }
    // fires close together share their light: three burn at full strength, a whole field alight is hardly brighter than that
    const lit = fires.filter((f) => !(f.low > .6) && en.inView(f.x, f.z, 20)); /* the low flames at the rim of burning ground are lit by those in the middle */ for (const f of lit) { let n = 0; for (const o of lit) n += Math.max(0, 1 - Math.hypot(o.x - f.x, o.z - f.z) / 14) * Math.min(1, o.t / 8); const q = shareLight(n) * Math.min(1, f.t / 8) * (.8 + .25 * Math.sin(T * 13 + f.x) + .2 * Math.sin(T * 23.7 + f.z)); this.add(f.x, f.y + 1.7, f.z, 11 + f.s * 6, [1, .38, .11], 2.3 * (f.g ?? 1) * q * (.6 + .5 * Math.min(1, k))); }
    if (k > 0) {
      for (const b of w.blds) { if (b.build < 1 || !b.shown || !en.inView(b.x, b.z, 20)) continue; if (b.type === 'border') { const A = b.tur + sweep(b, T), X = Math.sin(A), Z = Math.cos(A), h = b.y + 9.8; this.add(b.x + X * .6, h, b.z + Z * .6, 50, [.92, .96, 1], 2.1 * k, X, -.40, Z, .935); this.add(b.x + X * .9, h, b.z + Z * .9, 3, [.92, .96, 1], 1.2 * k); continue; } const f = en.facOf(b), l = lampsOf(b.type, f); if (b.d.tall >= 20 && b.type !== 'panel') { const t = this.tip(b); if (t) this.add(t[0], t[1], t[2], 8, GLOW, 2.2 * blink(T, t[1]) * k); } if (!l.length) continue;
        if (b.p >= 0 && !w.powered(w.players[b.p]) && Math.sin(T * 9 + b.id) < .6) continue; const a = (b.face || 0) * Math.PI / 2, C = Math.cos(a), S = Math.sin(a), dk = dim ? .65 : 1; /* a turned building takes its lamps along */
        for (const q of l) { const [r, i, c, cs] = shed(q, f, T), o = q[0] === KIND.POST ? .8 : q[0] === KIND.WALL ? .7 : 0, x = q[1] + Math.sin(q[4]) * o, z = q[3] + Math.cos(q[4]) * o, u = q[0] === KIND.UP, h = veil(q[0]) / (u ? Math.hypot(q[5], q[6], q[7]) : 1); this.add(b.x + (o ? x : q[1]) * C + (o ? z : q[3]) * S, b.y + q[2] - (o ? .3 : 0), b.z + (o ? z : q[3]) * C - (o ? x : q[1]) * S, r, dim ? [c[0], c[1] * .89, c[2] * .75] : c, i * dk * k, u ? (q[5] * C + q[7] * S) * h : 0, u ? q[6] * h : -h, u ? (q[7] * C - q[5] * S) * h : 0, cs); } }
      // street lamps, and light spilling out of shop windows onto the pavement
      if (this.street && k > .7) for (const q of this.street) if (!q.gone && en.inView(q.x, q.z, 12)) this.add(q.x + Math.sin(q.ry) * 1.9, q.y + 7.1, q.z + Math.cos(q.ry) * 1.9, 17, dim ? [1, .56, .22] : [1, .64, .30], (dim ? 1.3 : 2.1) * k, 0, -1, 0, .22);
      if (this.fronts && k > .7) for (const q of this.fronts) if (q.b.hp > 0 && en.inView(q.x, q.z, 10)) this.add(q.x, q.b.y + 2.3, q.z, 9, q.c, 1.5 * k);
      // ships: a white light at the masthead, red to port, green to starboard, and a lamp over the after deck
      for (const u of w.units) { if (u.d.cls !== 'ship' || !u.shown || !en.inView(u.x, u.z, 26)) continue; const s = en.state(u); if ((s.dv ?? u.dive ?? 0) > .15) continue; /* by where the hull is, not by the order it got: it needs seconds to come up */ const hu = model(u.type, en.facOf(u)).hull, L = hu[1], W = hu[0]; if (!s.M) continue; const at = (x, y, z, r, c, i) => { v.set(x, y, z).applyMatrix4(s.M); this.add(v.x, v.y, v.z, r, c, i * k); }; at(0, 3.4 + L * .24, L * .06, 9 + L * .35, [1, .80, .52], .55); if (u.type !== 'sub') at(0, 3.6, -L * .32, 8, [1, .62, .30], .65); /* the bow points along z, so port is +x */ at(W * .5 + .3, 2.6, L * .16, 4.2, [1, .10, .05], .70); at(-W * .5 - .3, 2.6, L * .16, 4.2, [.08, 1, .30], .48); }
      for (const u of w.units) { if (u.d.cls !== 'veh' || u.inside || !u.shown || !en.inView(u.x, u.z, 14)) continue; const s = en.state(u); if (s.off) continue; const a = u.hd, X = Math.sin(a), Z = Math.cos(a); this.add(s.x + X * 2.6, u.y + 1.5, s.z + Z * 2.6, 19, [1, .80, .52], 1.35 * k, X, -.16, Z, .74); }
    }
    for (const a of this.at) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, this.n) * 4); a.needsUpdate = true; } this.g.instanceCount = this.n; this.me.visible = this.n > 0;
  }
}
