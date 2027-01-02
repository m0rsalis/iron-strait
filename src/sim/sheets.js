// The sheets of units and buildings written out name by name, see body.js for why. They cannot be put together in a loop: an object that grows past sixty-four fields one by one is stored in another way by Safari, and
// then a look at it takes twenty times as long (80 nanoseconds instead of 4). Written out like this it may have as many as it likes.
// whatever data.js says about a unit
export const unitSheet = (o) => ({
  kind: o.kind, sight: o.sight, r: o.r, turn: o.turn, w: o.w, req: o.req, cls: o.cls, loc: o.loc, armor: o.armor, squad: o.squad, hp: o.hp,
  cost: o.cost, speed: o.speed, garrison: o.garrison, name: o.name, tip: o.tip, id: o.id, eng: o.eng, still: o.still, dep: o.dep, fac: o.fac,
  goggles: o.goggles, demo: o.demo, heal: o.heal, pull: o.pull, stop: o.stop, harv: o.harv, carry: o.carry, turret: o.turret, ride: o.ride,
  berm: o.berm, top: o.top, crush: o.crush, setup: o.setup, aid: o.aid, lays: o.lays, rack: o.rack, finds: o.finds, deploy: o.deploy,
  flares: o.flares, ammo: o.ammo, alt: o.alt, land: o.land, role: o.role, fuel: o.fuel, rush: o.rush, deep: o.deep, sonar: o.sonar, shoal: o.shoal,
  bay: o.bay, open: o.open, dive: o.dive, broad: o.broad, sly: o.sly, nat: o.nat, mend: o.mend, rangeMul: o.rangeMul, dmgMul: o.dmgMul,
  spreadMul: o.spreadMul, range: o.range, dmg: o.dmg, spread: o.spread, haul: o.haul, hull: o.hull, front: o.front,
});
// and about a building
export const bldSheet = (o) => ({
  kind: o.kind, armor: o.armor, sight: o.sight, req: o.req, w: o.w, h: o.h, tab: o.tab, wp: o.wp, hp: o.hp, cost: o.cost, pow: o.pow, name: o.name,
  tip: o.tip, id: o.id, prod: o.prod, bed: o.bed, reach: o.reach, tall: o.tall, strip: o.strip, block: o.block, fell: o.fell, bays: o.bays,
  set: o.set, sec: o.sec, minor: o.minor, slab: o.slab, sea: o.sea, limit: o.limit, income: o.income, turret: o.turret, shield: o.shield,
  detect: o.detect, afloat: o.afloat, hidden: o.hidden, charges: o.charges, shop: o.shop, lee: o.lee, shapes: o.shapes, dig: o.dig, pit: o.pit,
  fac: o.fac, nat: o.nat, neutral: o.neutral, slots: o.slots, rangeMul: o.rangeMul, dmgMul: o.dmgMul, spreadMul: o.spreadMul,
});
// a new line in data.js needs its name here as well: without it the game does not start, instead of quietly going on without it
export const whole = (sheet, o) => { const s = sheet(o); for (const k in o) if (!(k in s)) throw new Error(`"${k}" of ${o.id} is missing in sheets.js`); return s; };
