// Blood on the ground: what is flung out behind a man when he is hit, the pool that slowly grows under him, and the smear behind one who crawls away.
// A mark is written once, when it happens; how it grows, dries and fades is worked out on the graphics card from its age. It darkens what lies under it
// (the picture is multiplied), so it has the light, the shadow and the night of its ground without asking for them.
import * as THREE from 'three';
import { G, HALF_GLSL } from './globals.js';
export const POOL = 0, SPRAY = 1, SMEAR = 2, MARKS = 240, LIFE = 170; // seconds until a mark has gone
export class Blood {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2, 4, 4); g.setAttribute('position', p.attributes.position); g.setIndex(p.index); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 4), 4); g.setAttribute('aA', this.a); g.setAttribute('aB', this.b); this.g = g; this.n = 0;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: G, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: HALF_GLSL + /* glsl */`attribute vec4 aA, aB; uniform sampler2D uHeight; uniform float uTime; varying vec2 vU, vS; varying vec3 vK;
        void main(){ vec2 q = position.xy * aB.xy; float c = cos(aA.z), s = sin(aA.z), age = uTime - aB.z; vec2 w = aA.xy + vec2(q.x * c + q.y * s, q.y * c - q.x * s); vU = position.xy; vS = aB.xy; vK = vec3(floor(aA.w), fract(aA.w) * 91., age); float h = max(texture2D(uHeight, ((w + uHalf) / (uHalf * 2.) * uHalf + .5) / (uHalf + 1.)).r, .1); gl_Position = age > ${LIFE}. || age < 0. ? vec4(0., 0., 9., 1.) : projectionMatrix * viewMatrix * vec4(w.x, h + .07, w.y, 1.); }`,
      fragmentShader: /* glsl */`varying vec2 vU, vS; varying vec3 vK;
        vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
        float no(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h2(i).x, h2(i + vec2(1., 0.)).x, f.x), mix(h2(i + vec2(0., 1.)).x, h2(i + 1.).x, f.x), f.y); }
        // drops: one in every square of a grid, the smaller the farther it flew
        float drops(vec2 p, float s, float big){ vec2 i = floor(p); float a = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i + vec2(x, y), r = h2(c + s); float R = big * (.16 + .34 * r.x * r.y); a = max(a, smoothstep(R, R * .55, length(c + .25 + .5 * r - p))); } return a; }
        void main(){ vec2 m = vU * vS; float s = vK.y, age = vK.z, a; // m: metres from the middle
          float n = no(m * 2.6 + s) * .65 + no(m * 6.5 - s) * .35;
          if (vK.x < .5) { float g = .16 + .84 * (1. - exp(-age / 7.)), r = length(vU) + (n - .5) * .75; a = smoothstep(g * .86, g * .86 - .10, r) + .5 * smoothstep(g * .98, g * .7, r) ; a *= smoothstep(1., .9, length(vU)); }
          else if (vK.x < 1.5) { float l = vU.y * .5 + .5, w = .22 + .78 * l, e = abs(vU.x) / w; a = drops(m * 3.1, s, (1.25 - .85 * l) * smoothstep(1.05, .35, e)); a = max(a, smoothstep(.34, .10, length(vec2(vU.x * 1.1, (l - .10) * 1.5)) + (n - .5) * .30)); a *= smoothstep(0., .08, l) * smoothstep(1., .9, l); }
          else { float l = vU.y * .5 + .5; a = smoothstep(.85, .35, abs(vU.x + (no(vec2(m.y * 1.4, s)) - .5) * .7) + (n - .5) * .9) * smoothstep(.25, .6, no(vec2(m.x * 7., m.y * 1.1) + s) + .22) * smoothstep(0., .06, l) * smoothstep(1., .92, l) * smoothstep(l * 9. - .3, l * 9. + .3, age); }
          a = min(a, 1.) * smoothstep(${LIFE}., ${LIFE - 45}., age); if (a < .01) discard;
          vec3 c = mix(vec3(.74, .100, .082), vec3(.60, .135, .105), smoothstep(5., 70., age)); // it dries brown. Any darker, and it would be a black hole in dark soil
          gl_FragColor = vec4(mix(vec3(1.), c, a * .93), 1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = .1; scene.add(this.mesh);
  }
  // rot: where it points to (as headings are told), w and l: half its width and length in metres
  add(kind, x, z, rot, w, l, seed = Math.random()) { const i = this.n++ % MARKS; this.a.array.set([x, z, rot, kind + Math.min(.999, seed)], i * 4); this.b.array.set([w, l, G.uTime.value, 0], i * 4); for (const q of [this.a, this.b]) q.needsUpdate = true; this.g.instanceCount = Math.min(MARKS, this.n); }
  clear() { this.n = 0; this.g.instanceCount = 0; }
}
