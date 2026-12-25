// The camera stays at one distance, so everything has one version, made for it. Props are thinned out while the game loads: the same
// corners, joined by fewer triangles. (Small loose parts may go, but the error is capped: without a cap the whole crate goes.)
import * as THREE from 'three'; import { MeshoptSimplifier as MS } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
export const ready = MS.ready;
export function thin(geo, keep) {
  const g = geo.index ? geo : geo.clone().setIndex([...Array(geo.attributes.position.count).keys()]), src = new Uint32Array(g.index.array), P = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, pos = new Float32Array(P.count * 3), A = new Float32Array(P.count * 5); for (let i = 0; i < P.count; i++) pos.set([P.getX(i), P.getY(i), P.getZ(i)], i * 3); for (let i = 0; i < P.count; i++) A.set([n.getX(i), n.getY(i), n.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0], i * 5);
  const [a] = MS.simplifyWithAttributes(src, pos, 3, A, 5, [.1, .1, .1, .2, .2], null, Math.floor(src.length * keep / 3) * 3, .1, ['Prune']), [at, m] = MS.compactMesh(a);
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const f = g.attributes[k], s = f.itemSize, d = new Float32Array(m * s); for (let v = 0; v < at.length; v++) if (at[v] !== 0xffffffff) for (let c = 0; c < s; c++) d[at[v] * s + c] = f.getComponent(v, c); o.setAttribute(k, new THREE.BufferAttribute(d, s)); } o.setIndex([...a]); return o;
}
