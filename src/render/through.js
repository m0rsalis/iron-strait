// Units that stand behind trees or houses. The rules let you see them, so the picture has to show them: a soft shape in the colour of the
// owner, only on those pixels where the kept landscape (plate.js) lies in front. A tank behind another tank is not marked.
import * as THREE from 'three';
import { COMMON, CAM_DIR, CAM_RIGHT } from './globals.js';
import { INF_PARS, INF_VERT, SWAY_PARS } from './kit.js'; import { G as SHARED } from './globals.js';
import { TILE, NEAR, FAR } from './plate.js';
import { UNITS } from '../sim/data.js'; import { HALF, HN } from '../sim/map.js';

export const CLEAR = 2.2; // metres that must lie between a unit and what covers it, or every bump and the wall of a man's own trench would count
// batches are named after the type, the army and the part, see batch() in entities.js
const kind = (key) => /^([a-z]+?\d?)\d_/.exec(key)?.[1];
export const isUnit = (key) => !!UNITS[kind(key)] && !/[s#]$/.test(key);
const FLAT = Math.hypot(CAM_DIR.x, CAM_DIR.z), AX = CAM_DIR.x / FLAT, AZ = CAM_DIR.z / FLAT, UP = CAM_DIR.y / FLAT; // towards the eye, for every metre over the ground
const MAP = 32, K = { value: .32 };
export class Through {
  constructor(plate, scene, terrain) { this.terrain = terrain;
    this.root = new THREE.Object3D(); this.root.visible = false; scene.add(this.root); this.on = new Map(); this.home = []; const u = plate.U, make = (inf) => new THREE.ShaderMaterial({
      uniforms: { tMen: SHARED.tMen, tC: u.tC, tZ: u.tZ, tI: u.tI, uO: u.uO, uTime: u.uTime, uK2: K }, // Drawn straight after the landscape and before everything else, so whatever stands in front covers it as usual. Each pixel is painted once, however many
      // faces of a tank lie over it: the first one moves the depth of the landscape back a little, and the next is no longer behind that. The mark of the landscape in alpha stays
      depthTest: true, depthFunc: THREE.GreaterDepth, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `${inf ? INF_PARS : SWAY_PARS} attribute vec4 aData; attribute vec3 aTeam; varying vec3 vT; varying float vF;
        void main(){ vec3 transformed = position, vNf = normal; ${inf ? INF_VERT : 'transformed = swP(transformed); vNf = swN(vNf, position.y);'} vec3 n = normalize(mat3(viewMatrix) * mat3(instanceMatrix) * vNf); vF = 1. - abs(n.z); vT = aTeam;
          gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(transformed, 1.); if (${inf ? 'aAnim.w > .01' : 'aData.x > .72'}) gl_Position = vec4(2., 2., 2., 1.); /* the dead and the burnt out are nobody's any more */ }`,
      fragmentShader: `precision highp float; precision highp int; ${COMMON} uniform highp sampler2D tZ; uniform sampler2D tI; uniform vec2 uO; uniform float uK2; varying vec3 vT; varying float vF;
        void main(){ ivec2 p = ivec2(floor(gl_FragCoord.xy) + uO), t = ivec2(floor(vec2(p) / ${TILE.toFixed(1)})); vec4 s = texelFetch(tI, t & ${MAP - 1}, 0); if (s.a < .5) discard;
          float z = texelFetch(tZ, ivec2(s.rg * 255. + .5) * ${TILE} + (p - t * ${TILE}), 0).r; if ((gl_FragCoord.z - z) * ${(FAR - NEAR).toFixed(1)} < ${CLEAR.toFixed(2)}) discard;
          gl_FragDepth = z + ${((CLEAR - .3) / (FAR - NEAR)).toFixed(6)}; float e = smoothstep(.30, .95, vF), l = dot(vT, vec3(.21, .72, .07));
          gl_FragColor = vec4(enc((vT + .02) * min(1., pow(.36 / max(l, .01), .6)) * uK2 * (.75 + .6 * e)), ${inf ? '.56 + .28 * e' : '.25 + .36 * e'}); /* no colour much louder than another; faint, with a rim: a tank is large enough for that, a man is not */ }` });
    this.mats = [make(0), make(1)];
  }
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
      let g = this.on.get(b); if (g === undefined) this.on.set(b, g = isUnit(k) ? { cap: 0, w: b.inf ? .9 : 3.2, sea: UNITS[kind(k)].cls === 'ship', air: !!UNITS[kind(k)].role } : null); if (!g) continue; const n = b.mesh.visible ? b.mesh.count : 0, M = b.mesh.instanceMatrix.array; let c = 0;
      for (let i = 0; i < n; i++) { const o = i * 16; if (g.air && this.home.some((u) => Math.abs(u.x - M[o + 12]) + Math.abs(u.z - M[o + 14]) < 3)) continue; if (!g.sea && !this.covered(M[o + 12], M[o + 13], M[o + 14], g.w)) continue; if (c >= g.cap) this.grow(g, b); for (const [q, a, d] of g.of) { const A = q(b); for (let j = 0; j < d; j++) a.array[c * d + j] = A[i * d + j]; } c++; }
      if (g.me) { g.me.count = c; g.me.visible = c > 0; if (c) for (const [, a] of g.of) a.needsUpdate = true; } this.n += c;
    }
  }
  grow(g, b) {
    const old = g.of, me0 = g.me, cap = g.cap = g.cap * 2 || 16, G = new THREE.BufferGeometry(), src = b.mesh.geometry, L = b.geo.userData.draw; for (const k of ['position', 'normal', 'aBone']) if (src.attributes[k]) G.setAttribute(k, src.attributes[k]); if (src.index) G.setIndex(src.index); if (L) G.setDrawRange(...L[1]);
    const me = g.me = new THREE.InstancedMesh(G, this.mats[b.inf ? 1 : 0], cap); g.of = [[(b) => b.mesh.instanceMatrix.array, me.instanceMatrix, 16]]; for (const [k, name, d] of [['aD', 'aData', 4], ['aT', 'aTeam', 3], ...b.inf ? [['aA', 'aAnim', 4]] : [['aW', 'aSw', 4]]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * d), d); G.setAttribute(name, a); g.of.push([(b) => b[k].array, a, d]); }
    if (old) old.forEach(([, a], i) => g.of[i][1].array.set(a.array)); if (me0) { this.root.remove(me0); me0.dispose(); } me.frustumCulled = false; me.renderOrder = -999; this.root.add(me);
  }
  // units: a plane parked in its hangar is not marked, everybody knows that it is there
  begin(batches, night, units = []) { this.home = units.filter((u) => u.d.role && u.ph === 'dock'); this.sync(batches); K.value = .50 - .18 * Math.min(1, night); this.root.visible = this.n > 0 && !this.off; }
  end() { this.root.visible = false; } // neither shadows nor mirrors nor the landscape itself know about these shapes
  dispose() { for (const m of this.mats) m.dispose(); this.on.clear(); }
}
