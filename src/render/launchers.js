// The BM-21 rocket launcher: lorry and launcher come from tools/models/ural.py; what belongs to the wheels is added here.
// x to its left, y up, z forward, in metres.
import { spare } from './tyres.js';
export const RING = [0, 0, -1.75], MOUTH = [0, 2.75, 1.60]; // where the Grad's launcher turns, and its middle tubes end
export function gradHull(k) { // the spare wheel stands upright behind the cab
  spare(k, 'mlrs1', .03, 1.32, .27);
}
