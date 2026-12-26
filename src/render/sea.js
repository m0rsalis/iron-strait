// What moves on the water: foam that hulls, torpedoes and shells leave behind (a map of the whole sea that slowly fades, read by the water
// shader), the waves a ship pushes along, and the dark shape of a boat under the surface.
import * as THREE from 'three';
import { G, COMMON } from './globals.js';
import { HALF } from '../sim/map.js';
import { SWELL_GLSL } from './swell.js';
const SIZE = 2048, MAXD = 64, LIFE = 15, SEA = .32; // pixels, ships at once, seconds until foam is gone, water level
const R = Math.random;
export class Sea {
  constructor(r, scene, world, ents) {
    this.r = r; this.w = world; this.en = ents; this.q = []; this.age = 0; this.left = 0; const raw = (o) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, side: THREE.DoubleSide, ...o });
    this.rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.clear(); G.uWake.value = this.rt.texture; this.cam = new THREE.Camera();
    // one more step towards nothing
    const full = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.fade = new THREE.Scene(); const fm = new THREE.Mesh(full, raw({ blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.01 / 255.); }' })); fm.frustumCulled = false; this.fade.add(fm);
    const quad = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const l = ['aA', 'aB'].map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); g.instanceCount = 0; return [g, ...l]; };
    [this.sg, this.sa, this.sb] = quad(400); this.st = new THREE.Scene(); const sm = new THREE.Mesh(this.sg, raw({ blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uNoise: G.uNoise }, vertexShader: `attribute vec4 aA, aB; varying vec2 vU, vP; varying float vS; void main(){ float c = cos(aA.z), s = sin(aA.z); vec2 q = position.xy * aB.xy; q = vec2(q.x * c + q.y * s, -q.x * s + q.y * c); vP = aA.xy + q; vU = position.xy; vS = aA.w; gl_Position = vec4(vP / ${HALF.toFixed(1)}, 0., 1.); }`, fragmentShader: 'uniform sampler2D uNoise; varying vec2 vU, vP; varying float vS; void main(){ float r = length(vU) + (texture2D(uNoise, vP * .11).r - .5) * .6; gl_FragColor = vec4(smoothstep(1., .25, r) * vS); }' })); sm.frustumCulled = false; this.st.add(sm);
    [this.dg, this.da, this.db] = quad(MAXD); { const p = [], ix = [], X = 10, Z = 24; for (let j = 0; j <= Z; j++) for (let i = 0; i <= X; i++) { p.push(i / X * 2 - 1, j / Z * 2 - 1, 0); if (i < X && j < Z) { const a = j * (X + 1) + i; ix.push(a, a + 1, a + X + 2, a, a + X + 2, a + X + 1); } } this.dg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.dg.setIndex(ix); } // fine enough to lie on the waves
    const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, uAmb: { value: this.amb = new THREE.Color(.5, .5, .5) } },
      // aA: x, z, heading, speed from 0 to 1. aB: half width, half length, how far it has dived, seed
      vertexShader: SWELL_GLSL + `uniform float uTime; uniform vec2 uWind; attribute vec4 aA, aB; varying vec2 vQ; varying vec3 vW; varying vec4 vB; varying float vS; void main(){ float c = cos(aA.z), s = sin(aA.z), hl = aB.y, bk = hl + 6. + aA.w * 26., wd = aB.x + 4. + aA.w * 15.; vec2 q = vec2(position.x * wd, mix(-bk, hl + 4., position.y * .5 + .5)); vQ = q; vB = aB; vS = aA.w; vec2 p = aA.xy + vec2(q.x * c + q.y * s, -q.x * s + q.y * c); vW = vec3(p.x, ${SEA} + .10 + swell(p, uWind, uTime).x, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
      fragmentShader: COMMON + /* glsl */`uniform vec3 uSunCol, uAmb; varying vec2 vQ; varying vec3 vW; varying vec4 vB; varying float vS;
        float web(vec2 p) { float a = 1. - abs(texture2D(uNoise, p).r * 2. - 1.), b = 1. - abs(texture2D(uNoise, p * 2.7 + .37).g * 2. - 1.); return a * .58 + b * .42; }
        void main(){ vec2 P = vW.xz; float hw = vB.x, hl = vB.y, dv = vB.z, n = texture2D(uNoise, P * .13 + vB.w).r - .5, n2 = texture2D(uNoise, P * .47 - uTime * .05).g - .5; vec2 q = vQ; q.x = abs(q.x);
          float fw = clamp((q.y / hl + .02) / 1.04, 0., 1.), w = hw * (1. - pow(fw, 2.2)) * smoothstep(-hl - .2, -hl + .6, q.y), out_ = q.y > hl ? length(vec2(q.x, q.y - hl)) : q.y < -hl ? length(vec2(max(0., q.x - hw), q.y + hl)) : q.x - w; float up = 1. - dv, raw = web(P * .072 + uTime * .0022) * .52 + web(P * .19 - uTime * .005) * .48; /* a finer web runs together into a milky sheet at this distance */
          float foam = smoothstep(.40 + vS * 1.1, .0, out_ + n * .8) * (.42 + .50 * vS) * smoothstep(.60, .84, raw + vS * .12);
          // two arms running out from the bow, steep and white at first
          float d = hl * .92 - q.y, arm = d * .30 + .25, a = abs(q.x - arm - n * (.5 + d * .05)), wide = .30 + d * .035; float crest = (1. - smoothstep(0., wide, a)) * smoothstep(-.3, .8, d) * exp(-d / (9. + vS * 16.)) * min(1., vS * 1.7); foam = max(foam, crest * (.16 + .84 * smoothstep(.52, .78, raw + .28 * exp(-d * .14))));
          float shade = smoothstep(wide * 2.4, 0., abs(q.x - arm + wide * 1.7)) * smoothstep(.5, 3., d) * exp(-d / 16.) * vS * .30; shade = max(shade, smoothstep(1.3, 0., out_) * .42);
          vec2 e = vec2(q.x / hw, vQ.y / hl) + vec2(n, n2) * .12; float body = smoothstep(1.12, .62, length(vec2(e.x, max(0., abs(e.y) - .72) / .30))), sail = smoothstep(1.1, .5, length(vec2(q.x / (hw * .5), (vQ.y - hl * .28) / (hl * .2)) + n2 * .3)); float dark = max(shade * up, (body * .50 + sail * .22) * dv); foam = foam * up * up + smoothstep(.8, .1, length(vQ - vec2(0., hl * .3)) + n) * dv * vS * .7;
          foam = clamp(foam, 0., .92); if (foam + dark < .006) discard; vec3 lit = uSunCol * .42 * cloudShadow(P) + uAmb * .75; float al = 1. - (1. - dark) * (1. - foam); vec3 c = applyWorld(vec3(.78, .81, .80) * lit, vW) * foam + vec3(.006, .013, .015) * dark * (1. - foam);
          if (uFowOn > .5) { float f = smoothstep(.1, .7, texture2D(uFow, mapUv(P)).r); c *= f; al *= f; } gl_FragColor = vec4(enc(c / max(al, .001)) * al, al); }` });
    this.dm = new THREE.Mesh(this.dg, dm); this.dm.frustumCulled = false; this.dm.renderOrder = 2.2; scene.add(this.dm);
  }
  clear() { const r = this.r, o = r.getRenderTarget(); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.setRenderTarget(o); }
  h(x, z) { return this.sw ? this.sw.h(x, z) : 0; }
  // foam on the water: place, heading, half width and half length in metres, strength
  foam(x, z, a, w, l, s) { if (this.q.length < 1200) this.q.push([x, z, a, w, l, s]); }
  ships(dt) {
    let n = 0; const A = this.da.array, B = this.db.array; for (const u of this.w.units) { if (u.d.cls !== 'ship' || !u.shown || n >= MAXD) continue; const s = this.en.state(u); if (s.off) continue; const m = this.en.modelOf(u), [hw, hl] = m.hull, sp = Math.min(1, u.spd / 13), dv = s.dv || 0, fx = Math.sin(s.hd), fz = Math.cos(s.hd); A.set([s.x, s.z, s.hd, sp], n * 4); B.set([hw, hl, dv, u.id * .37 % 1], n * 4); n++;
      if (u.spd > .6 && dv < .6) { const mv = Math.hypot(s.x - (s.wkx ?? s.x), s.z - (s.wkz ?? s.z)); if (s.wkx == null || mv > 12) { s.wkx = s.x; s.wkz = s.z; } else if (mv > .7) { const k = (.45 + .5 * sp) * (1 - dv); this.foam(s.x - fx * hl * .96, s.z - fz * hl * .96, s.hd, hw * .62, mv + 1.6, k); for (const e of [-1, 1]) this.foam(s.x - fx * hl * .7 + fz * hw * e, s.z - fz * hl * .7 - fx * hw * e, s.hd, .7, mv + 1.6, k * .62); s.wkx = s.x; s.wkz = s.z; } } }
    this.dg.instanceCount = n; this.dm.visible = n > 0; for (const a of [this.da, this.db]) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * 4); a.needsUpdate = true; }
  }
  update(dt) {
    this.ships(dt); const l = this.q.splice(0, 400), r = this.r; this.left -= dt; if (l.length) this.left = LIFE + 1; if (this.left < 0) return; this.age += dt; const step = LIFE / 255, run = this.age >= step; if (!run && !l.length) return; const o = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(this.rt);
    for (let i = 0; i < 4 && this.age >= step; i++) { this.age -= step; r.render(this.fade, this.cam); } if (this.age > step) this.age = 0;
    if (l.length) { const A = this.sa.array, B = this.sb.array; l.forEach(([x, z, a, w, h, s], i) => { A.set([x, z, a, s], i * 4); B.set([w, h, 0, 0], i * 4); }); this.sa.needsUpdate = this.sb.needsUpdate = true; this.sg.instanceCount = l.length; r.render(this.st, this.cam); } r.setRenderTarget(o); r.autoClear = ac;
  }
  dispose() { this.rt.dispose(); G.uWake.value = null; for (const s of [this.fade, this.st]) s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
}
