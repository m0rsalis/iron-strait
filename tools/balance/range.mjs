// Measures fights on the test range (src/range.js) for the balance table: any two units, under the real rules of the game, thousands of times a minute.
import { Fight, statesOf, reach, STATES } from '../../src/range.js'; 
export { statesOf, reach, STATES };
const of = (kind) => (a, b, o = {}) => new Fight({ ...o, kind, a, b }).run();
export const share = (kind, a, b, o) => of(kind)(a, b, o);
export const duel = of('duel'), kill = of('kill'), trade = (a, b, o) => of('trade')(a, b, o).v;
