import './ui/style.css';
const q = new URLSearchParams(location.search);
// worn-paint texture for the panels
{ const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e4e4de'; x.fillRect(0, 0, 256, 256); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() > .6 ? '255,255,250' : '40,38,28'},${r() * .10})`; x.fillRect(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 2); } for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(30,28,20,${.08 + r() * .22})`; x.lineWidth = .6; x.beginPath(); const a = r() * 256, b = r() * 256; x.moveTo(a, b); x.lineTo(a + (r() - .5) * 50, b + (r() - .5) * 26); x.stroke(); } document.documentElement.style.setProperty('--wear', `url(${c.toDataURL()})`); }
const KEY = 'iron-strait', opt = { quality: 'high', sfx: .8, music: .5, voice: .8, edge: true, res: 'full', fps: q.has('fps'), ...JSON.parse(localStorage.getItem(KEY) || '{}'), save() { const { save, ...o } = opt; localStorage.setItem(KEY, JSON.stringify(o)); } }; if (q.has('fps')) opt.fps = true;
async function boot() {
  if (q.has('dev')) return (await import('./dev.js')).dev(q);
  const [{ Engine }, { Audio }, { Game, frame }, { Menu, prepare }, { Lobby }, { Online }] = await Promise.all([import('./render/engine.js'), import('./audio/audio.js'), import('./game.js'), import('./ui/menu.js'), import('./ui/lobby.js'), import('./online.js')]);
  const eng = new Engine(document.getElementById('view')), audio = new Audio(opt); let menu, lobby; const net = new Online(); const game = window.GAME = new Game(eng, audio, opt, () => show());
  // the title screen stays up until everything behind the menu is ready, so that the menu answers from its first moment
  const T = document.getElementById('title'), bar = T.querySelector('i'), say = T.querySelector('p'), P = (k, t) => { bar.style.transform = `translateX(${k * 100 - 100}%)`; if (t) say.textContent = t; };
  const show = async () => { P(0, 'Loading'); T.className = 'on'; await frame(); await prepare((k) => P(k * .1, 'Drawing the maps'), frame); await game.backdrop((k, t) => P(.1 + k * .9, t)); menu = new Menu(opt, (cfg) => { menu.remove(); game.start(cfg); }, audio, () => together()); if (net.token) together(); await frame(); T.className = ''; };
  // multiplayer: the lobby lies over the menu; the server says when a match begins
  const together = () => { if (lobby || game.running) return; menu.el.hidden = true; lobby = new Lobby(net, opt, audio, () => { lobby = null; menu.el.hidden = false; }); }, play = (cfg, pid) => { lobby?.remove(); lobby = null; menu?.remove(); game.start({ ...cfg, pid, net }); };
  Object.assign(net.on, { go: play, again: play, chat: (m) => { if (game.running && game.net) game.ready(m); else lobby?.said(m); }, pause: (m) => game.ready(m), who: (m) => game.ready(m), room: () => lobby?.draw(), state: () => lobby?.draw(), err: (s) => { if (lobby) lobby.err(s); else game.hud?.msg(s, 'bad'); },
    desync: (n) => { if (n > 3) { game.hud?.msg('This computer keeps falling out of step.', 'bad'); return game.leave(); } game.hud?.msg('Out of step with the server. Loading the match again.', 'bad'); setTimeout(() => net.resync(), 300); }, lost: () => { if (!game.net) return; game.stop(); game.net = null; show().then(() => { together(); lobby?.err('The match is over or the server was restarted.'); }); } });
  setInterval(() => game.pump(), 200); await show();
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.running && game.net) audio.quiet(); else if (document.hidden && game.running && !game.paused && !game.ended) game.pauseMenu(); });
}
boot().catch((e) => { window.BOOT = e.stack; console.error(e); const p = document.createElement('p'); p.style.cssText = 'color:#eee;padding:30px;font:18px sans-serif'; p.textContent = 'Iron Strait could not start: ' + e.message; document.getElementById('ui').append(p); });
