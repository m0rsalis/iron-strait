// Light made visible by damp air: sun shafts marched through the shadow map just above the ground, and glowing cones
// around every local light. Both have no fine detail, so they go to the half-size picture together with the smoke.
import * as THREE from 'three';
import { G, COMMON, CAM_RIGHT, CAM_UP } from './globals.js';
import { DEPTH } from './fx.js';
const AT = 'uniform sampler2D tDepth; uniform vec2 uRes; uniform mat4 uInv; vec3 at(vec2 u) { vec4 p = uInv * vec4(vec3(u, texture2D(tDepth, u).r) * 2. - 1., 1.); return p.xyz / p.w; } float ign() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); } float seen(vec2 p) { return uFowOn > .5 ? smoothstep(.1, .7, texture2D(uFow, mapUv(p)).r) : 1.; }\n';
const ADD = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }; // see-through amounts add up in the half-size picture
export class Air {
  // shafts, glow: strengths; TOP: height of the damp layer
  constructor(group, lamps, sun, { shafts, glow, full }) {
    this.sun = sun; const TOP = 17;
    if (full && shafts > 0) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      this.U = { ...G, ...DEPTH, uInv: lamps.inv, tSh: { value: null }, uShM: { value: null }, uK: { value: shafts } };
      const m = new THREE.ShaderMaterial({ ...ADD, uniforms: this.U, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: 'precision highp sampler2D;\n' + COMMON + AT + /* glsl */`uniform sampler2D tSh; uniform mat4 uShM; uniform vec3 uSunCol; uniform float uK;
          void main(){ vec3 p = at(gl_FragCoord.xy / uRes); vec3 v = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); float T = clamp((${TOP.toFixed(1)} + max(uFocus.y, 0.) - p.y) / v.y, 0., 34.); if (T < .5) discard; float j = fract(ign() + uTime * 37.17), a = 0.; // a new offset every frame; the resolve pass averages them
            for (int i = 0; i < 5; i++) { vec3 q = p + v * T * (float(i) + j) / 5.; vec4 s = uShM * vec4(q, 1.); float vis = step(s.z / s.w - .0008, texture2D(tSh, s.xy / s.w).r); float h = max(q.y - uFocus.y, 0.) / ${TOP.toFixed(1)}; a += vis * (1. - h) * (.55 + .9 * texture2D(uNoise, q.xz * .017 + q.y * .02 + uWind * uTime * .004).r); }
            a = a / 5. * T / 24. * cloudShadow(p.xz) * seen(p.xz); gl_FragColor = vec4(uSunCol * a * uK, a * uK * .45); }` });
      this.me = new THREE.Mesh(g, m); this.me.frustumCulled = false; this.me.renderOrder = 2; this.me.visible = false; group.add(this.me);
    }
    if (glow > 0) {
      const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { ...G, ...DEPTH, uInv: lamps.inv, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uK: { value: glow } },
        vertexShader: 'attribute vec4 lP, lC, lD; uniform vec3 uCR, uCU; varying vec4 vP, vC, vD; void main(){ vP = lP; vC = lC; vD = lD; gl_Position = projectionMatrix * viewMatrix * vec4(lP.xyz + (uCR * position.x + uCU * position.y) * lP.w * 1.06, 1.); }',
        fragmentShader: COMMON + AT + /* glsl */`uniform float uK; varying vec4 vP, vC, vD;
          void main(){ vec3 p = at(gl_FragCoord.xy / uRes), rd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]), eye = p - rd * 200.; const float S = 200.; vec3 oc = eye - vP.xyz; float R2 = vP.w * vP.w, b = dot(oc, rd), h = b * b - dot(oc, oc) + R2; if (h <= 0.) discard; h = sqrt(h); float t0 = max(-b - h, 0.), t1 = min(-b + h, S); if (t1 <= t0) discard; float ds = (t1 - t0) / 8., j = ign(), a = 0.;
            for (int i = 0; i < 8; i++) { vec3 l = vP.xyz - eye - rd * (t0 + (float(i) + j) * ds); float d2 = dot(l, l), f = 1. - d2 / R2; f = f * f / (1. + d2 * .22); if (vD.w > -.5) { float k = dot(-l, normalize(vD.xyz)) / sqrt(max(d2, 1e-4)); f *= smoothstep(vD.w, 1., k) * 1.6; } a += f; }
            gl_FragColor = vec4(vC.rgb * a * ds * uK * seen(p.xz), 0.); }` });
      this.glow = new THREE.Mesh(lamps.g, m); this.glow.frustumCulled = false; this.glow.renderOrder = 3; group.add(this.glow); this.lamps = lamps;
    }
  }
  update(shadow) { if (this.me) { const t = shadow.map?.depthTexture; this.U.tSh.value = t || null; this.U.uShM.value = shadow.matrix; this.me.visible = !!t; } if (this.glow) this.glow.visible = this.lamps.me.visible; }
}
