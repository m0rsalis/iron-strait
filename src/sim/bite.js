// How hard a hit is, before cover, armour plate and rank come into it.
import { WARHEAD } from './data.js';
import { FIT } from './fit.js';
export const flying = (t) => !!t.d.alt && t.alt > 3, armorOf = (t) => t.d.alt && !(t.alt > 3) ? 'light' : t.d.armor;
// how much of a weapon's force this target feels: by what it fires and what the target is made of, and for this very pair (fit.js, which comes from the table of tools/balance/targets.mjs)
export const bite = (e, wh, t) => (WARHEAD[wh][armorOf(t)] || 0) * own(FIT[e?.type], t);
const own = (f, t) => f ? f[t.type] ?? f[LIKE[t.type]] ?? (t.kind === 'b' ? (t.d.tab === 's' || t.type === 'hq' ? f.base : undefined) ?? f.bldg : 1) ?? 1 : 1;
// what is not in the table stands in for something that is. base: buildings without guns, bldg: whatever else is built
export const LIKE = { ambu: 'jeep', fixer: 'truck', mlay: 'apc', scud: 'mlrs', dana: 'arty', tos: 'tank', arv: 'tank', mcv: 'heavy', harrier: 'heli', hoplite: 'heli', ikv: 'tank', nm116: 'tank', leo1: 'tank', sav57: 'spaa', sam: 'atgun', abm: 'atgun', border: 'bunker', redoubt: 'gunfort', dome: 'gunfort' };
