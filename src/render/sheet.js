// How the pictures of the simulated blasts are laid out: shared by the simulator (tools/blast), which makes them, and shell.js, which plays them.
// They all lie in a stack of square sheets, SIDE wide. at: which sheet and which row of cells it starts in; base: how far up the picture the ground
// lies; e0 + e1: half its width in metres, growing over eT; disp: the longest way anything moves between two pictures, as a share of the width;
// size: the strength of blast it was made for (see onBlast in fx.js)
export const SIDE = 3072, SUNS = [20, 42]; // SUNS: the two heights of the sun that everything is lit from
const K = (o) => ({ n: o.cols * o.rows, pow: 1.6, eT: .5, disp: .12, ...o });
export const KINDS = {
  how: K({ at: [0, 0], cols: 6, rows: 6, px: 512, base: .24, life: 5.2, e0: 5.5, e1: 13, size: 4 }),
  bomb: K({ at: [1, 0], cols: 5, rows: 5, px: 608, base: .27, life: 6.2, e0: 8, e1: 21, size: 6.4 }),
  fuelA: K({ at: [2, 0], cols: 8, rows: 4, px: 384, base: .28, life: 4.2, e0: 5.4, e1: 10.2, eT: .7, size: 3.0 }),
  fuelB: K({ at: [2, 4], cols: 8, rows: 4, px: 384, base: .28, life: 4.2, e0: 5.4, e1: 10.2, eT: .7, size: 3.0 }),
  fall: K({ at: [3, 0], cols: 8, rows: 4, px: 384, base: .42, life: 6, pow: 1.35, e0: 11, e1: 14, eT: 1.2, size: 7 }),
  water: K({ at: [3, 4], cols: 8, rows: 4, px: 384, base: .20, life: 3.6, pow: 1.4, e0: 3, e1: 7.6, eT: .45, size: 4 }),
};
export const LAYERS = 1 + Math.max(...Object.values(KINDS).map((k) => k.at[0]));
export const timeOf = (k, i) => .012 + k.life * (i / (k.n - 1)) ** k.pow, extOf = (k, t) => k.e0 + k.e1 * (1 - Math.exp(-t / k.eT));
