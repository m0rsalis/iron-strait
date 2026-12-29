// The jukebox of the menu: every piece of music with its length. A click plays it, the next one on the list follows, and it goes on when the page is left.
import { el } from './hud.js';
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const btn = (cls, t, f) => { const b = el('button', cls); b.type = 'button'; b.textContent = t; b.onclick = f; return b; };
// what is playing, on one line that keeps itself up to date for as long as it is on the page. The names are those of the jukebox
export const tune = (audio, say) => { const e = el('span', 'tune'), draw = () => { const s = audio.music?.sleeve(); e.textContent = say(s); }; let seen = false; const iv = setInterval(() => { if (e.isConnected) { seen = true; draw(); } else if (seen) clearInterval(iv); }, 500); draw(); return e; };
export const playing = (s) => s ? `Now playing: ${s.title}, ${mmss(s.at)} of ${mmss(s.sec)}${s.before ? `. Before it: ${s.before}` : ''}` : 'No music is playing';
export const jukebox = (audio, o) => {
  const M = audio.music, d = el('div', 'juke'), list = el('div', 'tunes'), deck = el('div', 'deck'), name = el('b'), keys = el('div'), bar = el('input'), time = el('span'), l = el('label'), vol = el('input'); d.style.display = 'contents'; if (!M) { d.append(el('p', 'hint', 'This browser cannot play the music.')); return d; }
  let drag = false; const play = (n) => { M.box(n).then(draw); draw(); }, main = btn('key on', '', () => { const s = M.now(); if (!s) play(M.next(1)); else if (s.held) M.go(); else M.hold(); draw(); });
  keys.append(btn('key', 'Back', () => { const s = M.now(); play(s && s.at > 4 ? s.n : M.next(-1)); }), main, btn('key', 'Next', () => play(M.next(1)))); // the first seconds go back to the piece before, later ones to the start of this one
  bar.type = vol.type = 'range'; bar.min = vol.min = 0; bar.max = 1; bar.step = .001; bar.setAttribute('aria-label', 'Place in the piece'); bar.oninput = () => { drag = true; draw(); }; bar.onchange = () => { const s = M.now(); drag = false; if (s) M.box(s.n, Math.round(bar.value * M.index.tracks[s.n].bars)); };
  vol.max = 1; vol.step = .05; vol.value = o.music; vol.oninput = () => { o.music = +vol.value; o.save(); audio.apply(); }; l.append('Music volume', vol); deck.append(name, keys, bar, time, l); d.append(deck, list);
  const draw = () => { const s = M.now(), T = s && M.index?.tracks[s.n]; name.textContent = T ? T.title : 'Nothing is playing'; main.textContent = s && !s.held ? 'Pause' : 'Play'; bar.disabled = !T; const at = T ? (drag ? bar.value * s.sec : s.at) : 0; if (T && !drag) bar.value = s.at / s.sec; time.textContent = T ? `${mmss(at)} / ${mmss(s.sec)}` : ''; for (const b of list.children) b.classList.toggle('on', b.n === s?.n); };
  const fill = () => { list.replaceChildren(...Object.entries(M.index.tracks).map(([n, t], i) => { const b = btn('', '', () => { audio.click(); play(n); }), k = el('i'), q = el('span'); k.textContent = i + 1; q.textContent = mmss(t.sec); b.append(k, t.title, q); b.n = n; return b; })); draw(); };
  const iv = setInterval(() => { if (!d.isConnected) { if (seen) clearInterval(iv); return; } seen = true; if (M.index && !list.firstChild) fill(); draw(); }, 250); let seen = false; if (M.index) fill(); else draw(); return d;
};
