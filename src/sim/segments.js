// Large buildings are made of segments that stand wall to wall. Every segment is a building of its own: taken, held and brought down by itself.
// A plan is drawn from above, one letter for each segment, a row for each string:
//   wing: '#' ends, middles and corners follow from what stands beside it; '=' is a middle of the second kind
//   others: a digit, the look of that segment (0 left end, 1 and 2 middles, 3 right end)
const SIDES = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // front, right, back, left. A building with face r is turned by r quarters: its front looks to side r
// the sides on which each look of a wing goes on: end, middle, middle, corner
const OPEN = [[3], [1, 3], [1, 3], [2, 3]];
export function joined(t, plan) {
  const at = (i, j) => { const c = plan[j]?.[i]; return !!c && c !== '.'; }, out = [];
  plan.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '.') return; if (t !== 'wing') { out.push({ i, j, face: 0, f: +c }); return; }
    const on = [0, 1, 2, 3].filter((s) => at(i + SIDES[s][0], j + SIDES[s][1])), fits = (f) => { for (let r = 0; r < 4; r++) if (OPEN[f].length === on.length && OPEN[f].every((s) => on.includes((s + r) % 4))) return r; return -1; };
    const f = on.length === 1 ? 0 : fits(3) >= 0 ? 3 : c === '=' ? 2 : 1, r = fits(f); if (r < 0) throw new Error('no segment fits here: ' + plan.join('/'));
    out.push({ i, j, face: f === 1 && (i + j) % 2 ? (r + 2) % 4 : r, f }); // every other middle shows its back
  })); return out;
}
