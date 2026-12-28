// The body of a soldier: fourteen bones, solved afresh for every man on the screen in every frame. Plain arithmetic without three.js, so that tools and tests can use it without a browser.
//
// A posture is a list of numbers (see the names in KEYS): where the hips are, how the back bends, where each foot stands, where the weapon points and what the hands do. Hands and
// feet are goals; elbows and knees follow from them. Postures can be mixed number by number, and the hands stay on the weapon and the feet on the ground whatever comes out.
// A man looks along +z, his left is +x, everything is in metres. The rest shape, to which the bones apply, stands upright with hanging arms (JOINTS).
export const BONES = { hips: 0, chest: 1, head: 2, armR: 3, handR: 4, armL: 5, handL: 6, thighR: 7, shinR: 8, footR: 9, thighL: 10, shinL: 11, footL: 12, gun: 13, spade: 14, bag: 15 }, NB = 16;
export const JOINTS = { hip: [.10, .94], knee: .51, ankle: .10, waist: 1.10, neck: 1.57, shoulder: [.205, 1.475], elbow: 1.20, wrist: .945 };
const J = JOINTS, THIGH = J.hip[1] - J.knee, SHIN = J.knee - J.ankle, UPPER = J.shoulder[1] - J.elbow, FORE = J.elbow - J.wrist;
// numbers of a posture. f: foot, g: weapon, r and l: right and left hand when they do not hold it
export const KEYS = ['hx', 'hy', 'hz', 'hp', 'hw', 'hr', 'bp', 'bw', 'br', 'np', 'nw', 'nr', 'frx', 'fry', 'frz', 'frp', 'frw', 'flx', 'fly', 'flz', 'flp', 'flw', 'gx', 'gy', 'gz', 'gp', 'gw', 'gr', 'on', 'rx', 'ry', 'rz', 'off', 'lx', 'ly', 'lz', 'er', 'el', 'kr', 'kl', 'aim', 'dig', 'hid'];
export const K = Object.fromEntries(KEYS.map((k, i) => [k, i])), NK = KEYS.length;
// standing at ease with the weapon across the body. on, off: right and left hand on the weapon (1) or free (0). aim: 1 brings the butt into the shoulder, wherever the shoulder is.
// er, el: elbows out; kr, kl: knees out. dig: 1 shows the spade in the hands, hid: 1 hides the weapon
const REST = { hx: 0, hy: .935, hz: 0, hp: 0, hw: 0, hr: 0, bp: .05, bw: 0, br: 0, np: .08, nw: 0, nr: 0, frx: -.13, fry: .10, frz: -.02, frp: 0, frw: -.22, flx: .13, fly: .10, flz: .05, flp: 0, flw: .22, gx: -.10, gy: 1.10, gz: .24, gp: .55, gw: .75, gr: 0, on: 1, rx: -.27, ry: .92, rz: .05, off: 1, lx: .27, ly: .92, lz: .05, er: .3, el: .3, kr: .1, kl: .1, aim: 0, dig: 0, hid: 0 };
export const pose = (o, from) => { const a = from ? Float32Array.from(from) : Float32Array.from(KEYS, (k) => REST[k]); for (const k in o) { if (!(k in K)) throw new Error('no such number in a posture: ' + k); a[K[k]] = o[k]; } return a; };

