// Final image: temporal upscaling, bloom, tone mapping, local contrast, grade and sharpening.
// The scene is drawn at a lower internal resolution with a sub-pixel camera shift that changes every frame. The resolve
// pass collects those shifted samples into a full-resolution history, so a still view ends up as sharp as a native render.
import * as THREE from 'three';
import { Pass } from 'postprocessing';
import { G } from './globals.js';

// Moving things tell the resolve pass where they were one frame ago. Alpha holds a number: 1 means "did not move", 2 and up is a row in
// a table (one long row, so that only the used part has to be sent) with the rigid transform that takes a point on the object back to its place in the previous frame. Half floats hold integers up to 2048.
export class Motion {
  constructor(rows = 2000) { this.rows = rows; this.n = 0; this.data = new Float32Array(rows * 12); this.tex = new THREE.DataTexture(this.data, rows * 3, 1, THREE.RGBAFormat, THREE.FloatType); this.I = new THREE.Matrix4(); }
  start() { this.n = 0; }
  // prev, cur: world matrices of the object; returns the number to put in alpha
  add(prev, cur) {
    const a = prev.elements, b = cur.elements; let d = 0; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(a[i] - b[i])); if (d < 1e-5 || d > 4 || this.n >= this.rows) return 1;
    const e = this.I.copy(cur).invert().premultiply(prev).elements, o = this.n * 12, D = this.data; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) D[o + r * 4 + c] = e[c * 4 + r]; return 2 + this.n++;
  }
  flush() { if (this.n) { this.tex.clearUpdateRanges(); this.tex.addUpdateRange(0, this.n * 12); this.tex.needsUpdate = true; } }
}
export const MOTION = new Motion();
// blending for see-through surfaces that must leave the packed motion below them alone
export const keepAlpha = (m, add) => { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; return m; };

const VERT = 'varying vec2 uv_; void main(){ uv_ = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const RT = (w = 4, h = 4) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

// The colour treatment of the final image. Shared, because small fast things (mud, sparks, tracers, rain) are drawn over the finished
// picture: the resolve pass would take anything that exists at a spot for a single frame for noise and average it away.
export const GRADE = Object.fromEntries(['exp_', 'sat', 'con', 'toe'].map((k) => [k, { value: 0 }]).concat(['lift', 'shad', 'high'].map((k) => [k, { value: new THREE.Vector3(1, 1, 1) }])));
export const OVER = { tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uLate: { value: 1 } }; // depth lookup for that layer, at output size
export const GRADE_GL = /* glsl */`uniform float exp_, sat, con, toe; uniform vec3 lift, shad, high;
      float L(vec3 c) { return dot(c, vec3(.25, .62, .13)); }
      vec3 aces(vec3 c) { c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .4329510) + .238081; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.); }
      // S-curve around middle grey, then cool shadows against warm light
      vec3 grade(vec3 c) { c = aces(c * exp_ / .6); float y = L(c); c = clamp(mix(vec3(y), c, sat) * lift, 0., 1.); vec3 cu = c * c * (3. - 2. * c); c = mix(c, cu, con); c = max(c - toe, 0.) / (1. - toe); y = L(c); return c * mix(shad, high, smoothstep(.04, .55, y)); }
      vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c)); }\n`;
