// Light made visible by damp air: sun shafts marched through the shadow map just above the ground, and glowing cones
// around every local light. Both have no fine detail, so they go to the half-size picture together with the smoke.
import * as THREE from 'three';
import { G, COMMON, CAM_RIGHT, CAM_UP } from './globals.js';
import { DEPTH } from './fx.js'; import { NEAR, FAR } from './plate.js';
import { QUAD } from './lights.js';
const AT = 'uniform highp sampler2D tDepth; uniform vec2 uRes; uniform mat4 uInv; /* see lights.js */ vec3 at(ivec2 q) { ivec2 s = textureSize(tDepth, 0); q = clamp(q * 2, ivec2(0), s - 1); vec3 p = vec3((vec2(q) + .5) / vec2(s), texelFetch(tDepth, q, 0).r) * 2. - 1.; return uInv[0].xyz * p.x + uInv[1].xyz * p.y + uInv[2].xyz * p.z + uInv[3].xyz; } /* four neighbours take four different samples, and the full-size picture blends those four. Not in equal shares, so a little of the pattern stays: good enough for faint shafts, not for the glow of a lamp */ float ign() { ivec2 b = ivec2(gl_FragCoord.xy) & 1; return (float((b.x ^ b.y) * 2 + b.y) + .5) * .25; } float seen(vec2 p) { return uFowOn > .5 ? smoothstep(.1, .7, texture2D(uFow, mapUv(p)).r) : 1.; }\n';
const ADD = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }; // see-through amounts add up in the half-size picture
export class Air {
  // shafts, glow: strengths; TOP: height of the damp layer
  constructor(group, lamps, sun, { shafts, glow, full, night }) {
    this.night = night; // how dark it is: from dusk on the glow of a lamp is bright enough to show where it ends
    this.sun = sun; const TOP = 17, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    if (full && shafts > 0) {
      this.U = { ...G, ...DEPTH, uInv: lamps.inv, tSh: { value: null }, uShM: { value: null }, uK: { value: shafts } };
      const m = new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: this.U, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: 'precision highp sampler2D;\n' + COMMON + AT + /* glsl */`uniform sampler2D tSh; uniform mat4 uShM; uniform vec3 uSunCol; uniform float uK;
          void main(){ vec3 p = at(ivec2(gl_FragCoord.xy) * 2 + 1); vec3 v = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); float T = clamp((${TOP.toFixed(1)} + max(uFocus.y, 0.) - p.y) / v.y, 0., 34.); if (T < .5) { gl_FragColor = vec4(0.); return; } float j = ign(), a = 0.;
            for (int i = 0; i < 8; i++) { vec3 q = p + v * T * (float(i) + j) / 8.; vec4 s = uShM * vec4(q, 1.); float vis = step(s.z / s.w - .0008, texture2D(tSh, s.xy / s.w).r); float h = max(q.y - uFocus.y, 0.) / ${TOP.toFixed(1)}; a += vis * (1. - h) * (.55 + .9 * texture2D(uNoise, q.xz * .017 + q.y * .02 + uWind * uTime * .004).r); }
            a = a / 8. * T / 24. * cloudShadow(p.xz) * seen(p.xz); gl_FragColor = vec4(uSunCol * a * uK, a * uK * .45); }` });
      const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.visible = false; this.shaft = me;
    }
    if (glow > 0) {
      const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { ...G, ...DEPTH, uInv: lamps.inv, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uK: { value: glow } },
        vertexShader: QUAD + 'uniform float uK; void main(){ vP = lP; /* By day the far end of a headlight beam is fainter than one step of brightness, and a column of vehicles lays a hundred of them over each other: it ends where it can no longer be seen. By night it has its full length */ if (lD.w > .85) vP.w *= clamp(sqrt(max(lC.r, max(lC.g, lC.b)) * length(lD.xyz) * uK * 180.), .5, 1.); vC = lC; vD = lD; /* a headlight in broad daylight: nobody can see its beam in the air */ if (max(lC.r, max(lC.g, lC.b)) * uK < .0006) { gl_Position = vec4(2., 2., 2., 1.); return; } gl_Position = projectionMatrix * viewMatrix * vec4(corner(vP.w), 1.); }',
        fragmentShader: COMMON + AT + /* glsl */`uniform sampler2D uHeight; uniform float uK; varying vec4 vP, vC, vD;
          void main(){ vec3 p = at(ivec2(gl_FragCoord.xy) * 2 + 1), rd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]), eye = p - rd * 200.; const float S = 200.; vec3 oc = eye - vP.xyz; float R2 = vP.w * vP.w, b = dot(oc, rd), h = b * b - dot(oc, oc) + R2; if (h <= 0.) discard; h = sqrt(h); float t0 = max(-b - h, 0.), t1 = min(-b + h, S); if (vD.w > .3) { /* only the piece of the line of sight that lies inside the beam */ vec3 d = normalize(vD.xyz); float c2 = vD.w * vD.w, m = dot(rd, d), n = dot(oc, d), A = m * m - c2, B = n * m - c2 * b, C = n * n - c2 * dot(oc, oc); if (A < -1e-3) { float q = B * B - A * C; if (q <= 0.) discard; q = sqrt(q); float u0 = (-B + q) / A, u1 = (-B - q) / A; if (n + m * (u0 + u1) * .5 <= 0.) discard; /* the other half of the double cone, behind the lamp */ t0 = max(t0, u0); t1 = min(t1, u1); } }
            if (t1 <= t0) discard; float j = .5 /* the same for every spot: moved about from one to the next, they left a grid of dots four pixels wide around every lamp */, a = 0.; /* the samples stand at equal angles seen from the lamp: close together where it is bright, or a long beam shows a grid of dots beside its lamp */ float D = sqrt(max(dot(oc, oc) - b * b, .12)), A = atan(t0 + b, D), dA = (atan(t1 + b, D) - A) / 5.;
            for (int i = 0; i < 5; i++) { float s = D * tan(A + (float(i) + j) * dA); vec3 l = vP.xyz - eye - rd * (s - b); float d2 = dot(l, l), f = 1. - d2 / R2; f = f * f / (1. + d2 * .22); if (vD.w > -.5) { float k = dot(-l, normalize(vD.xyz)) / sqrt(max(d2, 1e-4)); f *= smoothstep(vD.w, 1., k) * 1.6; } a += f * (D * D + s * s) / D; }
            /* before black water even a faint glow looks like a cloud of dust: there the light is seen in its reflection (glints.js) */ gl_FragColor = vec4(vC.rgb * length(vD.xyz) /* a lamp close to a wall must not put a veil before it: its direction is shorter than one */ * a * dA * uK * seen(p.xz) * mix(.22, 1., smoothstep(-.4, .3, texture2D(uHeight, mapUv(p.xz)).r)), 0.); }` });
      this.glow = new THREE.Mesh(lamps.g, m); this.glow.frustumCulled = false; this.glow.renderOrder = 1; this.lamps = lamps;
    }
    // Light in the air is soft and costs a walk along every line of sight. So all of it is drawn at a quarter of the width and height and laid under the smoke from there. Shafts by day are too faint
    // to show an edge. The glow of lamps at night does end at a roof or a hull, so there the four spots around count by how close their depth is, as in the final mix
    this.small = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.far = new THREE.Scene(); for (const o of [this.shaft, this.glow]) if (o) this.far.add(o);
    this.V = { tDepth: DEPTH.tDepth, tB: { value: this.small.texture }, uB: { value: new THREE.Vector2(1, 1) }, uDeep: { value: 0 } };
    this.me = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, uniforms: this.V, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: /* glsl */`uniform sampler2D tB; uniform highp sampler2D tDepth; uniform vec2 uB; uniform float uDeep;
      float D(ivec2 q) { return texelFetch(tDepth, clamp(q, ivec2(0), textureSize(tDepth, 0) - 1), 0).r; }
      void main(){ vec4 c = texture2D(tB, gl_FragCoord.xy / uB); if (uDeep > .5) { if (c.r + c.g + c.b < .0004) discard; ivec2 h = ivec2(gl_FragCoord.xy), a = (h - 1) >> 1, m = textureSize(tB, 0) - 1; vec2 f = vec2(h - 1 - a * 2) * .5; float z = D(h * 2);
          vec4 w = vec4((1. - f.x) * (1. - f.y), f.x * (1. - f.y), (1. - f.x) * f.y, f.x * f.y) / (.3 + abs(vec4(D(a * 4 + 2), D(a * 4 + ivec2(6, 2)), D(a * 4 + ivec2(2, 6)), D(a * 4 + 6)) - z) * ${(FAR - NEAR).toFixed(1)}) + 1e-4;
          c = (texelFetch(tB, clamp(a, ivec2(0), m), 0) * w.x + texelFetch(tB, clamp(a + ivec2(1, 0), ivec2(0), m), 0) * w.y + texelFetch(tB, clamp(a + ivec2(0, 1), ivec2(0), m), 0) * w.z + texelFetch(tB, clamp(a + 1, ivec2(0), m), 0) * w.w) / dot(w, vec4(1.)); }
        gl_FragColor = c; }` })); this.me.frustumCulled = false; this.me.renderOrder = 2; this.me.visible = false; group.add(this.me);
  }
  // before the smoke; b: the picture it goes into, half as wide and high as the screen's
  draw(r, b, cam) { if (!this.me.visible) return; const w = Math.max(2, b.width >> 1), h = Math.max(2, b.height >> 1); if (this.small.width !== w || this.small.height !== h) this.small.setSize(w, h); this.V.uB.value.set(b.width, b.height); r.setRenderTarget(this.small); r.clear(); r.render(this.far, cam); }
  dispose() { this.small.dispose(); for (const o of this.far.children) o.material.dispose(); }
  update(shadow) { const s = this.shaft, l = this.glow; if (s) { const t = shadow.map?.depthTexture; this.U.tSh.value = t || null; this.U.uShM.value = shadow.matrix; s.visible = !!t; } if (l) l.visible = this.lamps.me.visible; this.me.visible = !!(s?.visible || l?.visible); this.V.uDeep.value = +(!!l?.visible && this.night > .55); }
}