// ---- solving
const R = Array.from({ length: NB }, () => new Float32Array(9)), Q = Array.from({ length: NB }, () => new Float32Array(3)), T1 = new Float32Array(9);
// turns: about y first, then x, then z, as with a head that looks round, nods and tilts
const turn = (o, p, w, r) => { const a = Math.cos(p), b = Math.sin(p), c = Math.cos(w), d = Math.sin(w), e = Math.cos(r), f = Math.sin(r); o[0] = c * e + d * b * f; o[1] = -c * f + d * b * e; o[2] = d * a; o[3] = a * f; o[4] = a * e; o[5] = -b; o[6] = -d * e + c * b * f; o[7] = d * f + c * b * e; o[8] = c * a; return o; };
const mul = (o, a, b) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
const put = (o, j, m, x, y, z) => { o[0] = j[0] + m[0] * x + m[1] * y + m[2] * z; o[1] = j[1] + m[3] * x + m[4] * y + m[5] * z; o[2] = j[2] + m[6] * x + m[7] * y + m[8] * z; return o; };
const G = new Float32Array(3), W = new Float32Array(3), P = new Float32Array(3);
// two bones of lengths a and b from joint i towards a goal; (px, py, pz) is where elbow or knee point, back: -1 for a knee, which folds the other way than an elbow
function limb(i, k, goal, a, b, px, py, pz, back) {
  const s = Q[i]; let x = goal[0] - s[0], y = goal[1] - s[1], z = goal[2] - s[2], d = Math.sqrt(x * x + y * y + z * z) || 1e-4; x /= d; y /= d; z /= d; d = Math.min(d, (a + b) * .9995); d = Math.max(d, Math.abs(a - b) + .02);
  let q = px * x + py * y + pz * z; px -= q * x; py -= q * y; pz -= q * z; q = Math.sqrt(px * px + py * py + pz * pz); if (q < 1e-4) { px = 0; py = -z; pz = y; q = Math.sqrt(y * y + z * z) || 1; } px /= q; py /= q; pz /= q;
  const c = (a * a + d * d - b * b) / (2 * a * d), h = Math.sqrt(Math.max(0, 1 - c * c)), e = Q[k]; e[0] = s[0] + (x * c + px * h) * a; e[1] = s[1] + (y * c + py * h) * a; e[2] = s[2] + (z * c + pz * h) * a;
  const wx = s[0] + x * d, wy = s[1] + y * d, wz = s[2] + z * d, nx = (y * pz - z * py) * back, ny = (z * px - x * pz) * back, nz = (x * py - y * px) * back;
  frame(R[i], nx, ny, nz, (s[0] - e[0]) / a, (s[1] - e[1]) / a, (s[2] - e[2]) / a); frame(R[k], nx, ny, nz, (e[0] - wx) / b, (e[1] - wy) / b, (e[2] - wz) / b); W[0] = wx; W[1] = wy; W[2] = wz;
}
const frame = (o, ax, ay, az, bx, by, bz) => { o[0] = ax; o[3] = ay; o[6] = az; o[1] = bx; o[4] = by; o[7] = bz; o[2] = ay * bz - az * by; o[5] = az * bx - ax * bz; o[8] = ax * by - ay * bx; };
const B = BONES, REST_AT = []; { const s = J.shoulder, h = J.hip; for (const [k, x, y] of [['hips', 0, h[1]], ['chest', 0, J.waist], ['head', 0, J.neck], ['armR', -s[0], s[1]], ['handR', -s[0], J.elbow], ['armL', s[0], s[1]], ['handL', s[0], J.elbow], ['thighR', -h[0], h[1]], ['shinR', -h[0], J.knee], ['footR', -h[0], J.ankle], ['thighL', h[0], h[1]], ['shinL', h[0], J.knee], ['footL', h[0], J.ankle], ['gun', 0, 0], ['spade', 0, 0], ['bag', 0, 0]]) REST_AT[B[k]] = [x, y]; }
// weapons: butt is where the shoulder takes it (from the grip), fore is where the left hand goes, grip the right one. over: carried on top of the shoulder
export const HOLD = { rifle: { butt: [0, -.02, -.33], grip: [0, -.05, 0], fore: [0, -.03, .33] }, lmg: { butt: [0, -.02, -.36], grip: [0, -.06, 0], fore: [0, -.05, .30] }, tube: { butt: [.02, -.10, -.12], grip: [0, -.17, .12], fore: [.03, -.12, .34], over: 1 }, none: { butt: [0, 0, -.3], grip: [0, 0, 0], fore: [0, 0, .3] } };
// posture p into three rows of four numbers for each bone, from o[at]
export function solve(p, hold, o, at = 0) {
  const j = Q[0], pel = R[0]; j[0] = p[0]; j[1] = p[1]; j[2] = p[2]; turn(pel, p[3], p[4], p[5]);
  put(Q[B.chest], j, pel, 0, J.waist - J.hip[1], 0); mul(R[B.chest], pel, turn(T1, p[6], p[7], p[8])); const c = Q[B.chest], ch = R[B.chest]; put(Q[B.head], c, ch, 0, J.neck - J.waist, .015); turn(R[B.head], p[9], p[10], p[11]);
  for (const s of [-1, 1]) {
    const r = s < 0, th = r ? B.thighR : B.thighL, sh = th + 1, ft = th + 2, f = r ? K.frx : K.flx, out = p[r ? K.kr : K.kl] * s; put(Q[th], j, pel, s * J.hip[0], 0, 0); G[0] = p[f]; G[1] = p[f + 1]; G[2] = p[f + 2];
    put(P, [0, 0, 0], pel, out, 0, 1); limb(th, sh, G, THIGH, SHIN, P[0], P[1], P[2], -1); Q[ft].set(W); turn(R[ft], p[f + 3], p[f + 4], 0);
  }
  // the weapon: held in front of the body, or with its butt in the shoulder
  const g = Q[B.gun], gr = R[B.gun], aim = p[K.aim]; turn(gr, p[K.gp], p[K.gw], p[K.gr]); put(P, c, ch, -J.shoulder[0] + (hold.over ? .02 : .055), J.shoulder[1] - J.waist + (hold.over ? .09 : -.015), hold.over ? 0 : .085); const u = hold.butt; put(G, P, gr, -u[0], -u[1], -u[2]); const over = hold.over ? Math.max(aim, .999) : aim; for (let i = 0; i < 3; i++) g[i] = p[K.gx + i] + (G[i] - p[K.gx + i]) * over;
  for (const s of [-1, 1]) {
    const r = s < 0, a = r ? B.armR : B.armL, h = a + 1, on = p[r ? K.on : K.off], f = r ? K.rx : K.lx, e = p[r ? K.er : K.el], q = r ? hold.grip : hold.fore; put(Q[a], c, ch, s * J.shoulder[0], J.shoulder[1] - J.waist, 0); put(P, g, gr, q[0], q[1], q[2]); for (let i = 0; i < 3; i++) G[i] = p[f + i] + (P[i] - p[f + i]) * on;
    // the wrist stops short of what the fingers hold
    { const x = Q[a], dx = G[0] - x[0], dy = G[1] - x[1], dz = G[2] - x[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, k = Math.max(0, d - .06) / d; G[0] = x[0] + dx * k; G[1] = x[1] + dy * k; G[2] = x[2] + dz * k; }
    put(P, [0, 0, 0], ch, s * (.25 + e), -.8, -.35); limb(a, h, G, UPPER, FORE + .02, P[0], P[1], P[2], 1);
  }
  { const s = Q[B.spade], m = R[B.spade], k = p[K.dig]; for (let i = 0; i < 3; i++) s[i] = g[i]; for (let i = 0; i < 9; i++) { m[i] = gr[i] * k; gr[i] *= 1 - p[K.hid]; } Q[B.bag].set(c); R[B.bag].set(ch); }
  for (let b = 0; b < NB; b++) { const m = R[b], q = Q[b], l = REST_AT[b], w = at + b * 12, x = l[0], y = l[1]; for (let i = 0; i < 3; i++) { const a = m[i * 3], e = m[i * 3 + 1]; o[w + i * 4] = a; o[w + i * 4 + 1] = e; o[w + i * 4 + 2] = m[i * 3 + 2]; o[w + i * 4 + 3] = q[i] - a * x - e * y; } }
  return o;
}
export const jointOf = (b) => Q[b]; // where a joint came to be in the posture solved last

// ---- the shape: which bone moves which point. A number holds two bones and the share of the second one
export const skin = (a, b = 0, k = 0) => a + b * 16 + Math.round(Math.max(0, Math.min(1, k)) * 255) * 256;
const soft = (y, a, b) => { const k = Math.max(0, Math.min(1, (y - a) / (b - a))); return k * k * (3 - 2 * k); };
export function boneAt(x, y, part) {
  if (part === 'arm') { const a = x < 0 ? B.armR : B.armL; return skin(a, a + 1, soft(-y, -J.elbow - .05, -J.elbow + .05)); } if (part === 'head') return B.head; if (part === 'foot') return x < 0 ? B.footR : B.footL;
  if (y > J.hip[1] - .03) return skin(B.hips, B.chest, soft(y, J.waist - .08, J.waist + .10)); const t = x < 0 ? B.thighR : B.thighL; if (y > J.knee + .12) return skin(t, B.hips, soft(y, J.hip[1] - .16, J.hip[1] - .02)); if (y > J.ankle + .05) return skin(t, t + 1, soft(-y, -J.knee - .07, -J.knee + .07)); return x < 0 ? B.footR : B.footL;
}