export class OutPass extends Pass {
  constructor(look, o = {}) {
    super('OutPass'); this.needsSwap = false; this.needsDepthTexture = true; this.renderToScreen = true; this.n = 0; this.fresh = true; this.levels = 6; const U = (v) => ({ value: v });
    this.h = [RT(), RT()]; this.dn = Array.from({ length: this.levels }, () => RT()); this.up = Array.from({ length: this.levels - 1 }, () => RT());
    this.tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.tri.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.tri); this.oc = new THREE.Camera();
    const M = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VERT, fragmentShader: 'varying vec2 uv_;\n' + fragmentShader, uniforms });
    this.taa = M(/* glsl */`
      uniform sampler2D tC, tD, tH; uniform highp sampler2D tM; uniform vec2 iR, oR, jit; uniform mat4 uInv, uPrev; uniform float fresh;
      vec3 en(vec3 c) { c = c / (1. + max(c.r, max(c.g, c.b))); return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); }
      vec3 de(vec3 y) { vec3 c = vec3(y.x + y.y - y.z, y.x + y.z, y.x - y.y - y.z); c = max(c, 0.); return c / max(1. - max(c.r, max(c.g, c.b)), 1e-3); }
      void main() {
        // nearest rendered samples: weigh each one by how close it really lies to this output pixel
        vec2 p = uv_ * iR + jit; ivec2 b = ivec2(floor(p)), mx = ivec2(iR) - 1; vec3 sum = vec3(0.), m1 = vec3(0.), m2 = vec3(0.), lo = vec3(9.), hi = vec3(-9.); float ws = 0., near = 0., best = 0., mv = 1.; ivec2 mq = b; vec2 s = iR / oR;
        ivec2 side = ivec2(sign(fract(p) - .5)); if (side.x == 0) side.x = 1; if (side.y == 0) side.y = 1;
        // the cross of five plus the corner this pixel leans to: the three far corners add cost and nothing visible
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { if (x * y != 0 && (x != side.x || y != side.y)) continue;
          ivec2 q = clamp(b + ivec2(x, y), ivec2(0), mx); vec4 c4 = texelFetch(tC, q, 0); vec3 c = en(max(c4.rgb, 0.)); vec2 d = vec2(b + ivec2(x, y)) + .5 - p; float d2 = dot(d, d);
          float w = exp(-2.6 * d2); sum += c * w; ws += w; best = max(best, exp(-3.4 * d2 / (s.x * s.x)) ); float e = exp(-.7 * d2); m1 += c * e; m2 += c * c * e; near += e; lo = min(lo, c); hi = max(hi, c);
          if (c4.a > 1.5 && (mv < 1.5 || (x == 0 && y == 0))) { mv = c4.a; mq = q; } }
        vec3 cur = sum / ws; m1 /= near; vec3 sd = sqrt(max(m2 / near - m1 * m1, 0.));
        float z = texelFetch(tD, clamp(mq, ivec2(0), mx), 0).r; vec4 wp = uInv * vec4(vec3(uv_, z) * 2. - 1., 1.); wp /= wp.w;
        if (mv > 1.5) { int r = int(mv - 1.5) * 3; wp.xyz = vec3(dot(texelFetch(tM, ivec2(r, 0), 0), wp), dot(texelFetch(tM, ivec2(r + 1, 0), 0), wp), dot(texelFetch(tM, ivec2(r + 2, 0), 0), wp)); } vec4 pp = uPrev * wp; vec2 pu = pp.xy / pp.w * .5 + .5;
        vec2 vel = (uv_ - pu) * oR; float sp = length(vel);
        float off = max(fresh, step(.5, max(abs(pu.x - .5), abs(pu.y - .5))));
        // five-tap Catmull-Rom keeps the history crisp while the view scrolls
        vec2 hp = pu * oR, tc = floor(hp - .5) + .5, f = hp - tc, f2 = f * f, f3 = f2 * f; vec2 w0 = -.5 * f3 + f2 - .5 * f, w1 = 1.5 * f3 - 2.5 * f2 + 1., w3 = .5 * f3 - .5 * f2, w2 = 1. - w0 - w1 - w3, w12 = w1 + w2; vec2 t0 = (tc - 1.) / oR, t3 = (tc + 2.) / oR, t12 = (tc + w2 / w12) / oR;
        vec4 h; if (sp < .004) h = texture2D(tH, uv_); else { h = texture2D(tH, vec2(t12.x, t0.y)) * w12.x * w0.y + texture2D(tH, vec2(t0.x, t12.y)) * w0.x * w12.y + texture2D(tH, t12) * w12.x * w12.y + texture2D(tH, vec2(t3.x, t12.y)) * w3.x * w12.y + texture2D(tH, vec2(t12.x, t3.y)) * w12.x * w3.y; h /= w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y; }
        vec3 H = en(max(h.rgb, 0.)); float still = 1. - smoothstep(.02, 1.2, sp);
        float g = mix(1.25, 1.9, still); vec3 a0 = max(m1 - sd * g, lo - sd * .35 * still), a1 = min(m1 + sd * g, hi + sd * .35 * still); a0 = min(a0, cur); a1 = max(a1, cur);
        vec3 ce = (a0 + a1) * .5, ex = (a1 - a0) * .5 + 1e-4, v = H - ce, k = abs(v / ex); float mk = max(k.x, max(k.y, k.z)); if (mk > 1.) H = ce + v / mk;
        // a sample that hit this pixel squarely counts more; a clipped history is trusted less
        // the sign of the stored count says whether that spot showed something moving: ground just uncovered must not inherit the vehicle's colour
        float ha = texelFetch(tH, clamp(ivec2(hp), ivec2(0), ivec2(oR) - 1), 0).a, mov = mv > 1.5 ? 1. : 0.; if ((ha < 0. ? 1. : 0.) != mov) ha = sign(ha) * min(abs(ha), .35);
        float n = min(abs(ha) * (mk > 1. ? mix(.55, .8, still) : 1.), mix(14., 28., still)); if (off > .5) n = 0.; float w = max(best, .06); float a = w / (n + w); // when the light itself jumps (muzzle flash, explosion) all pixels must follow at the same pace, or a checker pattern shows
        a = mix(a, max(a, .5), smoothstep(1.4, 3.2, mk)); if (off > .5) a = 1.; a = max(a, .02);
        gl_FragColor = vec4(de(mix(H, cur, a)), min(n + w, 32.) * (mov > .5 ? -1. : 1.));
      }`, { tC: U(null), tD: U(null), tH: U(null), tM: U(MOTION.tex), iR: U(new THREE.Vector2()), oR: U(new THREE.Vector2()), jit: U(new THREE.Vector2()), uInv: U(new THREE.Matrix4()), uPrev: U(new THREE.Matrix4()), fresh: U(1) });
    // rgb carries the glow of bright things, alpha a blurred brightness for local contrast
    this.dm = M(/* glsl */`uniform sampler2D t; uniform vec2 e; uniform float first, thr; vec4 S(vec2 o) { return texture2D(t, uv_ + o * e); }
      vec4 K(vec4 c) { if (first > .5) { c = max(c, 0.); float l = max(c.r, max(c.g, c.b)); float k = max(0., l - thr) / max(l, 1e-4); float lu = dot(c.rgb, vec3(.25, .62, .13)) * thr; return vec4(min(c.rgb, 60.) * k / (1. + l * k * .06), lu); } return c; }
      void main() { vec4 a = K(S(vec2(-1., -1.))) + K(S(vec2(1., -1.))) + K(S(vec2(-1., 1.))) + K(S(vec2(1., 1.))), b = K(S(vec2(0.))); if (first > .5) { gl_FragColor = a * .2 + b * .2; gl_FragColor.a /= thr; return; } vec4 c = K(S(vec2(-2., 0.))) + K(S(vec2(2., 0.))) + K(S(vec2(0., -2.))) + K(S(vec2(0., 2.))); gl_FragColor = a * .15625 + b * .125 + c * .0625; }`, { t: U(null), e: U(new THREE.Vector2()), first: U(0), thr: U(1) });
    this.um = M(/* glsl */`uniform sampler2D t, lo; uniform vec2 e; uniform float r; vec4 S(vec2 o) { return texture2D(lo, uv_ + o * e); }
      void main() { vec4 a = S(vec2(-1., -1.)) + S(vec2(1., -1.)) + S(vec2(-1., 1.)) + S(vec2(1., 1.)), b = S(vec2(0., -1.)) + S(vec2(0., 1.)) + S(vec2(-1., 0.)) + S(vec2(1., 0.)); vec4 u = a * .0625 + b * .125 + S(vec2(0.)) * .25, d = texture2D(t, uv_); gl_FragColor = vec4(d.rgb + u.rgb * r, mix(d.a, u.a, .72)); }`, { t: U(null), lo: U(null), e: U(new THREE.Vector2()), r: U(.8) });
    this.fin = M(/* glsl */`uniform sampler2D t, tB; uniform vec2 e; uniform float bloom, white, sharp, clar, time;
` + GRADE_GL + /* glsl */`
      void main() {
        vec3 c = max(texture2D(t, uv_).rgb, 0.), n = max(texture2D(t, uv_ + vec2(0., e.y)).rgb, 0.), s = max(texture2D(t, uv_ - vec2(0., e.y)).rgb, 0.), w = max(texture2D(t, uv_ - vec2(e.x, 0.)).rgb, 0.), x = max(texture2D(t, uv_ + vec2(e.x, 0.)).rgb, 0.);
        // contrast-adaptive sharpening on brightness only: strong on soft detail, hands off edges that are already hard
        float lc = L(c), k = 1. / (1. + lc * exp_), a = lc * k, b0 = L(n), b1 = L(s), b2 = L(w), b3 = L(x); b0 /= 1. + b0 * exp_; b1 /= 1. + b1 * exp_; b2 /= 1. + b2 * exp_; b3 /= 1. + b3 * exp_;
        float lo = min(a, min(min(b0, b1), min(b2, b3))), hi = max(a, max(max(b0, b1), max(b2, b3))); float q = sqrt(clamp(min(lo, 1. / exp_ - hi) / max(hi, 1e-4), 0., 1.)) * sharp * -.2; float r = (a + (b0 + b1 + b2 + b3) * q) / (1. + 4. * q); r = clamp(r, lo * .92, hi * 1.06); c *= clamp(r / max(a, 1e-5), .4, 2.2);
        vec4 B = texture2D(tB, uv_); float bl = max(B.a, 1e-4), l = max(L(c), 1e-5); c *= clamp(pow(l / bl, clar), .62, 1.5);
        c = grade(c + B.rgb * bloom); float y = L(c);
        vec2 v = uv_ - .5; c *= 1. - dot(v * vec2(.8, 1.), v * vec2(.8, 1.)) * .55; c = mix(c, vec3(1., .97, .9), white);
        c = srgb(c);
        float g = fract(sin(dot(gl_FragCoord.xy + fract(time) * 61.7, vec2(12.9898, 78.233))) * 43758.5453); c += (g - .5) * (.010 + .012 * (1. - y)); gl_FragColor = vec4(c, 1.); }`,
      { t: U(null), tB: U(null), e: U(new THREE.Vector2()), ...GRADE, bloom: U(look.bloom ?? .06), white: U(0), sharp: U(o.sharp ?? .8), clar: U(look.clar ?? .22), time: U(0) }); GRADE.exp_.value = look.exp; GRADE.sat.value = look.sat; GRADE.con.value = look.con; GRADE.toe.value = look.toe; for (const k of ['lift', 'shad', 'high']) GRADE[k].value.set(...look[k]);
    this.fin.uniforms.white = U(0); this.pv = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.iv = new THREE.Matrix4(); this.j = [0, 0];
  }
  setDepthTexture(t) { this.taa.uniforms.tD.value = OVER.tDepth.value = t; }
  // internal size, output size; the history survives a change of the internal size
  sizes(iw, ih, ow, oh) { this.iw = iw; this.ih = ih; if (ow !== this.ow || oh !== this.oh) { this.ow = ow; this.oh = oh; this.h.forEach((t) => t.setSize(ow, oh)); this.fresh = true; } let w = iw, h = ih; for (let i = 0; i < this.levels; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.dn[i].setSize(w, h); if (i < this.levels - 1) this.up[i].setSize(w, h); } }
  setSize() {}
  // shift the camera by a fraction of an internal pixel; returns a function that undoes it
  jitter(cam) {
    const N = Math.max(8, Math.min(32, Math.ceil(8 * (this.ow / this.iw) ** 2))), i = this.n++ % N + 1, x = halton(i, 2) - .5, y = halton(i, 3) - .5; this.j[0] = x; this.j[1] = y; const e = cam.projectionMatrix.elements;
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.iv.copy(this.vp).invert(); this.taa.uniforms.uInv.value.copy(this.iv); this.taa.uniforms.uPrev.value.copy(this.pv); const a = e[8], b = e[9]; e[8] -= 2 * x / this.iw; e[9] -= 2 * y / this.ih; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    return () => { e[8] = a; e[9] = b; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); this.pv.copy(this.vp); };
  }
  draw(r, m, rt) { this.tri.material = m; r.setRenderTarget(rt); r.render(this.sc, this.oc); }
  render(r, input) {
    const ac = r.autoClear, sh = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; const T = this.taa.uniforms, [a, b] = this.h; T.tC.value = input.texture; T.tH.value = a.texture; T.iR.value.set(this.iw, this.ih); T.oR.value.set(this.ow, this.oh); T.jit.value.set(this.j[0], this.j[1]); T.fresh.value = this.fresh ? 1 : 0; this.fresh = false; this.draw(r, this.taa, b); this.h.reverse();
    const D = this.dm.uniforms; D.thr.value = 1.35 / this.fin.uniforms.exp_.value; let src = input; for (let i = 0; i < this.levels; i++) { D.t.value = src.texture; D.first.value = i ? 0 : 1; D.e.value.set(1 / src.width, 1 / src.height); this.draw(r, this.dm, this.dn[i]); src = this.dn[i]; }
    const V = this.um.uniforms; let lo = this.dn[this.levels - 1]; for (let i = this.levels - 2; i >= 0; i--) { V.t.value = this.dn[i].texture; V.lo.value = lo.texture; V.e.value.set(1 / lo.width, 1 / lo.height); this.draw(r, this.um, this.up[i]); lo = this.up[i]; }
    const F = this.fin.uniforms; F.t.value = b.texture; F.tB.value = this.up[0].texture; F.e.value.set(1 / this.ow, 1 / this.oh); F.time.value = G.uTime.value % 10; this.draw(r, this.fin, null); r.autoClear = ac; r.shadowMap.autoUpdate = sh; r.shadowMap.needsUpdate = nu;
  }
  dispose() { [...this.h, ...this.dn, ...this.up].forEach((t) => t.dispose()); [this.taa, this.dm, this.um, this.fin].forEach((m) => m.dispose()); this.tri.geometry.dispose(); }
}
