// Units that stand behind trees or houses. The rules let you see them, so the picture has to show them: its own shape in the shade, with a rim in the
// colour of the owner, only on those pixels where the kept landscape (plate.js) lies in front. A tank behind another tank is not marked.
import * as THREE from 'three';
import { COMMON, CAM_DIR, CAM_RIGHT } from './globals.js';
import { INF_PARS, INF_VERT, SWAY_PARS } from './kit.js'; import { G as SHARED } from './globals.js';
import { TILE, NEAR, FAR } from './plate.js';
import { UNITS } from '../sim/data.js'; import { HALF, HN } from '../sim/map.js';

export const CLEAR = 2.2; // metres that must lie between a unit and what covers it, or every bump and the wall of a man's own trench would count
// batches are named after the type, the army and the part, see batch() in entities.js
const kind = (key) => { const q = /^([a-z]+\d*)_/.exec(key)?.[1]; return q && [1, 2].map((n) => /^\d+$/.test(q.slice(-n)) && q.slice(0, -n)).find((t) => UNITS[t]); }; // the army has one or two digits, and a type may end in digits of its own
export const isUnit = (key) => !!UNITS[kind(key)] && !/[s#]$/.test(key);
const FLAT = Math.hypot(CAM_DIR.x, CAM_DIR.z), AX = CAM_DIR.x / FLAT, AZ = CAM_DIR.z / FLAT, UP = CAM_DIR.y / FLAT; // towards the eye, for every metre over the ground
const MAP = 32, K = { value: .32 };
export class Through {
  constructor(plate, scene, terrain) { this.terrain = terrain;
    this.root = new THREE.Object3D(); this.root.visible = false; scene.add(this.root); this.on = new Map(); this.home = []; this.mats = new Map(); const u = plate.U;
    // Drawn straight after the landscape and before everything else, so whatever stands in front covers it as usual. Three times: first only how far away each spot is, so that of all the faces of a tank
    // that lie over a pixel the nearest one remains; then the light on that one; last the same shape a little thicker, of which only a line around it is left over, and that once more, wider and fainter: these pixels count as landscape, nobody smooths their steps later. The mark of the landscape in alpha stays.
    this.make = (inf, tone, step) => new THREE.ShaderMaterial({
      uniforms: { tMen: SHARED.tMen, uSunDir: SHARED.uSunDir, tC: u.tC, tZ: u.tZ, tI: u.tI, uO: u.uO, uTime: u.uTime, uK2: K, uTone: { value: tone }, uRing: { value: step === 2 ? new THREE.Vector3(inf ? .05 : .12, 1.15, inf ? .55 : .72) : new THREE.Vector3(inf ? .09 : .20, 1., inf ? .22 : .32) } /* how wide in metres, how far behind the leaves, how dense */ },
      depthTest: true, depthFunc: step === 1 ? THREE.EqualDepth : THREE.GreaterDepth, depthWrite: step !== 1, colorWrite: step > 0, defines: step > 1 ? { RING: 1 } : {}, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `${inf ? INF_PARS : SWAY_PARS} attribute vec4 aData, aMat; attribute vec3 aTeam; uniform vec3 uRing; varying vec3 vT, vW; varying float vF, vOwn, vUp;
        void main(){ vec3 transformed = position, vNf = normal; ${inf ? INF_VERT : 'transformed = swP(transformed); vNf = swN(vNf, position);'} vW = normalize(mat3(instanceMatrix) * vNf); vF = 1. - abs(normalize(mat3(viewMatrix) * vW).z); vT = aTeam; vOwn = abs(aMat.w - 2.) < .5 ? 1. : 0.;
          vec4 at = instanceMatrix * vec4(transformed, 1.); vUp = ${inf ? 'at.y - aData.y' : '1.'}; at = viewMatrix * at;
          #ifdef RING
          vec2 o = mat3(viewMatrix)[0].xy * vW.x + mat3(viewMatrix)[1].xy * vW.y + mat3(viewMatrix)[2].xy * vW.z; at.xy += o / max(length(o), .15) * uRing.x; // sideways on the screen, or the line gets thin where a plate leans
          #endif
          gl_Position = projectionMatrix * at; if (${inf ? 'aAnim.w > .01' : 'aData.x > .72'}) gl_Position = vec4(2., 2., 2., 1.); /* the dead and the burnt out are nobody's any more */ }`,
      fragmentShader: `precision highp float; precision highp int; ${COMMON} uniform highp sampler2D tZ, tC; uniform sampler2D tI; uniform vec2 uO; uniform float uK2; uniform vec3 uTone, uSunDir, uRing; varying vec3 vT, vW; varying float vF, vOwn, vUp;
        void main(){ if (vUp < 0.) discard; /* the legs of a man in a foxhole are under the ground, not behind something: they shone through the grass in front of him as coloured scraps */ ivec2 p = ivec2(floor(gl_FragCoord.xy) + uO), t = ivec2(floor(vec2(p) / ${TILE.toFixed(1)})); vec4 s = texelFetch(tI, t & ${MAP - 1}, 0); if (s.a < .5) discard; ivec2 q = ivec2(s.rg * 255. + .5) * ${TILE} + (p - t * ${TILE});
          float z = texelFetch(tZ, q, 0).r, d = (gl_FragCoord.z - z) * ${(FAR - NEAR).toFixed(1)} - ${CLEAR.toFixed(2)}; if (d < 0.) discard;
          gl_FragDepth = z + (${(CLEAR - .3).toFixed(2)} - .6 * min(d / 60., 1.)) / ${(FAR - NEAR).toFixed(1)}; /* the nearer the larger, and always between the leaves and the unit: more than a metre behind the leaves, because the wind moves them (plate.js) and what is kept here does not */
          #ifdef RING
          gl_FragDepth = z + uRing.y / ${(FAR - NEAR).toFixed(1)}; // behind all that has been measured
          #endif
          float e = smoothstep(.45, .95, vF), l = dot(vT, vec3(.21, .72, .07)); vec3 own = (vT + .02) * min(1., pow(.36 / max(l, .01), .6)); /* no colour much louder than another */
          // its own paint in the shade of the trees, lit from above so that hull, turret and barrel can be told apart, with the pieces in the colour of its owner and a rim of it
          vec3 n = normalize(vW), c = mix(mix(uTone, own, ${inf ? '.40' : '.05'}), own, max(vOwn, ${inf ? '.0' : '.15'} * e)) * (.22 + .62 * max(dot(n, uSunDir), 0.) + .36 * max(n.y, 0.));
          float leaf = smoothstep(.14, .50, dot(texelFetch(tC, q, 0).rgb, vec3(.3, .6, .1))); // bright leaves stay before it, through the gaps it is seen best
          gl_FragColor = vec4(enc(c * uK2 * ${inf ? '1.3' : '1.6'}), mix(.90, ${inf ? '.50' : '.40'}, leaf));
          #ifdef RING
          gl_FragColor = vec4(enc(own * uK2 * 1.3), uRing.z);
          #endif
        }` });
  }
  // one set for every tone of paint, for men and for vehicles
  set(b) { const q = b.mesh.material.userData.tone || [.2, .19, .14], k = (b.inf ? 'i' : '') + q; if (!this.mats.has(k)) { const t = new THREE.Vector3(...q); this.mats.set(k, [0, 1, 2, 3].map((i) => this.make(b.inf, t, i))); } return this.mats.get(k); }
  // How high everything reaches that could hide a unit, every two metres: once for the trees, while houses and hills are looked up where they are kept (terrain.js).
  // A felled tree stays in it, which costs a little time and shows nothing wrong: the depth of the landscape decides for every pixel.
  roof() {
    const R = this.top = new Float32Array(HN * HN), g = this.terrain.trees?.geometry.attributes; if (!g) return R; const T = g.aT.array ?? g.aT.data.array, E = g.aE.array ?? g.aE.data.array;
    for (let i = 0; i < T.length; i += 4) { const s = T[i + 3], y = T[i + 1] + E[i + 1] * s, r = E[i] * s * .5 / 2 + 1, x = (T[i] + HALF) / 2, z = (T[i + 2] + HALF) / 2; if (T[i + 1] < -500 || E[i + 1] * s < .8) continue; for (let v = Math.max(0, Math.ceil(z - r)); v <= Math.min(HN - 1, z + r); v++) for (let u = Math.max(0, Math.ceil(x - r)); u <= Math.min(HN - 1, x + r); u++) if (y > R[v * HN + u]) R[v * HN + u] = y; } return R;
  }
  // does anything stand between this spot and the eye? w: half the width of what stands there
  covered(x, y, z, w) {
    const R = this.top || this.roof(), H = this.terrain.m.H, O = this.terrain.occ, n = this.terrain.m.city ? 28 : 15;
    for (let k = 0; k < n; k++) for (let j = -1; j < 2; j++) { const u = Math.round((x + AX * k * 2 + CAM_RIGHT.x * j * w + HALF) / 2), v = Math.round((z + AZ * k * 2 + CAM_RIGHT.z * j * w + HALF) / 2); if (u < 0 || v < 0 || u >= HN || v >= HN) continue; const i = v * HN + u; if (Math.max(R[i], H[i] + O[i]) > y + .4 + k * 2 * UP) return true; }
    return false;
  }
  // Takes over from the live picture whatever is covered at the moment: usually few, and the graphics chip never hears of the others
  sync(batches) {
    this.n = 0; for (const [k, b] of batches) {
      let g = this.on.get(b); if (g === undefined) this.on.set(b, g = isUnit(k) ? { cap: 0, w: b.inf ? .9 : 3.2, sea: UNITS[kind(k)].cls === 'ship', air: !!UNITS[kind(k)].role } : null); if (!g) continue; const n = b.mesh.visible ? b.mesh.count : 0, M = b.D, S = b.S; let c = 0;
      for (let i = 0; i < n; i++) { const o = i * S; if (g.air && this.home.some((u) => Math.abs(u.x - M[o + 12]) + Math.abs(u.z - M[o + 14]) < 3)) continue; if (!g.sea && !this.covered(M[o + 12], M[o + 13], M[o + 14], g.w)) continue; if (c >= g.cap) this.grow(g, b); for (const [q, a, d] of g.of) for (let j = 0; j < d; j++) a.array[c * d + j] = M[o + q + j]; if (b.inf) g.of[1][1].array[c * 4 + 1] = this.level(M[o + 12], M[o + 14]); c++; }
      if (g.all) { for (const m of g.all) { m.count = c; m.visible = c > 0; } if (c) for (const [, a] of g.of) a.needsUpdate = true; } this.n += c;
    }
  }
  // how high the ground lies there, before anybody dug in it
  level(x, z) { const a = Math.round((x + HALF) / 2), b = Math.round((z + HALF) / 2); return a >= 0 && b >= 0 && a < HN && b < HN ? this.terrain.m.H[b * HN + a] - .3 : -99; }
  grow(g, b) {
    const old = g.of, all0 = g.all, cap = g.cap = g.cap * 2 || 16, G = new THREE.BufferGeometry(), src = b.mesh.geometry, L = b.geo.userData.draw; for (const k of ['position', 'normal', 'aBone', 'aMat']) if (src.attributes[k]) G.setAttribute(k, src.attributes[k]); if (src.index) G.setIndex(src.index); if (L) G.setDrawRange(...L[1]);
    const M = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16); g.all = this.set(b).map((m, i) => { const me = new THREE.InstancedMesh(G, m, 0); me.instanceMatrix = M; me.frustumCulled = false; me.renderOrder = -999 + i * .1; return me; });
    g.of = [[0, M, 16]] /* where it lies in the batch, see alloc() in entities.js */; for (const [k, name, d] of [[16, 'aData', 4], [20, 'aTeam', 3], ...b.inf ? [[28, 'aAnim', 4]] : [[24, 'aSw', 4]]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * d), d); G.setAttribute(name, a); g.of.push([k, a, d]); }
    if (old) old.forEach(([, a], i) => g.of[i][1].array.set(a.array)); if (all0) { this.root.remove(...all0); for (const m of all0) m.dispose(); } this.root.add(...g.all);
  }
  // units: a plane parked in its hangar is not marked, everybody knows that it is there
  begin(batches, night, units = []) { this.home = units.filter((u) => u.d.role && u.ph === 'dock'); this.sync(batches); K.value = .50 - .18 * Math.min(1, night); this.root.visible = this.n > 0 && !this.off; }
  end() { this.root.visible = false; } // neither shadows nor mirrors nor the landscape itself know about these shapes
  dispose() { for (const l of this.mats.values()) for (const m of l) m.dispose(); this.on.clear(); }
}
