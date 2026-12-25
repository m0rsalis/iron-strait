import './ui/style.css';
const q = new URLSearchParams(location.search);
// worn-paint texture for the panels
{ const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e4e4de'; x.fillRect(0, 0, 256, 256); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() > .6 ? '255,255,250' : '40,38,28'},${r() * .10})`; x.fillRect(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 2); } for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(30,28,20,${.08 + r() * .22})`; x.lineWidth = .6; x.beginPath(); const a = r() * 256, b = r() * 256; x.moveTo(a, b); x.lineTo(a + (r() - .5) * 50, b + (r() - .5) * 26); x.stroke(); } document.documentElement.style.setProperty('--wear', `url(${c.toDataURL()})`); }
const KEY = 'iron-strait', opt = { quality: 'high', sfx: .8, music: .5, voice: .8, pad: 'pan', edge: true, res: 'full', fps: q.has('fps'), ...JSON.parse(localStorage.getItem(KEY) || '{}'), save() { const { save, ...o } = opt; localStorage.setItem(KEY, JSON.stringify(o)); } }; if (q.has('fps')) opt.fps = true;
async function boot() {
  if (q.has('dev')) return (await import('./dev.js')).dev(q);
  const [{ Engine }, { Audio }, { Game }, { Menu }] = await Promise.all([import('./render/engine.js'), import('./audio/audio.js'), import('./game.js'), import('./ui/menu.js')]);
  const eng = new Engine(document.getElementById('view')), audio = new Audio(opt); let menu; const game = window.GAME = new Game(eng, audio, opt, () => show()); const show = () => { menu = new Menu(opt, (cfg) => { menu.remove(); game.start(cfg); }, audio); setTimeout(() => game.backdrop(), 900); }; show(); document.addEventListener('visibilitychange', () => { if (document.hidden && game.running && !game.paused && !game.ended) game.pauseMenu(); });
}
boot().catch((e) => { window.BOOT = e.stack; console.error(e); const p = document.createElement('p'); p.style.cssText = 'color:#eee;padding:30px;font:18px sans-serif'; p.textContent = 'Iron Strait could not start: ' + e.message; document.getElementById('ui').append(p); });
