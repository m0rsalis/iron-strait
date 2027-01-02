// What a unit and a building are made of, every field from the start. A browser reads a field fast where all the objects it meets are laid out alike. Ours used to get their fields one by one as
// things happened to them: 700 units late in a match had 277 layouts, and every look at one of them was a search. So everything that is ever written to one has its place here, and nothing may be
// added later; a test watches it (body.test.mjs). `undefined` means what a missing field meant.
export const unit = () => ({
  id: undefined, kind: '', type: undefined, d: undefined, r: undefined, p: undefined, x: undefined, z: undefined, y: undefined, px: undefined, pz: undefined, py: undefined, hd: undefined, phd: undefined, tur: undefined, ptur: undefined, hp: undefined, mhp: undefined,
  vx: undefined, vz: undefined, spd: undefined, order: undefined, queue: undefined, path: undefined, pi: undefined, cd: undefined, burst: undefined, tgt: undefined, xp: undefined, rank: undefined, ammo: undefined, load: undefined, think: undefined, stuck: undefined, hx: undefined, hz: undefined,
  inside: undefined, tilt: undefined, lastHit: undefined, hc: undefined, lit: undefined, moving: undefined, bk: undefined, meet: undefined, yaw: undefined, wantPath: undefined, burstHold: undefined, front: undefined, ranked: undefined, fox: undefined, hold: undefined, fails: undefined, gx: undefined, gz: undefined,
  goal: undefined, linger: undefined, nopath: undefined, nearW: undefined, nearD: undefined, nearT: undefined, walled: undefined, wayT: undefined, sq: undefined, cv: undefined, pst: undefined, hole: undefined, chase: undefined, help: undefined, helpT: undefined, ease: undefined, shotT: undefined, aboard: undefined,
  ride: undefined, cargo: undefined, loading: undefined, dng: undefined, elbO: undefined, elbN: undefined, elbS: undefined, elbT: undefined, rev: undefined, tradeT: undefined, out: undefined, rise: undefined, lastBy: undefined, alarmAt: undefined, berm: undefined, top: undefined, ptop: undefined, tcd: undefined,
  tbt: undefined, tb: undefined, tt: undefined, tth: undefined, low: undefined, depT: undefined, depW: undefined, dep: undefined, ping: undefined, fix: undefined, offX: undefined, offZ: undefined, climbT: undefined, ramp: undefined, rack: undefined, work: undefined, traced: undefined, seek: undefined,
  back: undefined, sup: undefined, flares: undefined, alt: undefined, ph: undefined, fuel: undefined, bank: undefined, pitch: undefined, base: undefined, bay: undefined, next: undefined, rail: undefined, s: undefined, lost: undefined, rtb: undefined, pit: undefined, outN: undefined, rw: undefined,
  leg: undefined, held: undefined, pass: undefined, job: undefined, wave: undefined, trn: undefined, vs: undefined, drop: undefined, dive: undefined, spotted: undefined, leave: undefined, dockRail: undefined, roped: undefined, take: undefined, behind: undefined, upT: undefined, fixing: undefined, crew: undefined,
  aid: undefined, arm: undefined, sx: undefined, sz: undefined, flareT: undefined, away: undefined, opp: undefined, flareW: undefined, aidT: undefined, aidBy: undefined, tries: undefined, guest: undefined, fled: undefined, hopT: undefined, workT: undefined, aided: undefined, fillT: undefined, landT: undefined,
  aidW: undefined, hovT: undefined, crushL: undefined, dashT: undefined, dashX: undefined, dashZ: undefined, dead: undefined, gone: undefined, firedT: undefined, shyT: undefined, brk: undefined, busy: undefined, seen: undefined, los: undefined, losAt: undefined, losT: undefined, shown: undefined, fell: undefined,
  push: undefined, up: undefined, yard: undefined, side: undefined,
});
export const building = () => ({
  id: undefined, kind: '', type: undefined, d: undefined, p: undefined, cx: undefined, cz: undefined, x: undefined, z: undefined, y: undefined, hp: undefined, mhp: undefined, build: undefined, tur: undefined, ptur: undefined, cd: undefined, burst: undefined, tgt: undefined,
  think: undefined, inside: undefined, repair: undefined, rally: undefined, rot: undefined, born: undefined, xp: undefined, rank: undefined, lastHit: undefined, r: undefined, px: undefined, pz: undefined, py: undefined, lit: undefined, delay: undefined, face: undefined, seg: undefined, lastBy: undefined,
  alarmAt: undefined, shotT: undefined, crew: undefined, slots: undefined, busy: undefined, busyBy: undefined, ex: undefined, wait: undefined, spotted: undefined, padT: undefined, padL: undefined, dead: undefined, gone: undefined, fix: undefined, on: undefined, ping: undefined, quiet: undefined, raid: undefined,
  top: undefined, creep: undefined, tradeT: undefined, los: undefined, losAt: undefined, losT: undefined, shown: undefined, fell: undefined, traced: undefined, bmT: undefined, aidT: undefined, aidBy: undefined, vx: undefined, vz: undefined, hd: undefined, spd: undefined, sq: undefined, inf: undefined,
  hole: undefined,
  pit: undefined,
});
// the same for a unit's orders, its type and whatever else: what is in `o` goes into the places of `to`
export const put = (to, o) => { for (const k in o) to[k] = o[k]; return to; };
