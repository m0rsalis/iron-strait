// Final image: bloom, tone mapping, local contrast, grade and a touch of sharpening.
import * as THREE from 'three';
import { G } from './globals.js';

// blending for see-through surfaces that must leave the number in alpha below them alone (how much of the light there is sunlight)
export const keepAlpha = (m, add) => { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; return m; };

const VERT = 'varying vec2 uv_; void main(){ uv_ = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const RT = (w = 4, h = 4) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

// The colour treatment of the final image. Shared, because small fast things (mud, sparks, tracers, rain) are drawn over the
// finished picture, where nothing softens them.
export const GRADE = Object.fromEntries(['exp_', 'sat', 'con', 'toe'].map((k) => [k, { value: 0 }]).concat(['lift', 'shad', 'high'].map((k) => [k, { value: new THREE.Vector3(1, 1, 1) }])));
export const OVER = { tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uLate: { value: 1 } }; // depth lookup for that layer, at output size
export const GRADE_GL = /* glsl */`uniform float exp_, sat, con, toe; uniform vec3 lift, shad, high;
      float L(vec3 c) { return dot(c, vec3(.25, .62, .13)); }
      vec3 aces(vec3 c) { c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .4329510) + .238081; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.); }
      // S-curve around middle grey, then cool shadows against warm light
      vec3 grade(vec3 c) { c = aces(c * exp_ / .6); float y = L(c); c = clamp(mix(vec3(y), c, sat) * lift, 0., 1.); vec3 cu = c * c * (3. - 2. * c); c = mix(c, cu, con); c = max(c - toe, 0.) / (1. - toe); y = L(c); return c * mix(shad, high, smoothstep(.04, .55, y)); }
      vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c)); }\n`;
export class OutPass {
  constructor(look) {
    this.levels = 6; const U = (v) => ({ value: v }); this.dn = Array.from({ length: this.levels }, () => RT()); this.up = Array.from({ length: this.levels - 1 }, () => RT());
    this.tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.tri.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.tri); this.oc = new THREE.Camera();
    const M = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VERT, fragmentShader: 'varying vec2 uv_;\n' + fragmentShader, uniforms });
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
        vec2 v = uv_ - .5; c *= 1. - dot(v * vec2(.8, 1.), v * vec2(.8, 1.)) * .85; c = mix(c, vec3(1., .97, .9), white);
        c = srgb(c);
        float g = fract(sin(dot(gl_FragCoord.xy + fract(time) * 61.7, vec2(12.9898, 78.233))) * 43758.5453); c += (g - .5) * (.010 + .012 * (1. - y)); gl_FragColor = vec4(c, 1.); }`,
      { t: U(null), tB: U(null), e: U(new THREE.Vector2()), ...GRADE, bloom: U(look.bloom ?? .11), white: U(0), sharp: U(.22), clar: U(look.clar ?? .22), time: U(0) }); GRADE.exp_.value = look.exp; GRADE.sat.value = look.sat; GRADE.con.value = look.con; GRADE.toe.value = look.toe; for (const k of ['lift', 'shad', 'high']) GRADE[k].value.set(...look[k]);
  }
  size(w, h) { this.w = w; this.h = h; w = Math.round(w / 2); h = Math.round(h / 2); for (let i = 0; i < this.levels; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.dn[i].setSize(w, h); if (i < this.levels - 1) this.up[i].setSize(w, h); } }
  pass(r, m, rt) { this.tri.material = m; r.setRenderTarget(rt); r.render(this.sc, this.oc); }
  draw(r, input) {
    const D = this.dm.uniforms; D.thr.value = 1.35 / this.fin.uniforms.exp_.value; let src = input; for (let i = 0; i < this.levels; i++) { D.t.value = src.texture; D.first.value = i ? 0 : 1; D.e.value.set((i ? 1 : 1.5) / src.width, (i ? 1 : 1.5) / src.height); this.pass(r, this.dm, this.dn[i]); src = this.dn[i]; }
    const V = this.um.uniforms; let lo = this.dn[this.levels - 1]; for (let i = this.levels - 2; i >= 0; i--) { V.t.value = this.dn[i].texture; V.lo.value = lo.texture; V.e.value.set(1 / lo.width, 1 / lo.height); this.pass(r, this.um, this.up[i]); lo = this.up[i]; }
    const F = this.fin.uniforms; F.t.value = input.texture; F.tB.value = this.up[0].texture; F.e.value.set(1 / this.w, 1 / this.h); F.time.value = G.uTime.value % 10; this.pass(r, this.fin, null);
  }
  dispose() { [...this.dn, ...this.up].forEach((t) => t.dispose()); [this.dm, this.um, this.fin].forEach((m) => m.dispose()); this.tri.geometry.dispose(); }
}
