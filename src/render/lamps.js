// Every lamp on a building, for both sides: this table draws the lamp itself (real.js) and lights the yard (lights.js), so no light can
// hang where there is no lamp. Places are in metres from the middle of the building, the front is +z.
import { third } from '../sim/data.js';
const POST = 0, WALL = 1, UP = 2, ROOM = 3, RED = 4, LOW = 5, EDGE = 6; export const KIND = { POST, WALL, UP, ROOM, RED, LOW, EDGE };
const post = (x, z, h, yaw) => [POST, x, h, z, yaw], front = (...l) => l.map(([x, y, z]) => [WALL, x, y, z, 0]), side = (...l) => l.map(([x, y, z]) => [WALL, x, y, z, Math.PI / 2]); // a lamp on the wall that looks to the front, or to the right
const up = (x, y, z, tx, ty, tz) => [UP, x, y, z, 0, tx - x, ty - y, tz - z], room = (x, y, z, r = 9) => [ROOM, x, y, z, r], red = (x, y, z) => [RED, x, y, z], low = (x, y, z) => [LOW, x, y + 1.6, z];
const pad = [[1.9, 0], [-1.9, 0], [0, 1.9], [0, -1.9]].map(([a, b]) => [EDGE, 5.2 + a * 1.62, .3, 2.8 + b * 1.62]), same = (l) => [l, l];
export const LAMPS = {
  hq: [[post(7.3, -3.4, 5.2, -1.6), ...front([-5.6, 4.0, 1.7], [-1.0, 4.0, 1.7], [3, 3.6, 5.85]), ...side([6.9, 4.2, -5], [6.95, 3.6, 5]), room(.6, 8.2, 1.2, 6), red(2.88, 11.6, .78), red(6.6, 13.3, .6)],
    [post(7.3, -3.4, 5.2, -1.6), up(-4.2, .4, 3.6, -3.4, 6, .7), up(2.6, .4, 3.6, 1.8, 6, .7), ...front([5.0, 3.0, 6.9]), ...side([5.9, 3.4, -4.4], [5.9, 3.4, -1.4]), red(6.22, 15.1, -.19)]],
  power: [[post(3.1, 3.4, 4.6, .8), ...front([-3.6, 4.6, 3.5], [1.4, 4.6, 3.5]), ...side([5.7, 2.4, -1.8]), up(-2.6, 5.6, 1.6, -2.4, 7, -1)], [post(-5.5, 3.5, 4.6, .8), up(-1.0, .4, 3.8, -2.2, 6, 1.2), ...front([3.4, 3.3, 3.2]), ...side([5.35, 3.4, .8]), red(4.9, 14.3, -2.19)]],
  depot: [[post(2.1, -5.3, 5, -.8), ...front([-4.6, 3.2, 2.4], [.6, 3.2, 2.4]), ...side([7.5, 3.6, -3.8], [7.5, 3.6, -.6])], [post(7.3, -5.3, 5, -.8), ...front([-4.6, 3.3, 3.4], [.6, 3.3, 3.4]), ...side([7.0, 3.6, -1.4]), up(7.7, .4, -.4, 6.8, 9, -2.4), red(6.6, 12.9, -3.5)]],
  barracks: [[...front([-3.8, 2.5, 1.1], [3.8, 2.5, 1.05], [-2.5, 5.2, 1.1]), ...side([5.3, 3.6, -1.8], [5.3, 3.6, .8]), red(4.8, 10.9, -.1)], [...front([-4.4, 3.2, 2.0], [4.4, 3.2, 2.0], [0, 2.55, 1.95]), ...side([5.3, 3.3, -1.7], [5.3, 6.4, .6]), red(4.43, 10.9, -.09), red(-4.5, 11.3, 1.3)]],
  factory: [[post(-9.4, 6.2, 6, .8), ...front([-5.2, 4.4, 4.8], [3.4, 4.4, 4.8]), room(-1, 4.0, .4, 11), ...side([7.15, 3.7, -4.6], [7.1, 3.7, 1.4])], [post(-9.4, 6.2, 6, .8), ...front([-6.6, 4.0, 4.95], [3.4, 4.0, 4.95]), ...side([7.1, 3.8, 2.2], [9.55, 3.4, -3]), up(9.7, .4, 7.2, 9.1, 9, 4.8), red(8.6, 13.1, 2.66)]],
  radar: [[...front([-.4, 2.5, 3.4]), up(2.6, 2.7, 2.4, .2, 6.5, -.2), low(3.3, 1.6, 2.0), red(-.92, 9.3, -.89)], [...front([.9, 3.1, 2.3]), ...side([2.8, 3.1, .7]), up(2.3, 4.2, 2.2, .2, 9, 0)]],
  airfield: [[post(9.2, .8, 6, -1.6), post(1.2, 7.0, 6, 0), room(-4.5, 4.4, -1.2, 10), ...front([7, 3.4, -2.65]), ...side([8.5, 3.6, -5]), ...pad, red(8.12, 10.4, -4.09)], [post(9.2, .4, 6, -1.6), post(1.2, 7.0, 6, 0), ...front([-7, 3.8, 3.4], [7.2, 3.0, -3.3]), ...side([8.85, 3.6, -4.2]), ...pad, red(8.58, 12.2, -6.22)]],
  repair: [[post(-5.5, 5.4, 5, 2.4), room(-.7, 3.4, -1.2, 9), ...side([4.2, 2.3, -1.2])], [post(-5.5, 5.4, 5, 2.4), room(-1, 3.4, -.6, 9), ...side([3.2, 3.0, -2.5])]],
  tech: [[post(-5.6, 5.3, 5, .8), up(-2.2, .4, 4.6, -2, 7, 1.6), up(5.2, .4, -.8, 4.2, 7, -1), ...front([1.4, 2.7, .75]), room(1.8, 12.8, .4, 6), red(-.22, 18.1, -3.62)], [post(-5.6, 5.3, 5, .8), up(-1.6, .4, 4.8, -1.4, 6, 2), up(2.4, .4, 4.8, 2.2, 6, 2), ...side([5.4, 3.2, -2.5], [5.4, 3.2, 1.0]), up(.2, 5.9, 2.7, 0, 13, .8), up(4.9, 5.8, -.4, 2.8, 13, -.8), red(0, 19.1, -1.31)]],
  silo: [[...front([-3.8, 2.4, -3.3], [3.8, 2.4, -3.3]), room(0, .9, 0, 6), up(1.9, .4, 1.9, .3, 6, .2), red(.5, 11.0, -2.95), low(5.3, 1.4, 3.4)], [post(5, -5, 4.7, -.8), post(-5, 5, 4.7, 2.4), low(5.1, 1.2, 3.8)]],
  hospital: [[post(-5.5, 3.5, 4.6, .8), ...front([4.6, 2.35, 2.1]), ...side([5.8, 2.3, .4]), room(-2.0, 1.6, 3.4, 6)], [post(-5.5, 3.5, 4.6, .8), ...front([-.6, 3.5, 2.2]), ...side([4.55, 2.5, .8], [2.1, 4.4, 1.6])]],
  fuel: [[post(-5.6, 5.5, 5, .8), up(-1.0, .5, 2.2, -1, 4, -1.8), low(4.2, 2.0, 3.0)], [post(-5.5, 2.6, 5, .8), ...front([2.4, 3.1, 4.65]), ...side([5.1, 3.6, -3.7]), low(-3.8, 4.6, .6), red(4.63, 11.05, -4.11)]],
  tower: [[post(1.0, 1.4, 7.6, .7), up(1.4, .4, 1.6, .3, 6, .6), room(0, 8.4, 0, 4), red(.62, 12.3, -.89)], [post(1.0, 1.4, 7.6, .7), up(1.4, .4, 1.6, .3, 6, .6), room(0, 8.3, 0, 4), red(-1.02, 11.5, -1.02)]],
  airport: [[post(4.9, 4.6, 5.6, 2.4), ...front([-2.5, 3.8, 1.65]), ...side([5.35, 3.3, -3]), red(-1.02, 11.8, -.82)], [post(4.9, 4.6, 5.6, 2.4), ...front([-3.8, 3.4, .8], [3.2, 3.4, .8]), ...side([5.2, 3.3, -2.5]), red(1.58, 12.0, -3.12)]],
  hangar: [0, 1].map((f) => [...[[-5.85, 6.6, 5.6], [5.85, 6.6, 5.6], [-5.85, -.5, 5.4], [5.85, -.5, 5.4]].map(([x, z, h]) => [ROOM, x, h, z, 15]), ...(f ? [] : side([11.8, 2.9, -4], [11.8, 2.9, 3]))]),
  yard: [[room(0, 7.4, .8, 15), room(0, 9.4, 6.0, 16), post(-9.2, 6.2, 6.6, 1.57), ...side([9.75, 4.6, -7.8], [9.75, 4.6, -5.2]), red(-7.6, 12.2, 6.0)], [room(0, 7.0, .8, 15), room(-1.2, 9.6, 5.8, 16), post(-9.2, 6.6, 6.6, 1.57), ...side([6.8, 4.6, -4.6], [6.8, 4.6, .6]), red(7.9, 14.5, 5.7), red(8.6, 12.8, -8.0)]],
  // defences: no more light than the men need
  bunker: same([low(1.0, 1.7, -1.4)]), atgun: [[low(-.9, 1.5, -1.5)], [low(.9, 1.5, -1.5)]], sam: same([low(2.9, 1.0, 2.9), low(-2.9, 1.0, 2.9)]), abm: same([low(3.2, 1.2, 3.2), low(-3.2, 1.2, 3.2)]), howpit: same([low(2.4, 1.0, 2.4), low(-2.6, 1.0, -.6)]),
  vulcan: same([low(-1.8, 1.3, -1.8)]), gunfort: same([[LOW, -3.7, 4.1, -1.4], low(2.4, 1.6, 3.1)]), redoubt: [[[LOW, -3.7, 4.1, -1.4], low(2.4, 1.6, 3.1)], []], tankpit: same([low(-2.9, 1.2, 3.2)]),
};
export const lampsOf = (type, f) => LAMPS[type]?.[third(f)] || LAMPS[type]?.[0] || [];
// Blinking red lamps. The glass (kit.js) and the light it throws follow the same clock; the height of the lamp sets when it is on.
export const BLINK = 2.3, blink = (t, y) => { const s = Math.min(1, Math.max(0, (Math.sin(t * BLINK + y * .7) - .1) / .5)); return s * s * (3 - 2 * s); };
export const BLINK_GL = `(.10 + .90 * smoothstep(.1, .6, sin(uTime * ${BLINK.toFixed(2)} + vLP.y * .7)))`;
// the electric light of each side: neon tubes in the west, bare bulbs in the east
export const BULB = [[1, .86, .64], [1, .62, .30]], GLOW = [1, .10, .05], LAMP = [1, .70, .38];
// how much of a lamp hangs in the air as a glow: little beside a wall, or it lies on the picture as haze
export const veil = (k) => k === POST || k === RED ? 1 : k === LOW || k === EDGE ? .6 : .22;
// what a lamp gives: radius, strength, colour, and a cone (cosine of its half angle, -1 all round)
export const shed = (l, f, t) => { const [k, , y] = l; return k === POST ? [15, 2.7, LAMP, .12] : k === WALL ? [7.5, 1.25, BULB[f & 1], -1] : k === UP ? [13, 2.0, BULB[f & 1], .45] : k === ROOM ? [l[4], 1.5, BULB[f & 1], -1] : k === RED ? [6, 2.6 * blink(t, y), GLOW, -1] : k === LOW ? [8.5, 1.5, [1, .58, .28], -1] : [2.4, .9, [.25, 1, .45], -1]; };
