// A block of noise that repeats without a seam. r: round billows, g: soft clouds
import * as THREE from 'three';
const S = 64; let block;
export function noise3() {
  if (block) return block; let sd = 12345; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, D = new Uint8Array(S * S * S * 2), A = new Float32Array(S * S * S), B = new Float32Array(S * S * S);
  for (const [n, w] of [[4, .56], [8, .29], [16, .15]]) { // distance to the nearest of n^3 scattered points, turned over: bumps with sharp valleys
    const P = Float32Array.from({ length: n * n * n * 3 }, rnd), c = S / n; for (let z = 0, i = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const X = x / c, Y = y / c, Z = z / c, a = X | 0, b = Y | 0, d = Z | 0; let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let h = -1; h < 2; h++) { const q = (((d + k + n) % n) * n + (b + j + n) % n) * n + (a + h + n) % n, u = a + h + P[q * 3] - X, v = b + j + P[q * 3 + 1] - Y, t = d + k + P[q * 3 + 2] - Z, l = u * u + v * v + t * t; if (l < m) m = l; } A[i] += w * Math.max(0, 1 - Math.sqrt(m) * .92); }
  }
  for (const [n, w] of [[4, .5], [8, .3], [16, .2]]) { const P = Float32Array.from({ length: n * n * n }, rnd), c = S / n, f = (t) => t * t * (3 - 2 * t), at = (x, y, z) => P[((z % n) * n + y % n) * n + x % n]; for (let z = 0, i = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const X = x / c, Y = y / c, Z = z / c, a = X | 0, b = Y | 0, d = Z | 0, u = f(X - a), v = f(Y - b), t = f(Z - d), l = (p, q, k) => p + (q - p) * k; B[i] += w * l(l(l(at(a, b, d), at(a + 1, b, d), u), l(at(a, b + 1, d), at(a + 1, b + 1, d), u), v), l(l(at(a, b, d + 1), at(a + 1, b, d + 1), u), l(at(a, b + 1, d + 1), at(a + 1, b + 1, d + 1), u), v), t); } }
  const even = (Q, o) => { let a = 9, b = -9; for (const v of Q) { if (v < a) a = v; if (v > b) b = v; } for (let i = 0; i < Q.length; i++) D[i * 2 + o] = (Q[i] - a) / (b - a) * 255; }; even(A, 0); even(B, 1);
  const t = block = new THREE.Data3DTexture(D, S, S, S); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
