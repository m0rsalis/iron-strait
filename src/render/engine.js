// Renderer, camera, lighting, weather and post-processing.
import * as THREE from 'three';
import { EffectComposer, Pass, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, Effect, KernelSize } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { G, Fow, makeNoiseTexture, CAM_DIR, CAM_RIGHT, patch } from './globals.js';
import { Terrain } from './terrain.js';
import { Entities, LOD } from './entities.js';
import { Fx, DEPTH } from './fx.js';
import { Dressing } from './dressing.js';
import { Lights } from './lights.js';
import { Air } from './air.js';
import { HALF, heightAt } from '../sim/map.js';

export const QUALITY = {
  low: { pr: 1, msaa: 0, shadow: 2048, grass: 0, ao: false, refl: 0, ground: 2048, name: 'Low' },
  medium: { pr: 1, msaa: 0, shadow: 2048, grass: .55, ao: true, refl: .35, ground: 4096, name: 'Medium' },
  high: { pr: 1.2, msaa: 0, shadow: 3072, grass: 1, ao: true, refl: .5, ground: 4096, air: true, name: 'High' },
  ultra: { pr: 1.6, msaa: 2, shadow: 4096, grass: 1.5, ao: true, refl: .6, ground: 4096, air: true, name: 'Ultra' },
};
const LOOK = {
  // cold drizzle over the island
  summer: { sun: [-.62, .66, .40], col: 0xf2e6cf, int: 4.5, env: .52, glow: .45, haze: 0x6c7778, hz: .00042, mist: .09, cloud: .48, wet: .62, snow: 0, rain: .45, exp: 2.45, lift: [1.01, 1.0, .97], shaft: .030, halo: .0030, sat: 1.32, dirt: [.17, .135, .095], amb: [.27, .31, .33], sunC: [.76, .73, .66], night: 0 },
  // last light under a storm front
  dusk: { sun: [-.76, .34, .42], col: 0xffa05c, int: 4.4, env: .85, glow: .9, haze: 0x4d5458, hz: .00062, mist: .13, cloud: .72, wet: .60, snow: 0, rain: 0, exp: 2.85, lift: [1.0, 1.015, .955], shaft: .045, halo: .0035, sat: 1.24, dirt: [.165, .130, .088], amb: [.25, .28, .31], sunC: [1.1, .70, .44], night: 1, storm: 34 },
  // slush and blowing snow
  winter: { sun: [-.66, .50, .36], col: 0xdfe6f2, int: 2.7, env: .56, glow: .8, haze: 0x9aa6b2, hz: .0009, mist: .26, shaft: .030, halo: .0030, cloud: .5, wet: .38, snow: .86, rain: 0, exp: 1.5, lift: [.96, 1.0, 1.05], sat: 1.22, dirt: [.20, .18, .16], amb: [.36, .40, .46], sunC: [.72, .74, .78], night: .3 },
  // downpour in failing light
  rain: { sun: [-.5, .74, .40], col: 0xb4c4d4, int: 2.3, env: .50, glow: .6, haze: 0x4c565e, hz: .0008, mist: .22, cloud: .35, wet: 1, snow: 0, rain: 1, exp: 2.9, lift: [.97, 1.0, 1.02], shaft: .024, halo: .0038, sat: 1.42, dirt: [.12, .098, .072], amb: [.22, .25, .28], sunC: [.38, .42, .47], night: .75, storm: 22 },
};
// Draws smoke, fire and tracers over the shaded picture, testing against the scene depth by hand.
class FxPass extends Pass {
  constructor(group, cam) { super('FxPass'); this.group = group; this.scene = new THREE.Scene(); this.scene.add(group); this.cam = cam; this.needsSwap = false; this.needsDepthTexture = true; }
  setDepthTexture(t) { DEPTH.tDepth.value = t; }
  render(r, input) { DEPTH.uRes.value.set(input.width, input.height); DEPTH.uNF.value.set(this.cam.near, this.cam.far); const a = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(input); r.render(this.scene, this.cam); r.autoClear = a; r.shadowMap.autoUpdate = sh; }
}
class Grade extends Effect {
  constructor(l) { super('Grade', /* glsl */`uniform vec3 lift; uniform float sat, white, hurt; 
    void mainImage(const in vec4 c, const in vec2 uv, out vec4 o) { vec3 x = c.rgb; float l = dot(x, vec3(.299, .587, .114)); x = mix(vec3(l), x, sat) * lift; // bleach bypass: overlay the silver (luminance) image on the colour image, then cool the shadows
      float s1 = dot(x, vec3(.25, .62, .13)); vec3 ov = mix(2. * x * s1, 1. - 2. * (1. - x) * (1. - s1), step(.5, s1)); x = mix(x, ov, .34); x = mix(x, x * vec3(.93, .99, 1.06), (1. - smoothstep(0., .45, l)) * .6); vec2 q = uv - .5; float v = 1. - dot(q, q) * .85; x *= v; float g = fract(sin(dot(uv * 913.7 + fract(time) * 7.1, vec2(12.9898, 78.233))) * 43758.5453); x += (g - .5) * .020 * smoothstep(0., .25, l + .04) * (1. - l * .6); x = mix(x, vec3(1., .97, .9), white); o = vec4(clamp(x, 0., 1.), c.a); }`, { uniforms: new Map([['lift', new THREE.Uniform(new THREE.Vector3(...l.lift))], ['sat', new THREE.Uniform(l.sat)], ['white', new THREE.Uniform(0)], ['hurt', new THREE.Uniform(0)]]) }); }
}
class Expo extends Effect { constructor(k) { super('Expo', 'uniform float k; void mainImage(const in vec4 c, const in vec2 uv, out vec4 o) { o = vec4(max(c.rgb, 0.) * k, c.a); }', { uniforms: new Map([['k', new THREE.Uniform(k)]]) }); } }
export class Engine {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = false; this.r.toneMapping = THREE.NoToneMapping;
    this.cam = new THREE.PerspectiveCamera(24, 1, 20, 700); this.focus = new THREE.Vector3(); this.tf = new THREE.Vector3(); this.dist = 118; this.tdist = 118; G.uNoise.value = makeNoiseTexture(256); this.ray = new THREE.Raycaster(); this.fpsT = 0; this.frames = 0; this.fps = 0; this.clock = 0; this.frame = 0;
    addEventListener('resize', () => this.resize());
  }
  build(world, assets, theme, quality) {
    this.flushOld?.(); this.flushOld = this.dispose(); this.q = quality; this.world = world; this.theme = theme; const L = this.look = LOOK[theme]; const s = this.scene = new THREE.Scene(); G.uHaze.value.set(L.haze); G.uHazeAmt.value = L.hz; G.uCloud.value = L.cloud; G.uWet.value = L.wet; G.uSnow.value = L.snow; G.uSunDir.value.set(...L.sun).normalize(); G.uSunCol.value.setRGB(...L.sunC); G.uGlow.value = L.glow; G.uMist.value = L.mist; G.uWind.value.set(...(theme === 'rain' ? [1.5, .7] : [1, .35]));
    const pm = new THREE.PMREMGenerator(this.r); this.env = pm.fromEquirectangular(assets.hdr); s.environment = this.env.texture; s.environmentIntensity = L.env; s.background = new THREE.Color(L.haze); pm.dispose();
    const sun = this.sun = new THREE.DirectionalLight(L.col, L.int); sun.castShadow = true; sun.shadow.mapSize.set(quality.shadow, quality.shadow); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 1.6; s.add(sun, sun.target);
    this.fow = new Fow(); this.ents = new Entities(world, assets, theme, s); this.fx = new Fx(s, world, this.ents, this.r, quality, assets.boom); this.fx.dirt = L.dirt; this.lamps = this.fx.lamps = new Lights(this.fx.late, world, this.ents, L.night); /* snow throws most of a flash back */ this.lamps.exp = L.exp + L.snow * 2; this.air = quality.ao ? new Air(this.fx.late, this.lamps, sun, { shafts: L.shaft, glow: L.halo, full: quality.air }) : null; this.fx.amb.setRGB(...L.amb); this.terrain = new Terrain(world, assets, theme, quality, sun); s.add(this.terrain.group); if (L.rain || theme === 'winter') this.makeWeather(theme, L.rain);
    this.rings = this.makeRings(); s.add(this.rings); this.makeGhost(); if (quality.refl) this.makeReflection();
    for (const b of world.blds) this.terrain.pad(b, true); this.dress = new Dressing(world, this.ents, this.fx, s, theme); for (const b of world.blds) if (!b.d.neutral) this.dress.clear(b);
    this.frame = 0; this.bolt = null; this.nextBolt = L.storm ? 6 + Math.random() * L.storm * .6 : Infinity; this.post(); this.resize();
  }
  post() {
    const c = this.comp = new EffectComposer(this.r, { frameBufferType: THREE.HalfFloatType, multisampling: this.q.msaa }); c.addPass(new RenderPass(this.scene, this.cam));
    if (this.q.ao) { const ao = this.ao = new N8AOPostPass(this.scene, this.cam, 8, 8); Object.assign(ao.configuration, { aoRadius: 2.6, distanceFalloff: 1, intensity: 2.6, halfRes: true, aoSamples: this.q.msaa ? 16 : 10, denoiseSamples: 4, denoiseRadius: 8, gammaCorrection: false, transparencyAware: false, screenSpaceRadius: false }); ao.configuration.color = new THREE.Color(.02, .02, .03); c.addPass(ao); DEPTH.uLate.value = 1; c.addPass(new FxPass(this.fx.late, this.cam)); } else DEPTH.uLate.value = 0;
    const bloom = new BloomEffect({ intensity: .85, luminanceThreshold: 1.05, luminanceSmoothing: .35, mipmapBlur: true, radius: .72, kernelSize: KernelSize.MEDIUM }); const tm = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }); this.grade = new Grade(this.look); c.addPass(new EffectPass(this.cam, bloom, this.expo = new Expo(this.look.exp), tm, this.grade)); if (!this.q.msaa) c.addPass(new EffectPass(this.cam, new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  }
  resize() { const w = innerWidth, h = innerHeight; if (!this.q) return; const pr = Math.min(devicePixelRatio || 1, this.q.pr) * (this.scaleK || 1); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.comp?.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h; if (this.rrt) this.rrt.setSize(Math.round(w * pr * this.q.refl), Math.round(h * pr * this.q.refl)); }
  makeWeather(theme, amount) {
    const n = amount ? 6500 * amount | 0 : 4200, B = 90; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = new Float32Array(n * 4); for (let i = 0; i < o.length; i++) o[i] = Math.random(); g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const rain = !!amount;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...G, uCR: { value: CAM_RIGHT } }, vertexShader: `attribute vec4 aO; uniform float uTime; uniform vec3 uFocus, uCR; varying vec2 vU; varying float vA; void main(){ vec3 V = ${rain ? 'vec3(7., -46., 3.)' : 'vec3(3.2, -2.6, 1.2)'} * (.8 + aO.w * .4); vec3 p = aO.xyz * ${B.toFixed(1)} + V * uTime; ${rain ? '' : 'p.x += sin(uTime * 1.3 + aO.w * 40.) * .8; p.z += cos(uTime * 1.1 + aO.x * 40.) * .8;'} vec3 c = uFocus + vec3(0., 18., 0.); p = mod(p - c, ${B.toFixed(1)}) - ${(B / 2).toFixed(1)} + c; vU = position.xy; vec3 q = ${rain ? 'p + normalize(V) * position.y * 1.5 + uCR * position.x * .013' : 'p + uCR * position.x * .06 + vec3(0., (position.y - .5) * .12, 0.)'}; vA = ${rain ? '.20' : '.75'} * (.4 + aO.w * .6); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`, fragmentShader: `varying vec2 vU; varying float vA; void main(){ float a = ${rain ? '(1. - abs(vU.x)) * sin(vU.y * 3.14)' : 'smoothstep(1., .2, length(vec2(vU.x, vU.y * 2. - 1.)))'}; gl_FragColor = vec4(${rain ? '.62, .68, .74' : '.92, .95, 1.'}, a * vA); }` });
    this.weather = new THREE.Mesh(g, m); this.weather.frustumCulled = false; this.weather.renderOrder = 20; this.scene.add(this.weather);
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
  makeGhost() { this.ghost = null; }
  showGhost(type, fac, x, y, z, ok, M) { this.ents.ghost = null; if (!type) { if (this.gh) this.gh.visible = false; return; } if (!this.gh || this.gh.userData.k !== type + fac) { if (this.gh) this.scene.remove(this.gh); this.gh = new THREE.Group(); this.gh.userData.k = type + fac; for (const p of M.parts) { const g = p.geo.clone(), n = g.attributes.position.count; g.setAttribute('aData', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aTeam', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const me = new THREE.Mesh(g, this.ents.ghostMat); if (p.pivot) me.position.set(...p.pivot); this.gh.add(me); } this.scene.add(this.gh); } this.gh.visible = true; this.gh.position.set(x, y, z); for (const c of this.gh.children) { const a = c.geometry.attributes.aData; if (a.array[3] !== (ok ? 0 : 1)) { for (let i = 3; i < a.array.length; i += 4) a.array[i] = ok ? 0 : 1; a.needsUpdate = true; } } }
  makeReflection() {
    this.rrt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); G.tRefl.value = this.rrt.texture; this.rcam = new THREE.PerspectiveCamera();
  }
  renderReflection() {
    const t = this.terrain; if (!this.rrt) return; if (this.frame % 2) return; const m = this.world.map, f = this.focus; let wet = false; const R = this.dist * .42; for (let j = -3; j <= 3 && !wet; j++) for (let i = -3; i <= 3; i++) if (heightAt(m.H, f.x + i * R / 3, f.z + j * R / 3) < .3) { wet = true; break; } wet = wet && !!t.water; const ground = Math.max(.32, this.focus.y); const H = wet && ground < 2.5 ? .32 : ground; G.uReflOn.value = 1; G.uReflH.value = H; if (t.reflOn) t.reflOn.value = H === .32 ? 1 : 0;
    const c = this.rcam, cam = this.cam; c.fov = cam.fov; c.aspect = cam.aspect; c.near = cam.near; c.far = cam.far; const p = cam.position; c.position.set(p.x, 2 * H - p.y, p.z); c.up.set(0, 1, 0); const d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); c.lookAt(c.position.x + d.x, c.position.y - d.y, c.position.z + d.z); c.updateMatrixWorld(); c.updateProjectionMatrix();
    // clip everything below the water line
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -H + .06).applyMatrix4(c.matrixWorldInverse), v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = c.projectionMatrix, q = new THREE.Vector4((Math.sign(v.x) + pm.elements[8]) / pm.elements[0], (Math.sign(v.y) + pm.elements[9]) / pm.elements[5], -1, (1 + pm.elements[10]) / pm.elements[14]); v.multiplyScalar(2 / v.dot(q)); pm.elements[2] = v.x; pm.elements[6] = v.y; pm.elements[10] = v.z + 1; pm.elements[14] = v.w;
    G.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); const hide = [t.water, t.grass, this.rings, this.weather, this.fx.tm].filter(Boolean); hide.forEach((o) => { o.visible = false; }); const sh = this.r.shadowMap.autoUpdate, bg = this.scene.background; this.r.shadowMap.autoUpdate = false; this.scene.background = null; this.r.setClearColor(0, 0); const ot = this.r.getRenderTarget(), ac = this.r.autoClear; this.r.autoClear = true; G.tRefl.value = this.blank ||= new THREE.DataTexture(new Uint8Array(4), 1, 1); this.blank.needsUpdate = this.blank.version === 0; this.r.setRenderTarget(this.rrt); const lv = LOD.v; LOD.v = 2; this.r.render(this.scene, c); LOD.v = lv; this.r.setRenderTarget(ot); G.tRefl.value = this.rrt.texture; this.r.autoClear = ac; this.r.shadowMap.autoUpdate = sh; this.scene.background = bg; hide.forEach((o) => { o.visible = true; });
  }
  look2(x, z, snap) { const L = HALF - 22; this.tf.set(Math.max(-L, Math.min(L, x)), 0, Math.max(-L, Math.min(L, z))); if (snap) { this.focus.copy(this.tf); this.focus.y = Math.max(0, heightAt(this.world.map.H, x, z)); } }
  pan(dx, dy) { const k = this.dist / 118; this.look2(this.tf.x + (CAM_RIGHT.x * dx + CAM_DIR.x * dy / Math.hypot(CAM_DIR.x, CAM_DIR.z)) * k, this.tf.z + (CAM_RIGHT.z * dx + CAM_DIR.z * dy / Math.hypot(CAM_DIR.x, CAM_DIR.z)) * k); }
  zoom(d) { this.tdist = Math.max(62, Math.min(this.maxDist || 190, this.tdist * Math.exp(d))); }
  updateCam(dt) {
    const k = 1 - Math.exp(-dt * 13); this.focus.x += (this.tf.x - this.focus.x) * k; this.focus.z += (this.tf.z - this.focus.z) * k; const y = Math.max(.3, heightAt(this.world.map.H, this.focus.x, this.focus.z)); this.focus.y += (y - this.focus.y) * (1 - Math.exp(-dt * 3)); this.dist += (this.tdist - this.dist) * (1 - Math.exp(-dt * 9));
    const c = this.cam; c.position.copy(this.focus).addScaledVector(CAM_DIR, this.dist); c.lookAt(this.focus); const s = this.fx.shake; if (s > .01) { const t = this.clock * 34; c.position.x += Math.sin(t * 1.1) * s * .55; c.position.y += Math.sin(t * 1.7) * s * .55; c.position.z += Math.cos(t * 1.3) * s * .55; } c.updateMatrixWorld(); G.uFocus.value.copy(this.focus);
    const hw = Math.tan(c.fov * Math.PI / 360) * this.dist; const R = Math.max(hw * c.aspect, hw / Math.sin(.733)) * 1.08; this.ents.view.x = this.focus.x; this.ents.view.z = this.focus.z; this.ents.view.r = (hw * c.aspect + hw / .669) * .78 + 8;
    // fit the shadow map to the view and snap it to texels so edges stay still
    const sun = this.sun, S = R + 14, cam = sun.shadow.camera, d = G.uSunDir.value; if (Math.abs((this.sS || 0) - S) > 2 || !this.sS) { this.sS = S; cam.left = -S; cam.right = S; cam.top = S; cam.bottom = -S; cam.near = 1; cam.far = 420; cam.updateProjectionMatrix(); } const tx = this.sS * 2 / this.q.shadow; const rx = new THREE.Vector3(d.z, 0, -d.x).normalize(), uy = new THREE.Vector3().crossVectors(d, rx).normalize(); const a = Math.round(this.focus.dot(rx) / tx) * tx, b = Math.round(this.focus.dot(uy) / tx) * tx, e = this.focus.dot(d); const t = new THREE.Vector3().addScaledVector(rx, a).addScaledVector(uy, b).addScaledVector(d, e); sun.target.position.copy(t); sun.position.copy(t).addScaledVector(d, 200); sun.target.updateMatrixWorld();
  }
  // mouse position to ground point by marching the height field
  ground(mx, my) { const o = this.cam.position, d = new THREE.Vector3(mx / this.w * 2 - 1, 1 - my / this.h * 2, .5).unproject(this.cam).sub(o).normalize(); let t = (o.y - 40) / -d.y; const H = this.world.map.H; for (let i = 0; i < 160; i++) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, h = Math.max(.32, heightAt(H, x, z)); if (y <= h + .05) return { x, z, y: h }; t += Math.max(.1, (y - h) * .6); } const q = -o.y / d.y; return { x: o.x + d.x * q, y: 0, z: o.z + d.z * q }; }
  // screen point to the horizontal plane at height y (defaults to the ground at the focus)
  flat(mx, my, y = this.focus.y) { const o = this.cam.position, d = new THREE.Vector3(mx / this.w * 2 - 1, 1 - my / this.h * 2, .5).unproject(this.cam).sub(o); const t = (y - o.y) / d.y; return { x: o.x + d.x * t, z: o.z + d.z * t }; }
  project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x + 1) * this.w / 2, y: (1 - v.y) * this.h / 2, s: this.h / (2 * Math.tan(this.cam.fov * Math.PI / 360) * this.cam.position.distanceTo(new THREE.Vector3(x, y, z))) }; }
  event(o) { this.fx.event(o); if (o.t === 'placed') { this.terrain.pad(o.e, true); this.dress.clear(o.e); } if (o.t === 'blast') this.dress.blast(o.x, o.z, o.w === 'missile' ? 26 : (o.r || 2.5) * .8); if (o.t === 'fell') this.terrain.fell(o.k, G.uTime.value); }
  render(dt, alpha, pid) {
    this.frame++; if (this.flushOld && this.frame > 6) this.flushOld(); this.clock += dt; G.uTime.value += dt; this.updateCam(dt); const p = this.world.players[pid]; G.uFowOn.value = p ? 1 : 0; if (p) { this.fow.target(p.vis, p.seen); this.fow.update(dt, this.frame < 4); } this.storm(dt);
    this.dress.update(dt); this.ents.update(dt, alpha, pid); this.fx.update(dt, pid); this.cam.updateMatrixWorld(); this.lamps.update(dt, this.cam, this.fx.fires); this.air?.update(); this.ringA.needsUpdate = this.ringC.needsUpdate = true; this.rings.geometry.instanceCount = this.ringN; this.rings.visible = this.ringN > 0; this.grade.uniforms.get('white').value = Math.max(0, (this.fx.white || 0) - .25) * .9;
    LOD.v = this.dist > 84 ? 1 : 0; this.terrain.thin(this.dist); this.r.info.reset(); this.renderReflection(); this.comp.render(dt); this.ringN = 0; if (this.frame === 2) this.r.domElement.classList.add('on'); this.frames++; this.fpsT += dt; if (this.fpsT > .5) { this.fps = this.frames / this.fpsT; this.fpsT = this.frames = 0; }
  }
  // Frees the current scene. Materials are released by the returned function, called once the next scene has compiled, so its shaders are reused.
  dispose() { if (!this.scene) return null; const mats = new Set(); this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => mats.add(m)); if (o.customDepthMaterial) mats.add(o.customDepthMaterial); if (o.isInstancedMesh) o.dispose(); }); this.comp?.dispose(); this.env?.dispose(); this.fx?.rt.dispose(); this.sun?.shadow.map?.dispose(); this.rrt?.dispose(); this.rrt = null; G.tRefl.value = null; G.uReflOn.value = 0; this.weather = null; this.gh = null; this.scene = null; this.sS = 0; return () => { mats.forEach((m) => m.dispose()); this.flushOld = null; }; }
}
