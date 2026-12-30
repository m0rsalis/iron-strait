// Fire. Every blaze is a body of burning gas in three dimensions: along each line of sight the light of its tongues is added up and what stands
// in front covers what is behind. Hot and pale low down, dark orange and sooty at the tips. fx.js adds the glow and the smoke above it.
import * as THREE from 'three';
import { G, COMMON, CAM_RIGHT, CAM_UP, CAM_DIR } from './globals.js';
import { GRADE, GRADE_GL, OVER } from './post.js';
import { DEPTH, DGL } from './fx.js'; import { noise3 } from './noise3.js';
const MAX = 240;
export class Flames {
  constructor(over) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = ['fP', 'fS'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, ...DEPTH, ...GRADE, ...OVER, t3: { value: noise3() }, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uCD: { value: CAM_DIR } },
      // fP: foot of the fire and its strength; fS: half width, height, a number of its own, how far it leans with the wind
      vertexShader: 'attribute vec4 fP, fS; uniform vec3 uCR, uCU, uCD; varying vec3 vQ, vW; varying float vK; varying vec4 vF; void main(){ vK = fP.w; vF = fS; float cu = uCU.y, b = -fS.x * .75, t = fS.y * cu + fS.x * .55; vQ = uCR * (position.x * (fS.x * 1.25 + abs(fS.w) * .5) + fS.w * .5 * position.y) + uCU * mix(b, t, position.y); vW = fP.xyz + vQ; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
      fragmentShader: GRADE_GL + COMMON + DGL + /* glsl */`precision highp sampler3D; uniform sampler3D t3; uniform vec3 uCR, uCD; varying vec3 vQ, vW; varying float vK; varying vec4 vF;
        void main(){ float gap = room(), W = vF.x, H = vF.y, t = uTime + vF.z * 40., st = W * 2.3 / 13., s = -W * 1.15, see = 1.; vec3 sum = vec3(0.); float so = 0.;
          for (int i = 0; i < 13; i++, s += st) { vec3 p = vQ - uCD * s; float in1 = min(1., (gap - s) / st); /* the step that ends in the ground or a wall counts by what is left of it */ if (in1 <= 0. || p.y < -.4) break; float y = p.y / H; if (y > 1.1) continue; vec3 q = p - uCR * vF.w * y * y; float r = length(q.xz) / W;
            float n0 = texture(t3, vec3(q.x * .085 + vF.z * 7., q.y * .045 - t * .20, q.z * .085 + vF.z * 3.)).g; q.xz += (n0 - .5) * W * 1.5 * y; r = length(q.xz) / W; if (r > 1.25) continue;
            vec4 n = vec4(texture(t3, vec3(q.x * .21, q.y * .088 - t * .47, q.z * .21) + vF.z * 5.).rg, texture(t3, vec3(q.x * .50, q.y * .22 - t * .95, q.z * .50) + vF.z * 9.).rg);
            float h = 1. - r * mix(.95, 1.9, y) - pow(max(y, 0.), 1.15) * 1.02 + (n.y - .5) * 1.7 * (.45 + y) + (.50 - n.x) * 1.05 + (n.w - .5) * .85; h *= mix(.6, 1., vK); float de = smoothstep(.12, .62, h) * smoothstep(-.4, .35, p.y) * in1; if (de < .01) continue;
            float hot = clamp(h * .72 - y * .62 + .13 + (n.z - .5) * .45, 0., 1.) * mix(.62, 1., smoothstep(.05, .7, de)); vec3 c = mix(vec3(.20, .055, .016) /* the tips are half soot, not red */, vec3(1., .23, .022), smoothstep(.05, .38, hot)); c = mix(c, vec3(1., .50, .10), smoothstep(.36, .72, hot)); c = mix(c, vec3(1., .67, .25), smoothstep(.74, 1., hot)); c *= mix(.40, 2.3, smoothstep(.08, 1., hot));
            float o = 1. - exp(-de * st / W * mix(4.2, 2.6, y)); sum += c * o * see; so += o * see * smoothstep(.55, .1, hot); see *= 1. - o; if (see < .04) break; }
          float a = 1. - see; a *= smoothstep(0., .35, vK); if (uFowOn > .5) a *= smoothstep(.1, .7, texture2D(uFow, mapUv(vW.xz)).r); if (a < .008) discard; vec3 col = sum / max(1. - see, .01) * 1.70 / exp_; gl_FragColor = vec4(srgb(grade(col)) * a, a * .90); }` });
    const me = this.me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 9; me.visible = false; over.add(me);
  }
  update(fires, on) {
    const [P, S] = this.at.map((a) => a.array); let n = 0; const w = G.uWind.value, lean = (w.x * CAM_RIGHT.x + w.y * CAM_RIGHT.z) * .5;
    for (const f of fires) { if (n >= MAX) break; if (!on(f)) continue; f.sd ??= Math.random(); f.age = Math.min(1, (f.age || 0) + (f.slow || .03)); const tongue = f.fs !== undefined, k = Math.min(1, f.t / 9) * f.age * (tongue ? .52 + .3 * Math.min(1, f.t / 24) : 1) /* out of a hatch: thin and torn, less of it as the fuel runs out */, s = tongue ? f.fs * (.45 + .55 * Math.min(1, f.t / 20)) : Math.min(2.6, f.s) * (f.burn ? .8 : 1) * (.65 + .35 * k), i = n++ * 4; P[i] = f.x; P[i + 1] = f.y; P[i + 2] = f.z; P[i + 3] = k; S[i] = tongue ? .55 + s * 1.1 : .75 + s * 1.25 + (f.low || 0) * .5; S[i + 1] = tongue ? (1.5 + s * 3.8) * (f.flat || 1) : 1.6 + s * 3.5 - (f.low || 0) * .7; S[i + 2] = f.sd; S[i + 3] = lean * (1 + s); }
    this.g.instanceCount = n; this.me.visible = n > 0 || (this.first = (this.first || 0) + 1) < 4; /* drawn empty at first, so that the first fire does not stall the picture */ if (n) for (const a of this.at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
// The blast at a muzzle: a torn tongue in the direction of the shot and, on guns with a brake, two jets to the sides. It lasts a few frames.
const NM = 256;
export class Muzzles {
  constructor(over) {
    this.h = 0; this.end = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -.22, 0, 1, -.22, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = ['mP', 'mD', 'mS'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NM * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); this.at[0].array.fill(-1e6); g.instanceCount = NM; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, ...DEPTH, ...GRADE, ...OVER, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uCD: { value: CAM_DIR } },
      // mP: muzzle and moment; mD: direction and length; mS: a number of its own, how long it lasts, how much goes to the sides
      vertexShader: 'attribute vec4 mP, mD, mS; uniform float uTime; uniform vec3 uCR, uCU, uCD; varying vec2 vU; varying float vT, vS, vB, vL; varying vec3 vW; void main(){ vT = (uTime - mP.w) / mS.y; vU = position.xy; vS = mS.x; vB = mS.z; vL = mD.w; if (vT < 0. || vT > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; } vec2 d = vec2(dot(mD.xyz, uCR), dot(mD.xyz, uCU)); float l = max(length(d), .3); d = normalize(d + vec2(1e-4)); float s = mD.w * (.62 + .5 * sqrt(vT)); vec2 q = d * position.y * s * mix(l, 1., .25) + vec2(d.y, -d.x) * position.x * s * mix(.36, .62, vB); vW = mP.xyz + uCR * q.x + uCU * q.y + uCD * .8; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
      fragmentShader: GRADE_GL + COMMON + DGL + /* glsl */`varying vec2 vU; varying float vT, vS, vB, vL; varying vec3 vW;
        void main(){ if (room() < -.4) discard; vec2 u = vec2(vU.x * mix(1., 1.72, vB), vU.y); float k = vL * .10; float big = smoothstep(6.8, 9., vL); /* a battleship: billows, not streaks */ vec2 q = vec2(u.x * k * mix(.8, .20, big), u.y * k * mix(.55, .42, big) - vT * .20) + vS * 17.; float n = texture2D(uNoise, q).r * .6 + texture2D(uNoise, q * 2.7 + .3).g * .4, n2 = texture2D(uNoise, q * 6.1).b;
          float y = max(u.y, 0.), w = .11 + .62 * sqrt(y) * (1. - y * .62), t = (1. - abs(u.x + (n - .5) * .5 * y) / w) * smoothstep(1., .30, y + (n - .5) * .55) * smoothstep(-.05, .03, u.y); // the tongue
          float r = length(vec2(u.x * .9, u.y * 1.5)); float sm = smoothstep(2.7, 2.35, vL) /* 1 for rifles and machine guns: a few pixels only, so no torn tongue but a white-hot star with a rim of orange */, ball = 1. - r / mix(.30, .40, sm); // the bright knot at the muzzle
          float star = 1. - r / (.24 + .62 * pow(abs(cos(atan(u.x, u.y + .02) * 2.5 + vS * 6.2832)), 7.) * (.6 + .4 * fract(vS * 7.3)));
          float sx = abs(u.x), jet = vB * (1. - abs(u.y - .02 - sx * .16 + (n - .5) * .22 * sx) / (.05 + .20 * sx)) * smoothstep(1.55, .35, sx + (n - .5) * .7); // the brake
          float h = max(max(t, ball * 1.1), jet * .95); h = max(h, star * 1.3 * sm); h = h + ((n - .5) * 1.0 * (1. - max(ball, 0.)) + (n2 - .5) * .4) * (1. - .7 * sm) - vT * .55; float a = smoothstep(.04, .34, h); if (a < .01) discard; float c = clamp(h * mix(1.15, 1.22, sm) - vT * .25, 0., 1.);
          vec3 col = mix(vec3(.85, .16, .018), vec3(1., .46, .09), smoothstep(.10, .42, c)); col = mix(col, vec3(1., .84, .52), smoothstep(.42, .92, c)); col *= mix(.7, 3.6, smoothstep(.1, .95, c)) * (1. - vT * .55) * 1.84 / exp_; a *= smoothstep(1., .55, vT); if (uFowOn > .5) a *= smoothstep(.1, .7, texture2D(uFow, mapUv(vW.xz)).r); gl_FragColor = vec4(srgb(grade(col)) * a, a * .9); }` });
    const me = this.me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 12; me.visible = false; over.add(me);
  }
  // p: muzzle, d: direction of the shot, l: length in metres, brake: 0 to 1, wait: seconds until it goes off
  add(p, d, l, brake = 0, life = .085, wait = 0) { const i = this.h * 4, [P, D, S] = this.at.map((a) => a.array), t = G.uTime.value + wait; this.h = (this.h + 1) % NM; P[i] = p.x; P[i + 1] = p.y; P[i + 2] = p.z; P[i + 3] = t; D[i] = d.x; D[i + 1] = d.y; D[i + 2] = d.z; D[i + 3] = l * (.85 + Math.random() * .3); S[i] = Math.random(); S[i + 1] = life; S[i + 2] = brake; this.end = Math.max(this.end, t + life); for (const a of this.at) a.needsUpdate = true; }
  update() { this.me.visible = G.uTime.value <= this.end || (this.first = (this.first || 0) + 1) < 4; }
}
