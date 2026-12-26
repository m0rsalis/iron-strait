import { defineConfig } from 'vite';
import { simver } from './server/simver.mjs';
// while developing, the page server also runs the multiplayer matches, as tools/serve.mjs does for the built game
const play = { name: 'play', async configureServer(s) { const at = './server/play.mjs', { Play } = await import(new URL(at, import.meta.url).href), p = new Play(); s.httpServer?.on('upgrade', (q, k, h) => { if (q.url !== '/play') return; let ok = false; try { ok = new URL(q.headers.origin).host === q.headers.host && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host); } catch { /* no origin */ } if (ok) p.upgrade(q, k, h); else k.destroy(); }); s.httpServer?.on('close', () => p.stop()); } };
export default defineConfig({ base: './', plugins: [play], define: { __SIM__: JSON.stringify(simver()) }, server: { port: 5185, strictPort: true }, build: { target: 'es2022', chunkSizeWarningLimit: 1500 } });
