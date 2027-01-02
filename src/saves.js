// Matches against the computer that are to be carried on later. They lie with the account, five for each player, so they are there on any computer.
import { freeze, thaw } from './sim/save.js';
export const SLOTS = 5;
const zip = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('gzip'))).arrayBuffer());
async function ask(path, o) { const r = await fetch('/account/' + path, { cache: 'no-store', signal: AbortSignal.timeout(20000), ...o }); if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).error || 'The accounts cannot be reached at the moment.'), { code: r.status }); return r; }
export const saves = {
  l: null, // [{ slot, at, map, secs, sim, armies }], null while nobody is signed in
  async load() { try { this.l = (await (await ask('saves')).json()).l; } catch { this.l = null; } return this.l; },
  async put(slot, { world: w, cfg, rec }) {
    const { net, saved, ...c } = cfg, data = await zip(JSON.stringify({ v: 1, sim: __SIM__, cfg: c, rec, world: freeze(w) }), CompressionStream), q = new URLSearchParams({ slot, map: cfg.map, secs: Math.floor(w.time), sim: __SIM__, armies: w.players.map((p) => p.faction + '.' + p.nat).join(), ...(rec && { id: rec.id }) });
    this.l = (await (await ask('played?' + q, { method: 'POST', headers: { 'Content-Type': 'application/gzip' }, body: data })).json()).l;
  },
  async drop(slot) { await ask('unsave', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slot }) }); this.l = this.l?.filter((s) => s.slot !== slot) ?? null; },
  // { cfg, rec, world }. A match from another version is tried out first: one that no longer fits says so here and not in the middle of a battle
  async get(slot) {
    const s = JSON.parse(new TextDecoder().decode(await zip(await (await ask('saved?slot=' + slot)).arrayBuffer(), DecompressionStream))), old = s.sim !== __SIM__;
    try { if (old) { const w = thaw(s.world, true); for (let i = 0; i < 100; i++) w.step(); if (!w.units.every((u) => Number.isFinite(u.x + u.z + u.y + u.hp))) throw new Error('numbers'); } return { cfg: s.cfg, rec: old && s.rec ? { ...s.rec, stale: true } : s.rec, world: thaw(s.world, old), old }; } catch (e) { console.warn('saved match', e); throw new Error('This match was saved with an earlier version of the game and does not fit the new rules any more.'); }
  },
};
