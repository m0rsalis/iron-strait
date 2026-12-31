// Large buildings are made of segments that stand wall to wall. Every segment is a building of its own: taken, held and brought down by itself.
// A plan is drawn from above, one letter for each segment, a row for each string:
//   wing: '#' ends, middles and corners follow from what stands beside it; '=' is a middle of the second kind
//   row, dom: the same, but around a court: every piece looks to the street, away from the empty places of the plan. '=' has the gateway
//   others: a digit, the look of that segment (0 left end, 1 and 2 middles, 3 right end)
const SIDES = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // front, right, back, left. A building with face r is turned by r quarters: its front looks to side r
// the sides on which each look of a wing goes on: end, middle, middle, corner. Look 4 is an end with its shops on the back
const OPEN = [[3], [1, 3], [1, 3], [2, 3]], COURT = /^(row|dom)$/;
export function joined(t, plan) {
  const at = (i, j) => { const c = plan[j]?.[i]; return !!c && c !== '.'; }, out = [];
  plan.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '.') return; if (t !== 'wing' && !COURT.test(t)) { out.push({ i, j, face: 0, f: +c }); return; }
    const on = [0, 1, 2, 3].filter((s) => at(i + SIDES[s][0], j + SIDES[s][1])), fits = (f) => { for (let r = 0; r < 4; r++) if (OPEN[f].length === on.length && OPEN[f].every((s) => on.includes((s + r) % 4))) return r; return -1; };
    const f = on.length === 1 ? 0 : fits(3) >= 0 ? 3 : c === '=' ? 2 : 1, r = fits(f); if (r < 0) throw new Error('no segment fits here: ' + plan.join('/'));
    if (COURT.test(t)) { const court = plan[j + SIDES[r][1]]?.[i + SIDES[r][0]] === '.', mid = f === 1 || f === 2; out.push({ i, j, face: court && mid ? (r + 2) % 4 : r, f: court && !f ? 4 : f }); return; }
    out.push({ i, j, face: f === 1 && (i + j) % 2 ? (r + 2) % 4 : r, f }); // every other middle shows its back
  })); return out;
}
// For the two cities, which have a grid of their own: a whole block and its twin turned round, all of it or nothing. cx, cz: its first cell; fits and mark as the city has them
export function blocks(t, plan, cx, cz, [w, h], N, fits, mark) {
  const l = joined(t, plan).map((q) => ({ ...q, cx: cx + q.i * w, cz: cz + q.j * h })), turned = l.map((q) => ({ ...q, cx: N - q.cx - w, cz: N - q.cz - h, face: (q.face + 2) % 4 }));
  if (![...l, ...turned].every((q) => fits(t, q.cx, q.cz))) return false; for (const q of l) mark(t, q.cx, q.cz, 0, q.face, q.f); for (const q of turned) mark(t, q.cx, q.cz, 1, q.face, q.f); return true;
}
