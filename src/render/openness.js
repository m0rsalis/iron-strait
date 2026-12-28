// How much of the sky every spot of the ground sees: looking in twelve directions, how high does the land, a wood or a house stand there?
// Worked out for the whole map while loading. Later, when trees fall or houses rise and go, only the spots around them, a portion per frame:
// a salvo that fells ten trees asks for the same ground ten times over, and all at once that was a stumble of 10 to 15 ms.
import { HN } from '../sim/map.js';
const RAYS = 12, FAR = [1, 2, 3.5, 5.5, 8.5, 13, 20], M = FAR.length; let L = HN - 1; export const REACH = 20;
const DX = new Int32Array(RAYS * M), DZ = new Int32Array(RAYS * M), AT = new Int32Array(RAYS * M), INV = new Float64Array(RAYS * M);
for (let k = 0; k < RAYS; k++) FAR.forEach((r, i) => { const a = k / RAYS * Math.PI * 2 + .2, x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r), q = k * M + i; DX[q] = x; DZ[q] = z; AT[q] = z * HN + x; INV[q] = 1 / (Math.hypot(x, z) * 2); });
export class Openness {
  // H: heights; D: picture with four bytes a spot, open sky in the first, height in the second; city: walls hand light on
  constructor(H, city) { L = HN - 1; this.H = H; this.city = city; this.O = new Float32Array(HN * HN); /* how high something stands on the ground */ this.D = new Uint8Array(HN * HN * 4); this.list = []; this.asked = new Uint8Array(HN * HN); }
  one(i, j) {
    const H = this.H, O = this.O, k = j * HN + i, h = H[k], inner = i >= REACH && j >= REACH && i <= L - REACH && j <= L - REACH; let v = 0;
    for (let r = 0; r < RAYS * M; r += M) { let t = 0; for (let q = r; q < r + M; q++) { if (!inner) { const X = i + DX[q], Z = j + DZ[q]; if (X < 0 || Z < 0 || X > L || Z > L) break; } const c = k + AT[q], s = (H[c] + O[c] - h) * INV[q]; if (s > t) t = s; } v += 1 / (1 + t * t); }
    v /= RAYS; if (this.city) v = .34 + .66 * v; if (O[k] === 9) v = .30 + v * .15; /* under the branches */ this.D[k * 4] = Math.round(Math.min(1, v * 1.04) * 255); this.D[k * 4 + 1] = Math.max(0, Math.min(255, (h + 10) / 48 * 255));
  }
  all() { for (let j = 0; j <= L; j++) for (let i = 0; i <= L; i++) this.one(i, j); }
  ask(x0, z0, x1, z1) { for (let j = Math.max(0, z0); j <= Math.min(L, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(L, x1); i++) { const k = j * HN + i; if (!this.asked[k]) { this.asked[k] = 1; this.list.push(k); } } }
  // works off so many spots; true when that finished the list and the picture is worth showing
  work(most = Infinity) { const l = this.list; if (!l.length) return false; for (let n = Math.min(most, l.length); n > 0; n--) { const k = l.pop(); this.asked[k] = 0; this.one(k % HN, k / HN | 0); } return !l.length; }
}
