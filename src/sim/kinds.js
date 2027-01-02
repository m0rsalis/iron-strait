// What a strongpoint is good for besides the victory: some pay double, others mend, watch or send men. Every map has its own set, so that two maps with the same outline are fought over in
// different places. The two points of a pair are always of one kind, or one side would have the better ground.
export const KINDS = {
  fuel: { name: 'Fuel point', pay: 18, tip: 'It brings twice the supplies.' },
  shop: { name: 'Field workshop', r: 24, rate: .012, men: .02, calm: 5, tip: 'Vehicles and soldiers of our side recover beside it.' }, // share of the full strength a second, once nobody has hit them for `calm` seconds
  mast: { name: 'Listening post', r: 92, tip: 'We see everything that moves around it.' },
  camp: { name: 'Replacement camp', every: 90, most: 3, r: 30, tip: 'Every ninety seconds it sends a squad.' }, // none while `most` squads of its holder still stand around it
};
// the one in the middle, then the pairs from the first to the last that ground.js lays out. Maps without a word here have plain ones
const SET = {
  varnholm: 'mast fuel', 'varnholm-sun': 'fuel camp', kaldvik: 'shop mast', severny: 'camp mast', grauwald: 'camp fuel', hohenfeld: 'fuel shop', hudson: 'shop camp', 'hudson-dusk': 'mast shop', nordsund: 'mast shop', altmark: 'fuel mast',
  'bir-tamar': 'fuel mast shop camp', wildenjoch: 'mast shop', 'val-brenada': 'shop camp fuel', kurudere: 'camp fuel', demirhan: 'fuel shop camp mast', 'kilometre-41': 'shop fuel mast camp', 'krasny-val': 'mast camp shop fuel', valdemar: '- fuel shop mast', ravnsoy: 'mast fuel shop camp',
  donauried: 'fuel camp shop mast', solling: 'camp fuel mast shop', 'qaret-salma': 'shop fuel', rothenfurt: 'fuel mast', hexenklippen: 'mast camp', 'ain-zaghra': 'fuel shop', kranichau: 'fuel camp', falkenried: 'shop mast fuel camp', schwarzgrube: 'camp shop', 'block-nine': 'mast shop', dreitannen: 'camp mast', akkaya: 'mast fuel',
  'chornaya-lamba': 'shop fuel', kaldahraun: 'mast shop fuel camp',
};
// n: how many points the map has got; an even number means that none lies in the middle
export function kindsOf(id, n) { const l = (SET[id] || '').split(' '), mid = n % 2; return Array.from({ length: n }, (_, i) => { const k = mid && !i ? l[0] : l[1 + ((i - mid) >> 1)]; return KINDS[k] ? k : ''; }); }
// what the menu says about a map before anybody has played it
export function told(id) { const l = (SET[id] || '').split(' ').filter(Boolean), n = (k) => KINDS[k].name.toLowerCase(), out = l.slice(1).map((k) => n(k) + 's'), all = out.length > 1 ? out.slice(0, -1).join(', ') + ' and ' + out.at(-1) : out[0]; return !l.length ? '' : KINDS[l[0]] ? `Victory points: a ${n(l[0])} in the middle, ${all} further out.` : `Victory points: ${all}.`; }
export const kinds = {
  // T: seconds since the last time
  tickKind(o, T) {
    const K = KINDS[o.kind], p = this.players[o.p]; if (!K || !p?.alive) { if (o.kind === 'camp') o.wait = 0; return; }
    if (o.kind === 'mast') { if ((o.wait = (o.wait || 0) - T) <= 0) { o.wait = 1; p.reveals.push({ x: o.x, z: o.z, r: K.r, until: this.time + 1.4 }); } return; }
    if (o.kind === 'shop') return this.near(o.x, o.z, K.r, (u) => { if (u.dead || u.inside || u.d.alt || u.hp >= u.mhp || u.p < 0 || this.players[u.p].team !== p.team || this.time - (u.lastHit ?? -99) < K.calm) return; u.hp = Math.min(u.mhp, u.hp + u.mhp * (u.d.cls === 'inf' ? K.men : K.rate) * T); u.fix = this.time; });
    if (o.kind !== 'camp') return; if (o.hot) return; /* nobody gets through while there is fighting */ o.wait = (o.wait || 0) + T; if (o.wait < K.every) return;
    const near = new Set(); this.near(o.x, o.z, K.r, (u) => { if (u.p === o.p && !u.dead && u.d.cls === 'inf') near.add(u.sq || -u.id); }); if (near.size >= K.most) { o.wait = K.every; return; } o.wait = 0;
    const c = this.freeNear(o.x + 6, o.z + 6, 'rifle'), l = this.addSquad('rifle', o.p, c.x, c.z); this.ev('unit', { e: l[0], p: o.p }); this.ev('fresh', { i: o.id, p: o.p, x: o.x, z: o.z });
  },
};
