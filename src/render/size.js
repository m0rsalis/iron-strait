// How large things are drawn compared with their models. Vehicles match the soldiers, who are drawn a third taller than life so that they can be
// seen at all; the great defences fill the ground they stand on. Models, lamps and marks keep their own measure, the matrix makes the difference.
export const VEH = 1.2;
const BIG = { bunker: 1.32, atgun: 1.32, tower: 1.35, border: 1.35, sam: 1.42, abm: 1.38, howpit: 1.45, vulcan: 1.3, gunfort: 1.42, redoubt: 1.42, dome: 1.32 };
export const sizeOf = (type) => BIG[type] || 1;
// The ground is drawn in square tiles. n: squares along one side of the map. How many tiles go along one side, so that no square is cut
export const tiles = (n) => [12, 7, 8].find((k) => n % k === 0);
