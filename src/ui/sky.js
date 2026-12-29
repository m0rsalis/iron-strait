// Night and weather in words: the choice before a match, the warnings in it, and the line below the clock.
import { SIGHT, GO, LAMP } from '../sim/weather.js';

const pc = (v) => Math.round((1 - v) * 20) * 5, less = (v) => `${pc(v)}% less`;
export const SKY = [
  [true, 'On', `At night most units see ${less(SIGHT.night)}, Rangers and Spetsnaz as far as by day. A searchlight on a watchtower helps everybody near it. Sandstorms and blizzards blind and slow down both sides, and rain turns open ground to mud.`],
  [false, 'Off', 'The light stays as the map is, and everybody sees and drives as well at minute one as at minute forty.'],
];
// what is said when it comes and when it is over
export const SAID = {
  night: ['Night is falling. Most units will see less.', 'It is getting light.'], rain: ['Heavy rain ahead.', ''], mud: ['The ground is turning to mud. Roads are faster.', 'The ground is dry enough to drive on.'],
  snow: ['Blizzard coming. Everybody will see less and move slower.', 'The blizzard is over.'], sand: ['Sandstorm coming. It crosses the map as a wall of dust, and whoever is in it sees much less.', 'The sandstorm has passed.'],
};
const NAME = { night: 'Night', sand: 'Sandstorm', snow: 'Blizzard', rain: 'Heavy rain', mud: 'Mud' };
// the line below the clock, and what it means in numbers for whoever points at it. Empty when there is nothing to know
export function skyLine(air) {
  if (!air) return null; const on = Object.keys(NAME).filter((k) => air[k] > .5); if (!on.length) return null; const eye = Math.max(SIGHT.least, air.far * air.dark * (1 - (1 - SIGHT.sand) * air.sand)), go = (l) => (1 - (1 - GO.mud[l]) * air.mud) * (1 - (1 - GO.snow[l]) * air.snow) * (1 - (1 - GO.sand[l]) * air.sand), l = [];
  if (pc(eye)) l.push(`Units and buildings see ${less(eye)}${air.sand > .5 ? ' in the storm' : ''}.`); if (air.night > .5) l.push(`Rangers and Spetsnaz have night goggles. Within ${LAMP} metres of a watchtower everybody sees as by day. Whoever fires can be seen from afar.`); if (pc(air.far) || air.sand > .5) l.push('Radar sees through all of it.');
  const s = [['wheel', 'on wheels'], ['track', 'on tracks'], ['foot', 'on foot']].filter(([k]) => pc(go(k))).map(([k, n]) => `${n} ${pc(go(k))}%`); if (s.length) l.push(`Slower away from roads: ${s.join(', ')}.`); return { name: on.map((k, i) => (i ? NAME[k].toLowerCase() : NAME[k])).join(', '), tip: l };
}
