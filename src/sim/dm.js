// Mathematics with the same answer everywhere. In a match between several computers each one plays the whole simulation by itself, so a
// difference in the last digit would grow into two different battles. Browsers agree on + - * / and square roots, but not on sine and friends.
const PI = Math.PI, H = PI / 2;
export const sq = (x) => x * x;
export const hyp = (a, b) => Math.sqrt(a * a + b * b);
// x within a quarter turn; the terms left out are below 1e-11
const S = (x) => { const q = x * x; return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 + q * (-1 / 39916800 + q / 6227020800)))))); };
export function sin(x) { const n = Math.floor(x / PI + .5), r = S(x - n * PI); return n % 2 ? -r : r; }
export const cos = (x) => sin(x + H);
const T8 = Math.sqrt(2) - 1; // tangent of an eighth of a half turn
const A = (t) => { const q = t * t; return t * (1 + q * (-1 / 3 + q * (1 / 5 + q * (-1 / 7 + q * (1 / 9 + q * (-1 / 11 + q * (1 / 13 + q * (-1 / 15 + q * (1 / 17 + q * (-1 / 19 + q / 21)))))))))); };
export function atan2(y, x) {
  const a = Math.abs(x), b = Math.abs(y); if (!a && !b) return 0; let t = a > b ? b / a : a / b; t = t > T8 ? PI / 4 + A((t - 1) / (t + 1)) : A(t);
  if (b >= a) t = H - t; if (x < 0) t = PI - t; return y < 0 ? -t : t;
}
