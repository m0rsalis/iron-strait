// The stripes of a seasoned crew: one for a veteran, two golden ones for the best. Drawn in one place only, so that a unit looks the same
// beside its health bar, over an idle tank and over a squad. X, Y: the middle of the lowest stripe
export function stripes(x, rank, X, Y) {
  if (!rank) return; for (const [c, lw] of [['rgba(8,10,6,.85)', 4], [rank > 1 ? '#ffc94d' : '#e4e0cc', 2]]) { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); for (let i = 0; i < rank; i++) { x.moveTo(X - 5, Y + 3 - i * 4); x.lineTo(X, Y - i * 4); x.lineTo(X + 5, Y + 3 - i * 4); } x.stroke(); }
}
