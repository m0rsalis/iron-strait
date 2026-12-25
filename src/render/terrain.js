// Ground, grass, water, trees and rocks.
import * as THREE from 'three';
import { N, HN, HALF, SIZE, heightAt, fbm, smooth } from '../sim/map.js';
import { CELL } from '../sim/data.js';
import { G, patch, depthPatch, COMMON, CAM_DIR, CAM_RIGHT, CAM_UP } from './globals.js';

const THEME = {
  summer: { grassA: [.60, .615, .41], grassB: [.80, .72, .46], tuft: [.105, .145, .040], tuftDry: [.23, .185, .072], tree: [.66, .78, .50], leaf: [.95, .66, .34], sand: [1.0, .93, .8], water: [.010, .030, .036], shallow: [.055, .105, .092] },
  dusk: { grassA: [.56, .58, .42], grassB: [.78, .68, .48], tuft: [.105, .11, .046], tuftDry: [.20, .155, .072], tree: [.62, .64, .48], leaf: [1.15, .74, .34], sand: [1.0, .9, .76], water: [.012, .028, .040], shallow: [.065, .098, .092] },
  winter: { grassA: [.8, .82, .74], grassB: [.9, .86, .75], tuft: [.22, .20, .12], tuftDry: [.38, .33, .22], tree: [.70, .82, .70], leaf: [.7, .6, .45], sand: [.8, .84, .9], water: [.008, .025, .036], shallow: [.045, .085, .102] },
  rain: { grassA: [.50, .555, .36], grassB: [.68, .60, .41], tuft: [.072, .112, .034], tuftDry: [.155, .135, .050], tree: [.55, .70, .46], leaf: [.8, .82, .42], sand: [.8, .78, .7], water: [.012, .028, .029], shallow: [.045, .075, .063] },
};
const TREE_VERT = /* glsl */`
  vec3 iPos = aT.xyz; float sc = aT.w; vec2 ext = aE.xy * sc; float mir = aV.y > .5 ? -1. : 1.;
  vec2 hb = uHull[int(aV.x) * 7 + int(position.z)]; vec2 q = vec2(mix(hb.x, hb.y, position.x) * mir, position.y); vTU = vec2(mod(aV.x, 4.) + (mir > 0. ? q.x + .5 : .5 - q.x), floor(aV.x / 4.) + 1. - q.y) / vec2(4., 2.);
  float hgt = max(q.y * ext.y - aE.z * sc, 0.); float sway = hgt * hgt * .0011 * (sin(uTime * 1.3 + iPos.x * .21 + iPos.z * .17) + .5 * sin(uTime * 2.7 + iPos.x * .5)) * uSway; float fallK = clamp((uTime - aV.w) * .8, 0., 1.) * step(.001, aV.w); fallK *= fallK;
`;
export class Terrain {
  constructor(world, assets, theme, quality, sun) {
    const m = world.map; this.w = world; this.m = m; this.th = THEME[theme]; this.theme = theme; this.group = new THREE.Group(); this.q = quality; this.assets = assets;
    this.makeMaps(); this.makeGround(assets); if (quality.grass > 0) this.makeGrass(); this.makeWater(); this.makeTrees(assets.tree); this.makeRocks(assets.rocks);
  }
  makeMaps() {
    const m = this.m; const hd = new Uint16Array(HN * HN); for (let i = 0; i < hd.length; i++) hd[i] = THREE.DataUtils.toHalfFloat(m.H[i]);
    const ht = new THREE.DataTexture(hd, HN, HN, THREE.RedFormat, THREE.HalfFloatType); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true; G.uHeight.value = ht;
    // R road, G forest, B worn ground (bases, villages), A concrete pads
    const d = this.mask = new Uint8Array(HN * HN * 4); const near = [...m.starts.map((s) => [s.x, s.z, 40, .5]), [m.village.x, m.village.z, 40, .72], ...m.hamlets.map((h) => [h.x, h.z, 24, .7]), ...m.nodes.map((n) => [n.x, n.z, 17, 1])];
    for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) { const k = j * HN + i, x = i * 2 - HALF, z = j * 2 - HALF; let f = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const cx = (i >> 1) + a, cz = (j >> 1) + b; if (cx < 0 || cz < 0 || cx >= N || cz >= N) continue; f += m.forest[cz * N + cx] > 0 ? 1 : 0; n++; } let w = 0; for (const [a, b, r, s] of near) w = Math.max(w, s * smooth(r, r * .3, Math.hypot(x - a, z - b))); d[k * 4] = m.road[k] * 255; d[k * 4 + 1] = f / n * 255; d[k * 4 + 2] = w * 255; }
    this.maskTex = new THREE.DataTexture(d, HN, HN, THREE.RGBAFormat); this.maskTex.magFilter = this.maskTex.minFilter = THREE.LinearFilter; this.maskTex.needsUpdate = true; G.uMask.value = this.maskTex;
  }
  pad(b, on) { const d = this.mask; for (let j = b.cz * 2 - 1; j <= (b.cz + b.d.h) * 2 + 1; j++) for (let i = b.cx * 2 - 1; i <= (b.cx + b.d.w) * 2 + 1; i++) if (i >= 0 && j >= 0 && i < HN && j < HN) { const inn = j >= b.cz * 2 && i >= b.cx * 2 && j <= (b.cz + b.d.h) * 2 && i <= (b.cx + b.d.w) * 2; const k = (j * HN + i) * 4; if (on) { if (!b.d.neutral) d[k + 3] = Math.max(d[k + 3], inn ? 255 : 90); d[k + 2] = Math.max(d[k + 2], 200); } } this.maskTex.needsUpdate = true; }
  makeGround(as) {
    const C = 12, seg = (HN - 1) / C; const H = this.m.H; const gh = (i, j) => H[Math.min(HN - 1, Math.max(0, j)) * HN + Math.min(HN - 1, Math.max(0, i))]; const t = this.th;
    const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 1 });
    const L = (n) => n; const v3 = (a) => new THREE.Vector3(...a);
    patch(mat, { key: 'ground', uniforms: { tA: { value: as.ground.a }, tN: { value: as.ground.n }, uGA: { value: v3(t.grassA) }, uGB: { value: v3(t.grassB) }, uSand: { value: v3(t.sand) }, uHeight: G.uHeight, uMask: G.uMask, uGround: G.uGround, tRefl: G.tRefl, uReflM: G.uReflM, uReflOn: G.uReflOn, uReflH: G.uReflH },
      fpars: /* glsl */`
      precision highp sampler2DArray; uniform sampler2DArray tA, tN; uniform vec3 uGA, uGB, uSand; uniform sampler2D uMask, uGround, tRefl; uniform mat4 uReflM; uniform float uReflOn, uReflH;
      vec4 gCol = vec4(0.), gNrm = vec4(0.); float gH = -1.; vec2 gDx, gDy; vec4 gWear; float gPud;
      void lay(float l, float w, float s, vec3 tint, vec2 p) { if (w < .012) return; vec2 uv = p / s; vec2 dx = gDx / s, dy = gDy / s;
        vec4 a = textureGrad(tA, vec3(uv, l), dx, dy), n = textureGrad(tN, vec3(uv, l), dx, dy);
        float br = smoothstep(.40, .60, texture2D(uNoise, p * .013 + l * .17).b); if (br > .02) { vec2 u2 = mat2(.62, .78, -.78, .62) * uv * .77 + .31; mat2 r2 = mat2(.62, .78, -.78, .62) * .77; vec4 a2 = textureGrad(tA, vec3(u2, l), r2 * dx, r2 * dy), n2 = textureGrad(tN, vec3(u2, l), r2 * dx, r2 * dy); a = mix(a, a2, br); n = mix(n, n2, br); }
        // height-weighted blend keeps stones poking through mud and so on
        float k = w * (.25 + a.a * 1.5); k = k * k * k; gCol += vec4(a.rgb * tint, 1.) * k; gNrm += n * k; }
      `,
      color: /* glsl */`
      vec2 P = vWPos.xz; gDx = dFdx(P); gDy = dFdy(P); vec4 M = texture2D(uMask, mapUv(P)); gWear = texture2D(uGround, mapUv(P));
      vec3 wn = normalize(vWN); vec4 nz = texture2D(uNoise, P * .011), nf = texture2D(uNoise, P * .061), nd = texture2D(uNoise, P * .27); float slope = 1. - wn.y;
      float hN = vWPos.y + (nf.r - .5) * 1.6; float rock = smoothstep(.16, .30, slope + (nf.g - .5) * .16); float sand = smoothstep(1.7, .7, hN) * (1. - rock);
      float road = smoothstep(.32, .72, M.r + (nf.b - .5) * .35); float forest = smoothstep(.25, .75, M.g + (nf.r - .5) * .5); float worn = smoothstep(.30, .72, M.b * 1.15 + (nf.g - .5) * .8 + (nz.g - .5) * .5 + (nd.r - .5) * .75); worn = max(worn, smoothstep(.64, .74, nz.b * .55 + nf.g * .35 + nd.b * .14) * .9); float pad = smoothstep(.45, .6, M.a + (nf.b - .5) * .25);
      float track = gWear.r, burn = gWear.g; float g = (1. - rock) * (1. - sand) * (1. - road) * (1. - forest * .85) * (1. - pad); float dry = smoothstep(.38, .66, nz.r + (nd.g - .5) * .4); float mud = max(worn * .95, track * .95) * (1. - pad * .8);
      float field = smoothstep(.55, .6, nz.b);
      vec3 macro = mix(vec3(.78), vec3(1.18), nz.a) * mix(vec3(1.), vec3(1.08, 1., .86), nz.g);
      lay(0., g * (1. - dry) * (1. - mud), 3.4, uGA * macro * vec3(.62, .72, .5), P); lay(1., g * dry * (1. - mud), 4.2, uGB * macro * vec3(.95, .98, .8), P);
      lay(2., forest * (1. - rock) * (1. - road) * (1. - sand) * (1. - pad), 4., vec3(.8, .78, .66) * macro, P); lay(4., sand * (1. - road), 5., uSand * mix(.6, 1., smoothstep(-.3, 1.2, vWPos.y)), P);
      lay(5., (1. - rock) * mud * (1. - road * .5), 3.6, vec3(.70, .53, .37), P); lay(6., road * (1. - pad), 3.2, vec3(.60, .56, .50) * (1. - .35 * track), P);
      float slab = 1.; if (pad > .01) { // cast slabs, each a slightly different grey, with dark joints between them
        vec2 sl = abs(fract(P / 4.) - .5); float jt = smoothstep(.474, .492, max(sl.x, sl.y) + (nf.g - .5) * .016) * smoothstep(.3, .1, max(fwidth(P.x), fwidth(P.y))); slab = mix(.80, 1.16, fract(sin(dot(floor(P / 4.), vec2(12.98, 78.23))) * 43758.5)) * (1. - jt * .6); }
      lay(8., pad, 6., vec3(.60, .60, .57) * slab * mix(.50, 1.05, nf.a) * (1. - .45 * track), P); if (pad > .1) lay(5., pad * smoothstep(.50, .66, nf.r * .5 + nz.g * .3 + track * .5), 3.6, vec3(.62, .47, .33), P);
      if (rock > .01) { // two side projections blended by facing, with bedding planes, water stains and moss on the ledges
        vec2 aw = pow(abs(wn.xz) + 1e-4, vec2(4.)); aw /= aw.x + aw.y; float along = dot(P, vec2(.71, -.71)); float bed = texture2D(uNoise, vec2(along * .006, vWPos.y * .085 + nf.r * .05)).g, stain = texture2D(uNoise, vec2(along * .055, vWPos.y * .012)).b, blotch = texture2D(uNoise, P * .027 + vWPos.y * .02).r;
        vec3 rt = mix(vec3(.46, .45, .43), vec3(.74, .72, .67), smoothstep(.3, .7, bed)) * mix(1.1, .55, smoothstep(.48, .72, stain)) * mix(.72, 1.12, blotch); rt = mix(rt, rt * vec3(1.05, .86, .66), smoothstep(.55, .75, nz.g)); rt = mix(rt, vec3(.36, .42, .22), smoothstep(.45, .22, slope) * smoothstep(.45, .6, nf.a) * .8 * (1. - uSnow));
        vec2 r1 = vec2(vWPos.z, vWPos.y * 1.1), r2 = vec2(vWPos.x + 3.7, vWPos.y * 1.1); gDx = dFdx(r1); gDy = dFdy(r1); lay(3., rock * aw.x, 7.5, rt, r1); gDx = dFdx(r2); gDy = dFdy(r2); lay(3., rock * aw.y, 7.5, rt, r2); gDx = dFdx(P); gDy = dFdy(P); }
      float snowK = uSnow * smoothstep(.42, .16, slope + (nf.g - .5) * .2) * smoothstep(.2, 1.0, hN) * (1. - .75 * road) * (1. - .6 * worn) * (1. - pad * .72) * (1. - track * .8) * (1. - forest * .25) * smoothstep(.18, .42, nz.r * .55 + nf.a * .45); if (snowK > .01) lay(9., snowK * 2.6, 5., vec3(.93, .97, 1.04), P);
      gCol.rgb /= gCol.a; gNrm /= max(gCol.a, 1e-5);
      gCol.rgb = mix(gCol.rgb, vec3(.018, .016, .014) + gCol.rgb * .12, clamp(burn * (.75 + nf.b * .5), 0., .93));
      float wetEdge = smoothstep(.85, .1, vWPos.y); gPud = smoothstep(0., .3, uWet) * smoothstep(.66 - uWet * .10, .72 - uWet * .10, nz.a * .42 + nf.r * .30 + (worn * .6 * (1. - pad) + track * .5 + road * .7 * (1. - pad) - pad * .35) * .24 + (1. - gNrm.a) * .1) * smoothstep(.05, .012, slope) * (1. - rock) * (1. - snowK * .8); gPud = max(gPud, wetEdge * .75);
      gCol.rgb *= mix(1., .52, uWet * .8); gCol.rgb = mix(gCol.rgb, gCol.rgb * vec3(.34, .31, .27) + vec3(.006, .005, .004), gPud * .85); diffuseColor.rgb = gCol.rgb;`,
      vpars: 'varying vec3 vWN;\n', vert: 'vWN = normal;',
      rough: 'roughnessFactor = clamp(mix(gNrm.b, gNrm.b * .62, uWet), .05, 1.); roughnessFactor = mix(roughnessFactor, .04, gPud); roughnessFactor = mix(roughnessFactor, 1., burn * .6);',
      normal: /* glsl */`{ vec2 nn = (gNrm.rg * 2. - 1.) * 1.15; nn *= 1. - gPud * .97; nn.x += (track - texture2D(uGround, mapUv(P + vec2(.3, 0.))).r) * .32; nn.y += (track - texture2D(uGround, mapUv(P + vec2(0., .3))).r) * .32;
        if (gPud > .05 && uWet > .65) { vec2 rp = P * 1.4; vec2 ci = floor(rp), cf = fract(rp) - .5; float rnd = fract(sin(dot(ci, vec2(12.98, 78.23))) * 43758.5); float rt = fract(uTime * 1.3 + rnd * 7.); float rd = length(cf); nn += normalize(cf + 1e-4) * sin((rd - rt * .5) * 40.) * smoothstep(.1, .0, abs(rd - rt * .5)) * (1. - rt) * .35 * gPud; }
        vec3 w = normalize(wn + vec3(nn.x, 0., nn.y)); normal = normalize((viewMatrix * vec4(w, 0.)).xyz); }`,
      ao: 'reflectedLight.indirectDiffuse *= mix(1., gNrm.a, .8); reflectedLight.indirectSpecular *= mix(1., gNrm.a, .8);',
      preout: /* glsl */`if (uReflOn > .5 && uWet > .1) { float sheen = max(gPud, uWet * .16 * (1. - gNrm.b) * smoothstep(.12, .02, slope)); if (sheen > .02) { vec4 rp = uReflM * vec4(vWPos, 1.); vec2 ru = rp.xy / rp.w + (gNrm.rg * 2. - 1.) * (1. - gPud) * .05; if (gPud > .05 && uWet > .65) ru += (texture2D(uNoise, P * .5 + uTime * .35).rg - .5) * .006; vec4 rc = textureLod(tRefl, clamp(ru, .002, .998), mix(4., .6, gPud));
        vec3 V = normalize(cameraPosition - vWPos); float fr = .10 + .9 * pow(1. - max(V.y, 0.), 3.5); vec3 sky = uHaze * .26; float rl = dot(rc.rgb, vec3(.33)), rs = (max(rc.r, max(rc.g, rc.b)) - min(rc.r, min(rc.g, rc.b))) / max(rl, .001); rc.rgb *= min(1., mix(.10, 3., smoothstep(.5, 1.6, rs)) / max(rl, .001)); vec3 rf = mix(sky, rc.rgb, rc.a); float k = clamp(sheen * (fr * 1.7 + .12), 0., .62) * smoothstep(9., 2., abs(vWPos.y - uReflH)); outgoingLight = mix(outgoingLight, rf, k); } }`,
      hook: (s) => { s.fragmentShader = s.fragmentShader.replace('varying vec3 vWPos;', 'varying vec3 vWPos; varying vec3 vWN;'); } });
    this.groundMat = mat;
    for (let cz = 0; cz < C; cz++) for (let cx = 0; cx < C; cx++) {
      const n = seg + 1, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), idx = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = cx * seg + i, b = cz * seg + j, k = (j * n + i) * 3; pos[k] = a * 2 - HALF; pos[k + 1] = gh(a, b); pos[k + 2] = b * 2 - HALF; const nx = gh(a - 1, b) - gh(a + 1, b), nz = gh(a, b - 1) - gh(a, b + 1), l = Math.hypot(nx, 4, nz); { const st = smooth(.35, 1.3, Math.hypot(nx, nz) / 4) * (a > 1 && b > 1 && a < HN - 2 && b < HN - 2 ? 1 : 0); if (st > 0) { const h1 = Math.sin(a * 127.1 + b * 311.7) * 43758.5453, h2 = Math.sin(a * 269.5 + b * 183.3) * 43758.5453, h3 = Math.sin(a * 41.3 + b * 97.9) * 24634.6345; pos[k] += (h1 - Math.floor(h1) - .5) * 1.5 * st; pos[k + 2] += (h2 - Math.floor(h2) - .5) * 1.5 * st; pos[k + 1] += (h3 - Math.floor(h3) - .5) * .9 * st; } } nor[k] = nx / l; nor[k + 1] = 4 / l; nor[k + 2] = nz / l; if (i < seg && j < seg) { const q = j * n + i; const d1 = Math.abs(gh(a, b) - gh(a + 1, b + 1)), d2 = Math.abs(gh(a + 1, b) - gh(a, b + 1)); if (d1 < d2) idx.push(q, q + n, q + n + 1, q, q + n + 1, q + 1); else idx.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere(); const me = new THREE.Mesh(g, mat); me.receiveShadow = true; me.castShadow = true; me.matrixAutoUpdate = false; this.group.add(me);
    }
  }
  thin(dist) { if (this.grass) this.grass.geometry.instanceCount = Math.floor(this.grassN * Math.max(.42, Math.min(1, 1.55 - dist * .0095))); }
  makeGrass() {
    const n = Math.floor(95000 * this.q.grass), L = 160; const blades = 7, pos = [], nor = [], idx = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let b = 0; b < blades; b++) { const a = r() * 6.28, d = r() * .42, x = Math.cos(a) * d, z = Math.sin(a) * d, w = .019 + r() * .017, h = .42 + r() * .58, yaw = r() * 6.28, lx = (r() - .5) * .5, lz = (r() - .5) * .5, cx = Math.cos(yaw) * w, cz = Math.sin(yaw) * w, k = pos.length / 3; pos.push(x - cx, 0, z - cz, x + cx, 0, z + cz, x + lx * .4 - cx * .7, h * .6, z + lz * .4 - cz * .7, x + lx * .4 + cx * .7, h * .6, z + lz * .4 + cz * .7, x + lx, h, z + lz); for (let q = 0; q < 5; q++) nor.push(lx * .6, 1, lz * .6); if (b < 3) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); else idx.push(k, k + 1, k + 4); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = r() * L; o[i * 4 + 1] = r() * L; o[i * 4 + 2] = r(); o[i * 4 + 3] = r(); } g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const t = this.th; const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85, envMapIntensity: .8 });
    patch(mat, { key: 'grass', uniforms: { uL: { value: L }, uC1: { value: new THREE.Vector3(...t.tuft) }, uC2: { value: new THREE.Vector3(...t.tuftDry) } },
      vpars: `attribute vec4 aO; uniform float uL, uTime, uSnow; uniform vec3 uFocus; uniform vec2 uWind; uniform sampler2D uHeight, uMask, uGround, uNoise; varying vec3 vGC; uniform vec3 uC1, uC2;\n`,
      vert: /* glsl */`
      vec2 gp = mod(aO.xy - uFocus.xz, uL) - uL * .5 + uFocus.xz; vec2 guv = (gp + ${HALF.toFixed(1)}) / ${SIZE.toFixed(1)}; vec2 huv = (guv * ${(HN - 1).toFixed(1)} + .5) / ${HN.toFixed(1)}; float gy = texture2D(uHeight, huv).r; vec4 gm = texture2D(uMask, guv), gw = texture2D(uGround, guv), n1 = texture2D(uNoise, gp * .011), n2 = texture2D(uNoise, gp * .061);
      float sl = abs(texture2D(uHeight, huv + vec2(.0035, 0.)).r - gy) + abs(texture2D(uHeight, huv + vec2(0., .0035)).r - gy);
      float dens = smoothstep(.1, .55, 1. - max(max(gm.r * 1.6, gm.g * .72), max(gm.b * 1.25, gm.a * 3.)) + (n2.r - .5) * .7) * step(gm.a, .05) * step(1.55 + n2.g * .8, gy) * smoothstep(1.3, .6, sl) * step(gw.r + gw.g * 1.4, .32); dens *= mix(1., .28 * step(.5, n2.b), uSnow); dens *= smoothstep(uL * .5, uL * .42, length(gp - uFocus.xz) * .9);
      float gh = (dens > aO.z ? 1. : 0.) * (.22 + .40 * aO.w + .30 * aO.w * aO.w * aO.w) * (.6 + n1.a * .8); float ga = aO.w * 40.; transformed.xz = mat2(cos(ga), sin(ga), -sin(ga), cos(ga)) * transformed.xz * (.8 + gh);
      float gust = texture2D(uNoise, gp * .012 - uWind * uTime * .06).g; vec2 bend = uWind * (gust * .55 + .12 * sin(uTime * 3. + aO.w * 30.)) * position.y * position.y; transformed.y *= gh; transformed.xz += bend * gh; transformed += vec3(gp.x, gy - .02, gp.y); if (gh < .01) transformed = vec3(0., -500., 0.);
      float dry = smoothstep(.35, .7, n1.r + (aO.z - .5) * .3); vGC = mix(uC1, uC2 * vec3(.60, .58, .60), dry) * (.95 + position.y * 1.05) * mix(.8, 1.2, n1.a) * mix(vec3(1.), mix(vec3(.82, .95, .9), vec3(1.35, 1.18, .85), aO.z), .7);`,
      color: 'diffuseColor.rgb = vGC * mix(1., .7, uWet);', fpars: 'varying vec3 vGC;\n', normal: 'normal = normalize((viewMatrix * vec4(normalize(vec3(.12, 1., .12)), 0.)).xyz);' });
    this.grassN = n; const me = this.grass = new THREE.Mesh(g, mat); me.frustumCulled = false; me.receiveShadow = true; this.group.add(me);
  }
  makeWater() {
    if (this.m.def.water < .02) return; const t = this.th; const g = new THREE.PlaneGeometry(SIZE * 2.2, SIZE * 2.2, 1, 1).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ transparent: true, roughness: .07, metalness: 0, envMapIntensity: 1.25 }); this.reflU = { value: null }; this.reflM = { value: new THREE.Matrix4() }; this.reflOn = { value: 0 };
    patch(mat, { key: 'water', uniforms: { uDeep: { value: new THREE.Vector3(...t.water) }, uShal: { value: new THREE.Vector3(...t.shallow) }, tRefl: G.tRefl, uRM: G.uReflM, uRO: this.reflOn, uHeight: G.uHeight },
      fpars: /* glsl */`uniform vec3 uDeep, uShal; uniform sampler2D tRefl, uHeight; uniform mat4 uRM; uniform float uRO; vec2 wN; float wD, wF, wA;
      vec2 wav(vec2 p, float s, vec2 d, float a) { vec2 q = p * s + d * uTime; float e = .004; float h = texture2D(uNoise, q).r; return vec2(h - texture2D(uNoise, q + vec2(e, 0.)).r, h - texture2D(uNoise, q + vec2(0., e)).r) * a; }`,
      color: /* glsl */`{ vec2 P = vWPos.xz; vec2 hu = (mapUv(P) * ${(HN - 1).toFixed(1)} + .5) / ${HN.toFixed(1)}; bool inn = max(abs(P.x), abs(P.y)) < ${(HALF - 2).toFixed(1)}; float gy = inn ? texture2D(uHeight, hu).r : -8.; if (inn) { vec2 o = vec2(1.1, -1.1) / ${HN.toFixed(1)}; gy = max(gy, (texture2D(uHeight, hu + o.xx).r + texture2D(uHeight, hu + o.yy).r + texture2D(uHeight, hu + o.xy).r + texture2D(uHeight, hu + o.yx).r) * .25); } wD = .32 - gy; wD = max(0., wD - (texture2D(uNoise, P * .043).r * .30 + texture2D(uNoise, P * .17).g * .16 - .10) * smoothstep(1.4, .2, wD));
        wN = wav(P, .012, vec2(.011, .006), 7.) + wav(P, .034, vec2(-.014, .013), 4.5) + wav(P, .11, vec2(.03, -.021), 2.6) + wav(P, .27, vec2(-.05, .043), 1.5) + wav(P, .61, vec2(.09, .07), .7); wN *= .55 + .45 * smoothstep(0., 3., wD);
        float ab = 1. - exp(-wD * .62); vec3 c = mix(uShal, uDeep, smoothstep(.3, 4.5, wD)); float swell = sin(wD * 3.2 - uTime * 1.1 + texture2D(uNoise, P * .02).r * 7.); float fn = texture2D(uNoise, P * .09 + wN * .4 + uTime * .01).g * .6 + texture2D(uNoise, P * .31 - uTime * .015).b * .4;
        float lace = 1. - abs(texture2D(uNoise, P * .075 + wN * .5 + uTime * .006).r * 2. - 1.), lace2 = 1. - abs(texture2D(uNoise, P * .19 - uTime * .011).g * 2. - 1.); float web = smoothstep(.80, .97, lace * .6 + lace2 * .4); float run = .16 + .16 * sin(uTime * .8 + texture2D(uNoise, P * .015).g * 14.); wF = smoothstep(run + .10, run * .3, wD) * smoothstep(.34, .60, fn + .06) * (.22 + .6 * web) + web * smoothstep(1.7, .1, wD) * .7 + smoothstep(.80, 1., swell) * smoothstep(2.2, .5, wD) * smoothstep(.40, .62, fn) * web * .9; float caps = smoothstep(.735, .80, texture2D(uNoise, P * .017 + uTime * .012).a * .5 + fn * .5) * smoothstep(2.5, 6., wD); wF = clamp(wF + caps * .4 * (.35 + web), 0., 1.);
        c *= .82 + .36 * texture2D(uNoise, P * .007 + uTime * .002).b; diffuseColor.rgb = mix(c, vec3(.62, .66, .66), wF * .85); wA = clamp(max(ab * 1.02, wF), 0., 1.) * smoothstep(0., .09, wD); }`,
      rough: 'roughnessFactor = mix(.09, .7, wF);', normal: 'normal = normalize((viewMatrix * vec4(normalize(vec3(wN.x, 1., wN.y)), 0.)).xyz);',
      preout: /* glsl */`{ vec3 V = normalize(cameraPosition - vWPos); vec3 n = normalize(vec3(wN.x, 1., wN.y)); float fr = .045 + .955 * pow(1. - max(dot(n, V), 0.), 5.); if (uRO > .5) { vec4 rp = uRM * vec4(vWPos, 1.); vec2 ru = rp.xy / rp.w + wN * vec2(.5, .8); vec4 rc = texture2D(tRefl, clamp(ru, .002, .998)); outgoingLight = mix(outgoingLight, rc.rgb, clamp(fr * 2.6 + .10, 0., .7) * rc.a * (1. - wF)); } diffuseColor.a = clamp(max(wA, wA * .5 + fr), 0., 1.) * smoothstep(0., .07, wD); }` });
    const me = this.water = new THREE.Mesh(g, mat); me.position.y = .32; me.receiveShadow = true; me.renderOrder = 2; this.group.add(me);
  }
  makeTrees(tr) {
    const l = this.m.trees, n = l.length; if (!n) return; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 14 }, (_, i) => [i % 2, (i >> 1) / 6, i >> 1]).flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 14 }, () => [0, 0, 1]).flat(), 3)); g.setIndex(Array.from({ length: 6 }, (_, r) => [r * 2, r * 2 + 1, r * 2 + 3, r * 2, r * 2 + 3, r * 2 + 2]).flat());
    // draw front to back along the view axis to limit overdraw
    l.sort((a, b) => (b.x + b.z) - (a.x + a.z)); const T = new Float32Array(n * 4), E = new Float32Array(n * 3), V = new Float32Array(n * 4); this.byCell = new Map();
    l.forEach((t, i) => { const v = tr.meta.v[t.v]; T.set([t.x, heightAt(this.m.H, t.x, t.z) - .1, t.z, t.s], i * 4); E.set([v.w, v.h, v.dn], i * 3); V.set([t.v, t.m, t.t, 0], i * 4); if (t.c >= 0) { if (!this.byCell.has(t.c)) this.byCell.set(t.c, []); this.byCell.get(t.c).push(i); } });
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(T, 4)); g.setAttribute('aE', new THREE.InstancedBufferAttribute(E, 3)); this.treeV = new THREE.InstancedBufferAttribute(V, 4); g.setAttribute('aV', this.treeV); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const th = this.th, U = { uHull: { value: tr.hull }, tT: { value: tr.a }, tTN: { value: tr.n }, tTS: { value: tr.s }, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uTC: { value: new THREE.Vector3(...th.tree) }, uLC: { value: new THREE.Vector3(...th.leaf) }, uSway: { value: this.theme === 'rain' ? 1.8 : 1 }, uTime: G.uTime, uSunDir: G.uSunDir };
    const vp = 'uniform vec2 uHull[56]; attribute vec4 aT, aV; attribute vec3 aE; uniform float uSway; varying vec2 vTU;\n';
    const mat = new THREE.MeshStandardMaterial({ roughness: .9, envMapIntensity: .9, side: THREE.DoubleSide }); mat.alphaToCoverage = this.q.msaa > 0;
    patch(mat, { key: 'tree' + this.q.msaa, uniforms: U, vpars: 'uniform float uTime; uniform vec3 uCR, uCU; varying float vMir, vTint, vHg, vLeaf;\n' + vp,
      vert: TREE_VERT + 'transformed = iPos + uCR * (q.x * ext.x + sway + hgt * fallK * .9) + uCU * ((q.y * ext.y - aE.z * sc) * (1. - fallK * .93)); vMir = mir; vTint = aV.z; vHg = hgt / 9.; vLeaf = step(4.5, aV.x);',
      fpars: 'uniform sampler2D tT, tTN, tTS; uniform vec3 uTC, uLC; varying vec2 vTU; varying float vMir, vTint, vHg, vLeaf; vec4 tN4; float tSv, tAo;\n',
      color: /* glsl */`{ vec4 t = texture2D(tT, vTU); tN4 = texture2D(tTN, vTU); float lod = max(0., .5 * log2(max(dot(dFdx(vTU * vec2(2048., 1536.)), dFdx(vTU * vec2(2048., 1536.))), 1e-6))); float a = t.a * (1. + lod * .42); ${this.q.msaa > 0 ? 'a = (a - .42) / max(fwidth(a), .0001) + .5; if (a < .05) discard; diffuseColor.a = clamp(a, 0., 1.);' : 'if (a < .42) discard;'}
        vec3 c = t.rgb; float grn = smoothstep(-.02, .05, c.g - c.r * .92); c *= mix(vec3(1.), mix(uTC, uLC, vLeaf * .75) * mix(vec3(.72, .8, .7), vec3(1.12, 1.05, .9), vTint), grn); vec2 s2 = texture2D(tTS, vTU).rg; tSv = vMir > 0. ? s2.x : s2.y; tAo = tN4.b; float ao = tAo; c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, .84) * vec3(.93, .88, .84) * mix(.68, 1.10, ao) * mix(.6, 1.05, clamp(vHg, 0., 1.)); 
        float sn = uSnow * smoothstep(.15, .55, (tN4.g * 2. - 1.) + (t.g - .4) * .9 + (ao - .5) * .5); c = mix(c, vec3(.72, .77, .84), sn * .85); diffuseColor.rgb = c; }`,
      ao: 'reflectedLight.directDiffuse *= .10 + 2.35 * tSv; reflectedLight.directSpecular *= tSv * 1.5; reflectedLight.indirectDiffuse *= .22 + 1.35 * tAo * tAo; reflectedLight.indirectSpecular *= tAo;',
      normal: 'normal = normalize(vec3((tN4.r * 2. - 1.) * vMir, tN4.g * 2. - 1., .55));' });
    const me = this.trees = new THREE.Mesh(g, mat); me.frustumCulled = false; me.castShadow = true; me.receiveShadow = false;
    me.customDepthMaterial = depthPatch({ key: 'tree', side: THREE.DoubleSide, uniforms: U, vpars: 'uniform float uTime; uniform vec3 uSunDir;\n' + vp, vert: TREE_VERT + 'vec3 sR = normalize(vec3(uSunDir.z, 0., -uSunDir.x)), sU = normalize(cross(uSunDir, sR)); transformed = iPos + sR * (q.x * ext.x + sway) + sU * ((q.y * ext.y - aE.z * sc) * (1. - fallK * .93));', fpars: 'uniform sampler2D tT; varying vec2 vTU;\n', frag: 'if (texture2D(tT, vTU).a < .35) discard;' });
    this.group.add(me);
  }
  fell(cell, t) { const l = this.byCell?.get(cell); if (!l) return; for (const i of l) { this.treeV.array[i * 4 + 3] = Math.max(.01, t + (i % 5) * .08); this.treeV.addUpdateRange(i * 4, 4); } this.treeV.needsUpdate = true; }
  makeRocks(rk) {
    const l = this.m.rocks; const sets = rk.map(() => []); l.forEach((r) => sets[r.v % rk.length].push(r)); const src = rk[0].mat; const mat = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughness: 1, color: this.theme === 'winter' ? 0xdfe4ea : 0xffffff }); patch(mat, { key: 'rock', color: '#include <map_fragment>\n float wetR = smoothstep(1.1, .2, vWPos.y); diffuseColor.rgb = pow(mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * vec3(1.03, 1., .95), .62), vec3(.92)) * vec3(.94, .95, .95) * mix(1., .55, max(wetR, uWet * .5));', rough: 'roughnessFactor = mix(.95, .3, max(smoothstep(1.1, .2, vWPos.y), uWet * .7));', post: '' , emissive: '{ vec3 wnn = normalize((vec4(normal, 0.) * viewMatrix).xyz); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .85, .92), uSnow * smoothstep(.55, .85, wnn.y)); }' });
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    rk.forEach((r, i) => { if (!sets[i].length) return; r.geo.computeBoundingBox(); const c = r.geo.boundingBox.getCenter(new THREE.Vector3()); const br = Math.max(r.geo.boundingBox.max.x - c.x, r.geo.boundingBox.max.z - c.z) * .75, rh = (p) => Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => heightAt(this.m.H, p.x + a * br * p.s, p.z + b * br * p.s))); r.geo.translate(-c.x, -r.geo.boundingBox.min.y, -c.z); const tiles = new Map(); for (const p of sets[i]) { const k = Math.floor((p.x + HALF) / 48) * 100 + Math.floor((p.z + HALF) / 48); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(p); } for (const tl of tiles.values()) { const im = new THREE.InstancedMesh(r.geo, mat, tl.length); tl.forEach((p, k) => { q.setFromAxisAngle(up, p.r); M.compose(new THREE.Vector3(p.x, rh(p) - .3 * p.s, p.z), q, new THREE.Vector3(p.s, p.s, p.s)); im.setMatrixAt(k, M); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); this.group.add(im); } });
  }
}
