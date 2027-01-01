// What a unit is for, as a small sign in the corner of its picture. A thing between four corner marks is what it hunts; without them it is what it is.
const MARKS = '<path d="M2 7V2h5M17 2h5v5M22 17v5h-5M7 22H2v-5" fill="none" stroke="currentColor" stroke-width="2.2"/>', line = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, fill = (d) => `<path d="${d}"/>`;
const MAN = fill('M12 4.6a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM8.6 10.6h6.8l.8 5.2h-2l-.4 4h-3.6l-.4-4h-2z'), TANK = fill('M5 13.6h14l-1.6 4H6.6zM8 9h5.4l1 3.6H7.2zM13.8 9.6H20v1.7h-5.8z'), PLANE = fill('M12 4l1.5 5.6 6.1 3.6v1.9l-6.1-1.6-.5 3.7 2.2 1.6v1.4L12 19.4l-3.2.8v-1.4l2.2-1.6-.5-3.7-6.1 1.6v-1.9l6.1-3.6z'), SHIP = fill('M4.6 14h14.8l-2 4.4H7zM9 9.4h5.4V13H9zM11 6h1.8v3H11z');
// key: [what it says, colour, sign]
export const ROLES = {
  inf:   ['Infantry', '#e6d9a8', fill('M9.4 2.6a2.9 2.9 0 110 5.8 2.9 2.9 0 010-5.8zM5.6 9.6h7.6l1 6h-2.2l-.5 5.8H7.4l-.5-5.8H4.6z') + line('M16.4 21.4L19 4.4', 2.2)],
  ai:    ['Anti-infantry', '#ffb24a', MARKS + MAN],
  at:    ['Anti-tank', '#ff7d5c', MARKS + TANK],
  aa:    ['Anti-air', '#86c5f4', MARKS + PLANE],
  as:    ['Anti-ship', '#7fdcc8', MARKS + SHIP],
  tank:  ['Tank', '#ff7d5c', fill('M2 14.4h19l-2.4 5.2H4.4zM6 7.4h7.4l1.6 5.6H4.8zM14 8.4h9v2.3h-8.4z')],
  heavy: ['Heavy tank', '#ff7d5c', fill('M2 16h19l-2.4 5.2H4.4zM6 9h7.4l1.6 5.6H4.8zM14 10h9v2.3h-8.4z') + fill('M7.4 1.6l1 2 2.2.3-1.6 1.6.4 2.2-2-1-2 1 .4-2.2L4.2 3.9l2.2-.3zM15 1.6l1 2 2.2.3-1.6 1.6.4 2.2-2-1-2 1 .4-2.2-1.6-1.6 2.2-.3z')],
  mix:   ['Fights everything on the ground', '#ffb24a', fill('M2 15.6h13.4l-1.8 4.4H3.8zM4.8 10h5.6l1 4.4H4zM11 10.8h6v1.8h-5.6z') + fill('M19.4 9.2a2 2 0 110 4 2 2 0 010-4zM17 14h4.8l.6 6h-6z')],
  art:   ['Artillery', '#e4a5f0', line('M3 20C5 9 11 4.6 18 8.4', 2.4) + fill('M20.6 14.6l-6-1.2 3.4-6.4z') + fill('M13 18h9v3h-9z')],
  rkt:   ['Rocket artillery', '#e4a5f0', line('M3 13L11 5M7 17l8-8M11 21l8-8', 2.6) + fill('M13.4 2.6l-.8 4.4-3.6-3.6zM17.4 6.6l-.8 4.4-3.6-3.6zM21.4 10.6l-.8 4.4-3.6-3.6z')],
  fire:  ['Incendiary', '#ff9a3c', fill('M12.6 1.6c.6 4.4 6.4 6.6 6.4 13a7 7 0 01-14 0c0-3 1.6-4.8 3-6.4.2 2 .8 3 1.8 3.6-.4-4 .8-7.6 2.8-10.2z')],
  msl:   ['Ballistic missile', '#e4a5f0', fill('M12 1.4c2.2 2.4 3.2 5 3.2 8.2v5.8l3 3.4v2.4l-4-1.6h-4.4l-4 1.6v-2.4l3-3.4V9.6c0-3.2 1-5.8 3.2-8.2z')],
  abm:   ['Against ballistic missiles', '#86c5f4', MARKS + fill('M12 4.4c1.5 1.6 2.1 3.4 2.1 5.6v4l2.3 2.6v1.8l-3-1.2h-2.8l-3 1.2v-1.8L9.9 14v-4c0-2.2.6-4 2.1-5.6z')],
  bomb:  ['Bomber', '#e4a5f0', fill('M8 1.8h8l-1.8 4.4c2.6 1.6 3.6 4 3.6 7 0 4-2.4 7-5.8 9-3.4-2-5.8-5-5.8-9 0-3 1-5.4 3.6-7z')],
  spy:   ['Scout', '#d8e2b0', '<path d="M12 5c5 0 8.6 4 10.4 7-1.8 3-5.4 7-10.4 7S3.4 15 1.6 12C3.4 9 7 5 12 5zm0 3a4 4 0 100 8 4 4 0 000-8z" fill-rule="evenodd"/><circle cx="12" cy="12" r="2"/>'],
  snipe: ['Special forces', '#ffb24a', '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/>' + line('M12 2v6M12 16v6M2 12h6M16 12h6', 2.2)],
  med:   ['Treats the wounded', '#f1f0e6', fill('M8.6 2h6.8v6.6H22v6.8h-6.6V22H8.6v-6.6H2V8.6h6.6z')],
  fix:   ['Builds and repairs', '#b6e07a', fill('M21.4 6.4l-3.6 3.6-3.2-.6-.6-3.2 3.6-3.6a6 6 0 00-7.4 7.8L2.6 18a2.4 2.4 0 003.4 3.4l7.6-7.6a6 6 0 007.8-7.4z')],
  move:  ['Transport', '#b6e07a', fill('M2 12h20v8H2z') + line('M12 2v6', 2.6) + fill('M7.6 6h8.8L12 10.6z')],
  haul:  ['Supplies', '#b6e07a', '<path d="M3 5h18v15H3zM5.4 9.6v8h13.2v-8z" fill-rule="evenodd"/>' + fill('M9 11.4h6v2.4H9z')],
  hq:    ['Command post', '#b6e07a', fill('M5 2h2.4v20H5zM8.4 3h12l-3.4 4.4 3.4 4.4h-12z')],
  esc:   ['Escort: aircraft and submarines', '#86c5f4', fill('M12 1.8l8.6 3v6.6c0 5-3.4 8.6-8.6 10.8-5.2-2.2-8.6-5.8-8.6-10.8V4.8z')],
  wall:  ['Cover and obstacles', '#c8c9b8', fill('M2 19.6h20v2.2H2zM3.4 18L7 8l3.6 10zM13.4 18L17 8l3.6 10z')],
  mine:  ['Mines', '#c8c9b8', fill('M12 6.4a6 6 0 110 12 6 6 0 010-12z') + line('M12 2.6v3M12 19v3M2.6 12.4h3M18.4 12.4h3M5.4 5.8l2.2 2.2M16.4 16.8l2.2 2.2M18.6 5.8l-2.2 2.2M7.6 16.8l-2.2 2.2', 2.2)],
};
export const ROLE = {
  rifle: 'inf', mgun: 'ai', at: 'at', aa: 'aa', eng: 'fix', mortar: 'art', flame: 'fire', spec: 'snipe',
  truck: 'haul', jeep: 'spy', apc: 'move', ifv: 'mix', tank: 'tank', td: 'at', spaa: 'aa', arty: 'art', mlrs: 'rkt', heavy: 'heavy', arv: 'fix', tos: 'fire', dana: 'art', ikv: 'at', sav57: 'aa', nm116: 'tank', leo1: 'tank', scud: 'msl', mlay: 'mine', fixer: 'fix', ambu: 'med', mcv: 'hq',
  heli: 'at', harrier: 'mix', hoplite: 'ai', lift: 'move', fighter: 'aa', cas: 'at', bomber: 'bomb', stealth: 'bomb',
  boat: 'as', rhib: 'move', lander: 'move', frigate: 'esc', sub: 'as', sweep: 'mine', cruiser: 'art',
  bunker: 'ai', tower: 'spy', atgun: 'at', sam: 'aa', abm: 'abm', howpit: 'art', vulcan: 'mix', gunfort: 'at', dome: 'at', redoubt: 'art', border: 'ai', apron: 'move', trench: 'wall', tankpit: 'wall', teeth: 'wall', bags: 'wall', wall: 'wall', wire: 'wall', traps: 'wall', mines: 'mine', seamines: 'mine',
};
// the same sign as a picture, to be drawn on the canvas over the map
const PICS = {};
export const sign = (type) => { const r = ROLES[ROLE[type]]; if (!r) return null; if (!PICS[type]) { const i = PICS[type] = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="-3 -3 30 30" style="color:${r[1]}" fill="currentColor">${r[2]}</svg>`); } return PICS[type].complete ? PICS[type] : null; };
export const badge = (type) => { const r = ROLES[ROLE[type]]; return r ? `<svg class="role" viewBox="-3 -3 30 30" style="color:${r[1]}" fill="currentColor" aria-label="${r[0]}">${r[2]}</svg>` : ''; };
