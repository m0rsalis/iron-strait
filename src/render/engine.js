// Renderer, camera, lighting, weather and the order in which a frame is put together.
import * as THREE from 'three';
import { G, Fow, makeNoiseTexture, CAM_DIR, CAM_RIGHT, CAM_UP, ENC } from './globals.js';
import { Terrain } from './terrain.js';
import { Entities, PASS } from './entities.js';
export const VIEW = 310; // the camera's one distance; models, grass and sound are made for it
export const TALL = 2 * Math.tan(12 * Math.PI / 180) * VIEW; // metres from the lower to the upper edge of the view
import { Fx, DEPTH, DGL } from './fx.js';
import { Dressing } from './dressing.js';
import { Life } from './life.js';
import { Lights } from './lights.js';
import { Air } from './air.js';
import { OutPass, keepAlpha, GRADE, GRADE_GL, OVER } from './post.js';
import { Plate, DIST, NEAR, FAR, tri, sx, sy, under } from './plate.js';
import { HALF, heightAt } from '../sim/map.js';

export const QUALITY = {
  // px: most pixels drawn, in millions. passes: how many pictures of landscape tiles are drawn per frame until everything on view is finished
  // live: shadow map of whatever moves; shadow: shadow map of the landscape; edge: samples per pixel along the edges of moving things
  low: { px: 2.2, passes: 1, shadow: [3072, 2048], live: [2048, 1024], edge: 0, grass: 0, refl: 0, ground: 2048, name: 'Low' },
  medium: { px: 3.6, passes: 1, shadow: [4096, 3072], live: [2048, 1024], edge: 2, grass: .7, refl: .25, ground: 4096, name: 'Medium' },
  high: { px: 6.2, passes: 2, shadow: [4096, 4096], live: [4096, 2048], edge: 2, grass: 1.6, refl: .35, ground: 4096, air: true, name: 'High' },
  ultra: { px: 8.6, passes: 2, shadow: [6144, 6144], live: [4096, 2048], edge: 2, grass: 2.4, refl: .5, ground: 8192, air: true, name: 'Ultra' },
};
// Between towers a low sun never reaches the street: it stands higher here, and pale walls all round throw more light back down.
const cityLook = (L) => ({ ...L, sun: [L.sun[0] * .82, L.sun[1] + .24, L.sun[2]], ...(L.night >= 1 ? { int: L.int * .62, env: L.env * 1.12, night: 1.9 } : { int: L.int * .86, env: L.env * 1.42, night: .7 }), wet: Math.max(L.wet, .76) });
// One hard sun, near-black shadows, wet surfaces that answer the light. Haze only where the map ends.
const LOOK = {
  // a break in the clouds after rain: low sun raking over soaked ground
  summer: { pen: .026, sun: [-.72, .43, .40], col: 0xffd49a, int: 9.2, env: 1.55, glow: .5, haze: 0x5a6a74, hz: .00010, mist: 0, cloud: .46, wet: .72, snow: 0, rain: .35, exp: 1.74, lift: [1, 1, 1], shaft: .012, halo: .0022, sat: 1.14, con: .46, clar: .16, toe: .004, shad: [.94, .99, 1.07], high: [1.06, 1, .91], dirt: [.17, .135, .095], amb: [.20, .245, .28], sunC: [1.10, .96, .76], night: .45 },
  // a bright day after the front has gone: high sun, dry ground, a few small clouds
  clear: { pen: .022, sun: [-.62, .66, .42], col: 0xffe6c4, int: 9.4, env: 1.5, glow: .4, haze: 0x8fa6b8, hz: .00008, mist: 0, cloud: .22, wet: .14, snow: 0, rain: 0, exp: 1.42, lift: [1, 1, 1], shaft: .004, halo: .0016, sat: 1.04, con: .42, clar: .16, toe: .004, shad: [.95, .99, 1.06], high: [1.03, 1, .95], dirt: [.23, .19, .135], amb: [.24, .28, .32], sunC: [1.08, 1.0, .86], night: .1 },
  // the end of a dry harvest day: warm low sun, dust in the air, long soft shadows
  harvest: { pen: .028, sun: [-.74, .42, .40], col: 0xffcf8e, int: 9.0, env: 1.45, glow: .5, haze: 0xa8a294, hz: .00010, mist: 0, cloud: .26, wet: .06, snow: 0, rain: 0, exp: 1.62, lift: [1, 1, 1], shaft: .008, halo: .0022, sat: 1.06, con: .42, clar: .16, toe: .004, shad: [.94, .98, 1.08], high: [1.05, 1, .92], dirt: [.26, .205, .135], amb: [.24, .26, .29], sunC: [1.18, .98, .72], night: .15 },
  // last light under a storm front
  dusk: { pen: .026, sun: [-.80, .32, .40], col: 0xffb888, int: 7.4, env: 2.25, glow: 1.1, haze: 0x2c3844, hz: .00012, mist: 0, cloud: .42, wet: .74, snow: 0, rain: 0, exp: 1.72, lift: [1, 1, 1], shaft: .020, halo: .0034, sat: 1.0, con: .42, clar: .16, toe: .004, shad: [.95, .99, 1.05], high: [1.04, 1, .94], dirt: [.165, .130, .088], amb: [.19, .215, .25], sunC: [1.22, .84, .56], night: 1, storm: 34 },
  // clear cold light over slush
  winter: { pen: .032, sun: [-.76, .32, .40], col: 0xffd9ae, int: 7.6, env: 1.05, glow: .9, haze: 0x7f93a8, hz: .00016, mist: 0, shaft: .012, halo: .0026, cloud: .38, wet: .42, snow: .86, rain: 0, exp: 1.12, lift: [1, 1, 1], sat: 1.12, con: .40, clar: .16, toe: .004, shad: [.91, .98, 1.08], high: [1.03, 1, .96], dirt: [.20, .18, .16], amb: [.26, .32, .41], sunC: [1.0, .90, .76], night: .3 },
  // downpour in failing light: everything shines, lamps carry the picture
  rain: { pen: .10, sun: [-.55, .60, .44], col: 0xb4cdea, int: 4.6, env: .85, glow: .9, haze: 0x26323c, hz: .00018, mist: 0, cloud: .40, wet: 1, snow: 0, rain: 1, exp: 1.72, lift: [1, 1, 1], shaft: .010, halo: .0042, sat: 1.12, con: .46, clar: .16, toe: .004, shad: [.90, .98, 1.09], high: [1.02, 1, .97], dirt: [.12, .098, .072], amb: [.17, .205, .245], sunC: [.52, .60, .70], night: 1.25, storm: 22 },
};
// Local lights, smoke, fire and haze go to pictures of half the size: they have no fine detail to lose, and thick smoke costs a quarter.
// Then one pass lays them over the sharp picture, taking care that they do not bleed across the outline of a hull or a roof.
class Late {
  constructor(fx) {
    this.lit = new THREE.Scene(); this.lit.add(fx.late); this.soft = new THREE.Scene(); this.soft.add(fx.soft); const RT = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.a = RT(); this.b = RT(); this.out = RT();
    // see-through amounts must add up in the small picture, so that it can be laid over the scene afterwards
    fx.soft.traverse((o) => { if (o.material) { o.material.blendSrcAlpha = THREE.OneFactor; o.material.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; } });
    this.mix = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tL: { value: this.a.texture }, tS: { value: this.b.texture }, tDepth: DEPTH.tDepth, uOn: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: ENC + /* glsl */`uniform sampler2D tC, tL, tS; uniform highp sampler2D tDepth; uniform float uOn;
        void main(){ ivec2 i = ivec2(gl_FragCoord.xy); vec3 c = dec(texelFetch(tC, i, 0).rgb); if (uOn > .5) { ivec2 m = textureSize(tS, 0), n = textureSize(tDepth, 0); vec2 p = gl_FragCoord.xy * .5 - .5, b = floor(p), f = p - b; float z = texelFetch(tDepth, i, 0).r, W = 0.; vec4 s = vec4(0.); vec3 l = vec3(0.);
          for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { ivec2 q = clamp(ivec2(b) + ivec2(x, y), ivec2(0), m - 1); vec2 k = mix(1. - f, f, vec2(x, y)); float w = k.x * k.y / (.15 + abs(texelFetch(tDepth, min(q * 2 + 1, n - 1), 0).r - z) * ${(FAR - NEAR).toFixed(1)}) + 1e-5; s += texelFetch(tS, q, 0) * w; l += texelFetch(tL, q, 0).rgb * w; W += w; }
          c = c * (1. + l / W) * (1. - min(s.a / W, 1.)) + s.rgb / W; } gl_FragColor = vec4(c, 1.); }` });
    this.q = tri(); this.q.material = this.mix; this.sc = new THREE.Scene(); this.sc.add(this.q); this.oc = new THREE.Camera();
  }
  size(w, h) { this.out.setSize(w, h); for (const t of [this.a, this.b]) t.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); }
  render(r, live, cam) {
    const U = this.mix.uniforms, on = (g) => g.children[0].children.some((o) => o.visible && (o.geometry.instanceCount ?? 1) > 0); U.tC.value = live.texture; DEPTH.tDepth.value = live.depthTexture; DEPTH.uRes.value.set(this.a.width, this.a.height); DEPTH.uLate.value = 1; U.uOn.value = 1; r.setClearColor(0, 0);
    r.setRenderTarget(this.a); r.clear(); if (on(this.lit)) r.render(this.lit, cam); r.setRenderTarget(this.b); r.clear(); if (on(this.soft)) r.render(this.soft, cam); DEPTH.uLate.value = 0; r.setRenderTarget(this.out); r.render(this.sc, this.oc); return this.out;
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.out.dispose(); this.mix.dispose(); this.q.geometry.dispose(); }
}
// Trees write a depth for every leaf. Promising the graphics chip that leaves only ever lie behind the card they are drawn on lets it
// skip hidden ones before shading them. The promise needs an #extension line at the very top, where three.js has no place for it.
function earlyDepth(gl) {
  if (!gl.getExtension('EXT_conservative_depth')) return; const set = gl.shaderSource.bind(gl);
  gl.shaderSource = (sh, src) => set(sh, src.includes('//LEAF_DEPTH') ? src.replace('#version 300 es', '#version 300 es\n#extension GL_EXT_conservative_depth : require').replace('//LEAF_DEPTH', 'layout(depth_greater) out highp float gl_FragDepth;') : src);
}
export class Engine {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); earlyDepth(this.r.getContext()); const r = this.r; r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; /* plain depths: globals.js filters them itself */ r.info.autoReset = false; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping;
    // no perspective and always the same place: a view is only a window that slides over one endless picture (see plate.js)
    const c = this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR); c.position.copy(CAM_DIR).multiplyScalar(DIST); c.lookAt(0, 0, 0); c.updateMatrixWorld(); this.focus = new THREE.Vector3(); this.tf = new THREE.Vector3(); G.uNoise.value = makeNoiseTexture(256); this.fpsT = 0; this.frames = 0; this.fps = 0; this.clock = 0; this.frame = 0;
    // a picture made only so that the shadow maps can be drawn outside of a normal one
    this.sm = new THREE.Scene(); { const m = tri(); m.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }); m.onBeforeRender = () => { const [l, k] = this.job; r.shadowMap.needsUpdate = true; r.shadowMap.render([l], this.scene, k); r.shadowMap.needsUpdate = false; }; this.sm.add(m); this.smT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }); this.oc = new THREE.Camera(); }
    addEventListener('resize', () => this.resize());
    // moving the window to a screen with another pixel density changes the picture size without a resize event
    const dpr = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { this.resize(); dpr(); }, { once: true }); dpr();
  }
  build(world, assets, theme, quality) {
    this.flushOld?.(); this.flushOld = this.dispose(); this.q = quality; this.world = world; this.theme = theme; const L = this.look = world.map.city ? cityLook(LOOK[theme]) : LOOK[theme]; const s = this.scene = new THREE.Scene(); G.uHaze.value.set(L.haze); G.uHazeAmt.value = L.hz; G.uCloud.value = L.cloud; G.uWet.value = L.wet; G.uSnow.value = L.snow; G.uSunDir.value.set(...L.sun).normalize(); G.uSunCol.value.setRGB(...L.sunC); G.uGlow.value = L.glow; G.uRim.value.setRGB(...L.amb).multiplyScalar(L.rim ?? 9); G.uMist.value = L.mist; G.uWind.value.set(...(theme === 'rain' ? [1.5, .7] : [1, .35])); G.uPlate.value = 0; G.uSh2On.value = 0;
    const pm = new THREE.PMREMGenerator(this.r); this.env = pm.fromEquirectangular(assets.hdr); s.environment = this.env.texture; s.environmentIntensity = L.env; pm.dispose();
    const sun = this.sun = new THREE.DirectionalLight(L.col, L.int); sun.castShadow = true; sun.layers.enableAll(); { const e = L.int * G.uSunDir.value.y, a = L.snow ? [.62, .64, .68] : [.20, .165, .115], c = new THREE.Color(L.col); G.uBnc.value.setRGB(c.r * a[0], c.g * a[1], c.b * a[2]).multiplyScalar(e * (L.bnc ?? 1.7)); } s.add(sun, sun.target);
    // two shadow maps for the one sun: the landscape throws one that is renewed now and then, whatever moves throws the other every frame
    const shadow = (size) => { const k = sun.shadow.clone(); k.mapSize.set(...size); k.bias = -.00036; /* shadows come from a simplified mesh that can stick out a little */ k.normalBias = .06; return k; }; this.shA = shadow(quality.shadow); this.shB = shadow(quality.live); sun.shadow = this.shB; { const d = G.uSunDir.value; this.sR = new THREE.Vector3().copy(CAM_RIGHT).addScaledVector(d, -CAM_RIGHT.dot(d)).normalize(); this.sUp = new THREE.Vector3().crossVectors(d, this.sR).normalize(); }
    this.fow = new Fow(); this.ents = new Entities(world, assets, theme, s); this.fx = new Fx(s, world, this.ents, this.r, quality, assets.boom); this.fx.dirt = L.dirt; this.lamps = this.fx.lamps = new Lights(this.fx.late, world, this.ents, L.night); /* snow throws most of a flash back */ this.lamps.exp = L.exp + L.snow * 2; this.air = new Air(this.fx.soft, this.lamps, sun, { shafts: L.shaft, glow: L.halo, full: quality.air }); this.fx.amb.setRGB(...L.amb); this.terrain = new Terrain(world, assets, theme, quality, sun); s.add(this.terrain.group); if (L.rain || theme === 'winter') this.makeWeather(theme, L.rain);
    this.rings = this.makeRings(); s.add(this.rings); keepAlpha(this.rings.material); if (quality.refl) this.makeReflection(); this.late = new Late(this.fx);
    const pl = this.plate = this.ents.plate = new Plate(this.r, s, this, L); { const U = pl.U; U.uShB.value = null; U.uCan.value = this.terrain.canopy; const y = G.uSunDir.value.y, c = new THREE.Color(L.col), S = [c.r, c.g, c.b].map((v) => v * L.int * y), A = L.amb, l = (v) => v[0] * .3 + v[1] * .59 + v[2] * .11, a = l(S), b = l(A); U.uRat.value.set(...S.map((v, i) => v / a / (A[i] / b))); if (L.snow) U.uMud.value.set(.62, .60, .58); U.uSway.value = theme === 'rain' ? 1.1 : 1; }
    for (const b of world.blds) if (!b.d.hidden) { this.terrain.pad(b, true); this.terrain.clearTrees(b); } this.dress = new Dressing(world, this.ents, this.fx, s, theme); this.life = new Life(world, this.ents, this.fx, s); for (const b of world.blds) if (!b.d.neutral && !b.d.hidden) this.dress.clear(b); this.terrain.still();
    this.frame = 0; this.bolt = null; this.flashK = 0; this.nextBolt = L.storm ? 6 + Math.random() * L.storm * .6 : Infinity; this.out = new OutPass(this.look); this.resize();
  }
  resize() {
    if (!this.q || !this.out) return; const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, Math.max(.75, Math.sqrt(this.q.px * 1e6 / (w * h)))) * (this.scaleK || 1), r = this.r; { const s = r.getSize(new THREE.Vector2()); if (r.getPixelRatio() !== pr || s.x !== w || s.y !== h) { r.setPixelRatio(pr); r.setSize(w, h, false); } } const W = r.domElement.width, H = r.domElement.height; this.w = w; this.h = h; if (W === this.pw && H === this.ph && this.sized === this.out) return;
    this.sized = this.out; this.pw = W; this.ph = H; this.K = H / TALL; this.live?.dispose(); this.live = new THREE.WebGLRenderTarget(W, H, { type: 'UNSIGNED_INT_2_10_10_10_REV', internalFormat: 'RGB10_A2', /* brightness is packed (see ENC), so ten bits do, at half the memory traffic */ samples: this.q.edge, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); this.live.texture.generateMipmaps = false; OVER.tDepth.value = this.live.depthTexture; this.late.size(W, H); this.out.size(W, H); this.plate.size(W, H, this.K); this.sB = null; this.frame = Math.min(this.frame, 1);
  }
  makeWeather(theme, amount) {
    /* the box of drops must be as wide as an ultrawide view */ const n = amount ? 11000 * amount | 0 : 4200, B = 150; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = new Float32Array(n * 4); for (let i = 0; i < o.length; i++) o[i] = Math.random(); g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const rain = !!amount;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide /* streaks point down, which turns them over */, transparent: true, depthWrite: false, uniforms: { ...G, ...DEPTH, ...GRADE, ...OVER, uCR: { value: CAM_RIGHT } }, vertexShader: `attribute vec4 aO; uniform float uTime; uniform vec3 uFocus, uCR; varying vec2 vU; varying float vA; void main(){ vec3 V = ${rain ? 'vec3(7., -46., 3.)' : 'vec3(3.2, -2.6, 1.2)'} * (.8 + aO.w * .4); vec3 p = aO.xyz * ${B.toFixed(1)} + V * uTime; ${rain ? '' : 'p.x += sin(uTime * 1.3 + aO.w * 40.) * .8; p.z += cos(uTime * 1.1 + aO.x * 40.) * .8;'} vec3 c = uFocus + vec3(0., 18., 0.); p = mod(p - c, ${B.toFixed(1)}) - ${(B / 2).toFixed(1)} + c; vU = position.xy; vec3 q = ${rain ? 'p + normalize(V) * position.y * 2.1 + uCR * position.x * .022' : 'p + uCR * position.x * .06 + vec3(0., (position.y - .5) * .12, 0.)'}; vA = ${rain ? '.34' : '.75'} * (.4 + aO.w * .6); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`, depthTest: false, fragmentShader: GRADE_GL + DGL + `varying vec2 vU; varying float vA; void main(){ if (room() < 0.) discard; float a = ${rain ? '(1. - abs(vU.x)) * sin(vU.y * 3.14)' : 'smoothstep(1., .2, length(vec2(vU.x, vU.y * 2. - 1.)))'}; gl_FragColor = vec4(srgb(grade(vec3(${rain ? '.50, .55, .60' : '.62, .66, .72'}))), a * vA); }` });
    this.weather = new THREE.Mesh(g, m); this.weather.frustumCulled = false; this.weather.renderOrder = 20; this.fx.over.add(this.weather);
  }
  // Distant lightning: two or three soft pulses of cold sky light, spaced far apart. onThunder(delay, strength) lets the sound follow.
  storm(dt) {
    const L = this.look; if (!L.storm) return; this.nextBolt -= dt;
    if (this.nextBolt <= 0) { const k = .45 + Math.random() * .55; this.bolt = { t: 0, k, p: [[0, .55], [.11 + Math.random() * .08, 1], ...(Math.random() < .5 ? [[.42 + Math.random() * .2, .5]] : [])] }; this.nextBolt = L.storm * (.6 + Math.random() * .9); this.onThunder?.(.7 + (1 - k) * 4.5, k); }
    let f = 0; const b = this.bolt; if (b) { b.t += dt; for (const [t0, a] of b.p) { const t = b.t - t0; if (t > 0) f += a * Math.min(1, t / .035) * Math.exp(-t * 7.5); } f *= b.k; if (b.t > 1.6) { this.bolt = null; f = 0; } }
    this.scene.environmentIntensity = L.env * (1 + f * .9); this.sun.intensity = L.int * (1 + f * 1.9); this.sun.color.set(L.col).lerp(this.boltC ||= new THREE.Color(0xbfd4ff), Math.min(1, f * .8)); this.flashK = f;
  }
  // ground-hugging selection rings, ranges and cell overlays
  makeRings() {
    const g = new THREE.InstancedBufferGeometry(); const P = new THREE.PlaneGeometry(2, 2, 18, 18); g.setAttribute('position', P.attributes.position); g.setIndex(P.index); this.ringA = new THREE.InstancedBufferAttribute(new Float32Array(300 * 4), 4); this.ringC = new THREE.InstancedBufferAttribute(new Float32Array(300 * 4), 4); g.setAttribute('aA', this.ringA); g.setAttribute('aC', this.ringC); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: G, vertexShader: `attribute vec4 aA, aC; uniform sampler2D uHeight; varying vec2 vU; varying vec4 vC; varying float vR, vK; void main(){ vec2 p = aA.xy + position.xy * aA.z; vU = position.xy; vC = aC; vR = aA.z; vK = aA.w; float h = max(texture2D(uHeight, ((p + ${HALF.toFixed(1)}) / ${(HALF * 2).toFixed(1)} * 288. + .5) / 289.).r, .35); gl_Position = projectionMatrix * viewMatrix * vec4(p.x, h + .16, p.y, 1.); }`, fragmentShader: `uniform float uTime; varying vec2 vU; varying vec4 vC; varying float vR, vK; void main(){ float a; if (vK < .5) { float r = length(vU) * vR; float w = .09 + vR * .012; a = smoothstep(w, w * .35, abs(r - vR * .9)); a += smoothstep(vR * .9, 0., r) * .10; } else if (vK < 1.5) { vec2 d = abs(vU); float e = max(d.x, d.y); a = .35 + step(.86, e) * .5; } else { float r = length(vU); float w = fwidth(r) * 1.6; float an = atan(vU.y, vU.x); a = smoothstep(w, 0., abs(r - .985)) * step(.4, fract(an * ${(24 / Math.PI).toFixed(3)} + uTime * .3)) + smoothstep(1., .3, r) * .05; if (r > 1.) a = 0.; } if (a < .01) discard; gl_FragColor = vec4(vC.rgb * 1.7, a * vC.a); }` });
    const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 5; this.ringN = 0; return me;
  }
  ring(x, z, r, c, a = .9, kind = 0) { if (this.ringN >= 300) return; const i = this.ringN++ * 4; this.ringA.array.set([x, z, r, kind], i); this.ringC.array.set([(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, a], i); }
  showGhost(type, fac, x, y, z, ok, M) { this.ents.ghost = null; if (!type) { if (this.gh) this.gh.visible = false; return; } if (!this.gh || this.gh.userData.k !== type + fac) { if (this.gh) this.scene.remove(this.gh); this.gh = new THREE.Group(); this.gh.userData.k = type + fac; for (const p of M.parts) { const g = p.geo.clone(), n = g.attributes.position.count; g.setAttribute('aData', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aTeam', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const me = new THREE.Mesh(g, this.ents.ghostMat); if (p.pivot) me.position.set(...p.pivot); this.gh.add(me); } this.scene.add(this.gh); } this.gh.visible = true; this.gh.position.set(x, y, z); for (const c of this.gh.children) { const a = c.geometry.attributes.aData; if (a.array[3] !== (ok ? 0 : 1)) { for (let i = 3; i < a.array.length; i += 4) a.array[i] = ok ? 0 : 1; a.needsUpdate = true; } } }
  makeReflection() { this.rrt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); G.tRefl.value = this.rrt.texture; this.rcam = new THREE.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR); this.rcam.layers.set(1); }
  // The landscape seen from below the water line, for ponds, the sea and puddles. R: the patch it has to cover, in metres on the screen plane.
  mirror(R) {
    const t = this.terrain; if (!this.rrt) return; const m = this.world.map, p = {}; let wet = false, g = 0, n = 0; for (let j = 0; j <= 8; j++) for (let i = 0; i <= 10; i++) { under(R[0] + (R[2] - R[0]) * i / 10, R[1] + (R[3] - R[1]) * j / 8, 2, p); const h = heightAt(m.H, p.x, p.z); if (h < .3) wet = true; else { g += h; n++; } } wet = wet && !!t.water; if (!wet && G.uWet.value <= .1) { G.uReflOn.value = 0; if (t.reflOn) t.reflOn.value = 0; return; } /* dry ground, nothing to mirror */
    const ground = Math.max(.32, n ? g / n : .32), H = wet && ground < 2.5 ? .32 : ground; G.uReflOn.value = 1; G.uReflH.value = H; if (t.reflOn) t.reflOn.value = H === .32 ? 1 : 0;
    const c = this.rcam, d = CAM_DIR; c.position.set(d.x, -d.y, d.z).multiplyScalar(DIST); c.position.y += 2 * H; c.up.set(0, 1, 0); c.lookAt(0, 2 * H, 0); c.updateMatrixWorld(); const v = new THREE.Vector3(), b = [1e9, 1e9, -1e9, -1e9]; for (const i of [0, 2]) for (const j of [1, 3]) for (const y of [H - 4, H + 4]) { under(R[i], R[j], y, p); v.set(p.x, y, p.z).applyMatrix4(c.matrixWorldInverse); b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.max(b[2], v.x); b[3] = Math.max(b[3], v.y); }
    [c.left, c.bottom, c.right, c.top] = b; c.updateProjectionMatrix(); const k = this.K * this.q.refl * (this.world.map.city ? .58 : 1) /* puddles in a street blur what they show anyway */, rw = Math.min(4096, Math.ceil((b[2] - b[0]) * k / 64) * 64), rh = Math.min(4096, Math.ceil((b[3] - b[1]) * k / 64) * 64); if (this.rrt.width !== rw || this.rrt.height !== rh) this.rrt.setSize(rw, rh);
    // clip everything below the water line
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -H + .06).applyMatrix4(c.matrixWorldInverse), q4 = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = c.projectionMatrix, q = new THREE.Vector4(Math.sign(q4.x), Math.sign(q4.y), 1, 1).applyMatrix4(c.projectionMatrixInverse); q4.multiplyScalar(2 / q4.dot(q)); pm.elements[2] = q4.x; pm.elements[6] = q4.y; pm.elements[10] = q4.z; pm.elements[14] = q4.w - 1;
    G.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(pm).multiply(c.matrixWorldInverse); const r = this.r, a = 26; this.still([R[0] - a, R[1] - a, R[2] + a, R[3] + a], 0, 1); if (t.grass) t.grass.visible = false; G.tRefl.value = this.blank ||= Object.assign(new THREE.DataTexture(new Uint8Array(4), 1, 1), { needsUpdate: true }); r.setRenderTarget(this.rrt); r.setClearColor(0, 0); r.clear(); const u = G.uPlate.value; PASS.dark = 1; G.uPlate.value = 0; r.render(this.scene, c); PASS.dark = 0; G.uPlate.value = u; G.tRefl.value = this.rrt.texture; if (t.grass) t.grass.visible = true;
  }
  // hands everything still that touches the patch to the graphics chip
  still(R, far, big) { const test = (X, Y, r) => X > R[0] - r && X < R[2] + r && Y > R[1] - r && Y < R[3] + r; this.ents.still(test, far); this.dress.still(big ? () => false : test); this.ents.flushStill(); }
  // called by the plate: one tile is about to be drawn; the view has moved on to a new patch
  tile(R) { this.still(R); this.terrain.window(R); }
  region(kind, R) { if (kind === 'mirror') return this.mirror(R); this.drawShadow(this.shA, R, this.plate.cam, G.uShS.value, 1); G.uSh2.value = this.shA.map.depthTexture; G.uSh2M.value.copy(this.shA.matrix); }
  // A sun shadow map laid out along the screen that covers the patch R; it moves in whole texels to keep edges still.
  drawShadow(k, R, cam, U, still) {
    const city = this.world.map.city, d = G.uSunDir.value, rx = this.sR, uy = this.sUp, c = k.camera, sun = this.sun, p = {}, v = new THREE.Vector3(); let b = [1e9, 1e9, -1e9, -1e9]; for (const i of [0, 2]) for (const j of [1, 3]) for (const y of [-5, still ? (city ? 62 : 24) : 14]) { under(R[i], R[j], y, p); v.set(p.x, y, p.z); const x = v.dot(rx), z = v.dot(uy); b = [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)]; }
    const w = Math.ceil((b[2] - b[0] + 4) / 4) * 4, h = Math.ceil((b[3] - b[1] + 4) / 4) * 4, tx = w / k.mapSize.x, ty = h / k.mapSize.y, a = Math.round((b[0] + b[2]) / 2 / tx) * tx, e = Math.round((b[1] + b[3]) / 2 / ty) * ty; under((R[0] + R[2]) / 2, (R[1] + R[3]) / 2, 0, p); const t = sun.target.position.set(0, 0, 0).addScaledVector(rx, a).addScaledVector(uy, e).addScaledVector(d, p.x * d.x + p.z * d.z); sun.position.copy(t).addScaledVector(d, 320); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    c.up.copy(uy); c.left = -w / 2; c.right = w / 2; c.bottom = -h / 2; c.top = h / 2; c.near = 1; c.far = 640; c.updateProjectionMatrix(); U?.set(1 / w, 1 / h, 639, this.look.pen); if (still) { const m = city ? 34 : 18; this.still([R[0] - m, R[1] - m, R[2] + m, R[3] + m], 1); }
    const o = sun.shadow; sun.shadow = k; this.job = [sun, cam]; this.scene.updateMatrixWorld(); const r = this.r; r.setRenderTarget(this.smT); r.render(this.sm, this.oc); sun.shadow = o;
  }
  // the point (x, z) on the ground comes to the middle of the screen
  look2(x, z, snap) { const L = HALF - 22; this.tf.set(Math.max(-L, Math.min(L, x)), 0, Math.max(-L, Math.min(L, z))); if (snap) { this.focus.copy(this.tf); this.aim(1); } }
  pan(dx, dy) { const k = VIEW / 118; this.look2(this.tf.x + (CAM_RIGHT.x * dx + CAM_DIR.x * dy / Math.hypot(CAM_DIR.x, CAM_DIR.z)) * k, this.tf.z + (CAM_RIGHT.z * dx + CAM_DIR.z * dy / Math.hypot(CAM_DIR.x, CAM_DIR.z)) * k); }
  aim(k) { const f = this.focus, y = Math.max(.3, heightAt(this.world.map.H, f.x, f.z)); f.y += (y - f.y) * k; }
  updateCam(dt) {
    const k = 1 - Math.exp(-dt * 13), f = this.focus; f.x += (this.tf.x - f.x) * k; f.z += (this.tf.z - f.z) * k; if (Math.abs(this.tf.x - f.x) + Math.abs(this.tf.z - f.z) < .01) { f.x = this.tf.x; f.z = this.tf.z; } this.aim(1 - Math.exp(-dt * 3)); G.uFocus.value.copy(f);
    // the window stands on whole pixels, so that a scrolling landscape is moved and never resampled
    const c = this.cam, K = this.K; let ox = sx(f.x, f.z) * K - this.pw / 2, oy = sy(f.x, f.y, f.z) * K - this.ph / 2; const s = this.fx.shake; if (s > .01) { const t = this.clock * 34; ox += Math.sin(t * 1.1) * s * .55 * K; oy += Math.cos(t * 1.7) * s * .55 * K; } ox = Math.round(ox); oy = Math.round(oy); this.vx = ox - (this.ox ?? ox); this.vy = oy - (this.oy ?? oy); this.ox = ox; this.oy = oy;
    c.left = ox / K; c.right = (ox + this.pw) / K; c.bottom = oy / K; c.top = (oy + this.ph) / K; c.updateProjectionMatrix(); const hw = TALL / 2, V = this.ents.view; V.x = f.x; V.z = f.z; V.r = (hw * this.pw / this.ph + hw / .669) * .78 + 8;
  }
  // mouse position to ground point by marching the height field
  ground(mx, my) { const c = this.cam, X = c.left + (c.right - c.left) * mx / this.w, Y = c.top - (c.top - c.bottom) * my / this.h, H = this.world.map.H, p = {}; let y = 40; for (let i = 0; i < 160; i++) { under(X, Y, y, p); const h = Math.max(.32, heightAt(H, p.x, p.z)); if (y <= h + .05) return { x: p.x, z: p.z, y: h }; y -= Math.max(.07, (y - h) * .45); } under(X, Y, 0, p); return { x: p.x, y: 0, z: p.z }; }
  // screen point to the horizontal plane at height y (defaults to the ground at the focus)
  flat(mx, my, y = this.focus.y) { const c = this.cam, p = under(c.left + (c.right - c.left) * mx / this.w, c.top - (c.top - c.bottom) * my / this.h, y); return { x: p.x, z: p.z }; }
  project(x, y, z) { const c = this.cam, s = this.h / TALL; return { x: (sx(x, z) - c.left) * s, y: (c.top - sy(x, y, z)) * s, s }; }
  event(o) {
    this.fx.event(o); if (o.t === 'placed' && !o.e.d.hidden) { this.terrain.pad(o.e, true); this.terrain.clearTrees(o.e); this.dress.clear(o.e); this.ents.redraw(o.e, 12); }
    if (o.t === 'blast') this.dress.blast(o.x, o.z, o.w === 'missile' ? 26 : (o.r || 2.5) * .8); if ((o.t === 'die' || o.t === 'sold') && o.e?.cx !== undefined && !o.e.d.hidden) this.terrain.shade(o.e, false); if (o.t === 'fell') this.terrain.fell(o.k, this.plate);
  }
  render(dt, alpha, pid) {
    const r = this.r, L = this.look; this.frame++; if (this.flushOld && this.frame > 6) this.flushOld(); this.clock += dt; G.uTime.value += dt; this.lag = (this.lag || 0) * .9 + Math.min(dt, .1) * .1; /* late frames: finish the landscape more slowly */ this.updateCam(dt); const p = this.world.players[pid]; if (p) { this.fow.target(p.vis, p.seen); this.fow.update(dt, this.frame < 4); } this.storm(dt);
    this.dress.update(dt); this.ents.update(dt, alpha, pid); this.life.update(dt); this.fx.update(dt, pid); this.terrain.update(); this.lamps.update(dt, this.cam, this.fx.fires); this.air?.update(this.shA); this.ringA.needsUpdate = this.ringC.needsUpdate = true; this.rings.geometry.instanceCount = this.ringN; this.rings.visible = this.ringN > 0; this.out.fin.uniforms.white.value = Math.max(0, (this.fx.white || 0) - .25) * .9;
    r.info.reset(); const ac = r.autoClear; r.autoClear = false; r.shadowMap.needsUpdate = false;
    // 1. the landscape: only what has just come into view or has changed. It keeps still air and an even sky; the live picture adds the rest.
    const keep = [G.uTime.value, G.uCloud.value, this.scene.environmentIntensity, this.sun.intensity, this.sun.color.getHex()]; G.uTime.value = 2e4; G.uCloud.value = 0; G.uFowOn.value = 0; G.uPlate.value = 1; G.uSh2On.value = 0; G.uBias.value = -.85; this.scene.environmentIntensity = L.env; this.sun.intensity = L.int; this.sun.color.set(L.col); this.sun.shadow = this.shA; this.plate.update(this.ox, this.oy, this.vx, this.vy, this.frame < 3 ? 4 : this.vx || this.vy || this.lag > .0178 ? 1 : this.q.passes);
    this.sun.shadow = this.shB; [G.uTime.value, G.uCloud.value, this.scene.environmentIntensity, this.sun.intensity] = keep; this.sun.color.setHex(keep[4]); G.uFowOn.value = p ? 1 : 0; G.uPlate.value = 0; G.uSh2On.value = 1; G.uBias.value = -.25;
    // 2. everything that moves, over it
    const c = this.cam; this.drawShadow(this.shB, [c.left - 3, c.bottom - 3, c.right + 3, c.top + 3], c); const U = this.plate.U; U.uShB.value = this.shB.map.depthTexture; U.uShBM.value.copy(this.shB.matrix); U.uFlash.value = (this.flashK || 0) * 1.25; DEPTH.uNF.value.set(NEAR, FAR); DEPTH.uLate.value = 0; r.setRenderTarget(this.live); r.setClearColor(0, 1); r.clear(); r.render(this.scene, c);
    // 3. lamps, fire and smoke, then the colours of the finished picture
    this.lamps.inv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); this.out.draw(r, this.late.render(r, this.live, c)); this.fx.renderOver(c); r.autoClear = ac; this.ringN = 0; if (this.frame === 2) r.domElement.classList.add('on'); this.frames++; this.fpsT += dt; if (this.fpsT > .5) { this.fps = this.frames / this.fpsT; this.fpsT = this.frames = 0; }
  }
  // Frees the current scene. Materials are released by the returned function, called once the next scene has compiled, so its shaders are reused.
  dispose() { if (!this.scene) return null; const mats = new Set(); [this.scene, this.fx.over, this.late.lit, this.late.soft].forEach((q) => q.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => mats.add(m)); if (o.customDepthMaterial) mats.add(o.customDepthMaterial); if (o.isInstancedMesh) o.dispose(); })); this.out?.dispose(); this.plate?.dispose(); this.late?.dispose(); this.live?.dispose(); this.live?.depthTexture.dispose(); this.live = null; this.env?.dispose(); this.fx?.rt.dispose(); for (const k of [this.shA, this.shB]) k?.map?.dispose(); this.rrt?.dispose(); this.rrt = null; G.tRefl.value = null; G.uReflOn.value = 0; G.uSh2.value = null; this.weather = null; this.gh = null; this.scene = null; this.out = null; return () => { mats.forEach((m) => m.dispose()); this.flushOld = null; }; }
}
