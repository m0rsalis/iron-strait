// Pictures of the whole maps for the menu (public/maps/<n>.jpg): the landscape as the game draws it, without a base on it. The camera has no perspective, so
// the views simply lie side by side. To be run inside the page of the game (?m=<number of the map>&to=<where to send the picture>), once for every map; again
// when the shape of a map changes. Where a point of the map lies in the picture: see spot() in src/ui/bigmap.js.
const G = window.GAME, qs = new URLSearchParams(location.search), m = +(qs.get('m') || 0), PX = 2, gap = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
const HALF = 288; G.opt.sky = 'still';
await G.start({ map: m, credits: 0, seed: 5, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' + i, start: i })) }); G.running = false; G.hud?.dispose?.(); const e = G.eng, w = G.world, c = e.r.domElement, gl = e.r.getContext(), px = new Uint8Array(4);
for (const u of w.units.slice()) { w.kill(u, null); } for (const b of w.blds.slice()) if (b.p >= 0) { e.ents.kept?.delete(b.id); b.shown = false; w.ents.delete(b.id); } w.units.length = 0; w.blds = w.blds.filter((b) => b.p < 0); w.events.length = 0;
const M = e.cam.matrixWorld.elements, R = { x: M[0], z: M[2] }, U = { x: M[4], y: M[5], z: M[6] }; /* from the camera itself: loading its module a second time would patch the shaders twice */
const X = HALF * Math.SQRT2, Y = X * Math.hypot(U.x, U.z), o = new OffscreenCanvas(Math.round(X * 2 * PX), Math.round(Y * 2 * PX)), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#000'; x.fillRect(0, 0, o.width, o.height);
const settle = async () => { for (let i = 0; i < 240; i++) { e.q.passes = 4; e.render(1 / 60, 1, -1); if (i % 6 === 5) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); await gap(); } if (i > 14 && !e.plate.did && !e.plate.group) break; } e.render(1 / 60, 1, -1); /* the browser empties the canvas in every pause */ };
e.look2(0, 0, true); await settle(); const T = e.cam.top - e.cam.bottom, W = e.cam.right - e.cam.left, nx = Math.ceil(2 * X / (W * .94)), ny = Math.ceil(2 * Y / (T * .94)); let n = 0;
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
  const a = -X + (i + .5) * 2 * X / nx, b = -Y + (j + .5) * 2 * Y / ny; if (Math.max(0, Math.abs(a) - W / 2) / X + Math.max(0, Math.abs(b) - T / 2) / Y > 1) continue;
  // the point on the ground in the middle of this view
  const s = Math.hypot(U.x, U.z), fx = R.x * a + U.x / s * (b / s), fz = R.z * a + U.z / s * (b / s); e.tf.set(fx, 0, fz); e.focus.set(fx, 0, fz); e.aim = () => {}; await settle(); const q = e.cam, h = new OffscreenCanvas(c.width >> 1, c.height >> 1), hx = h.getContext('2d'); hx.imageSmoothingQuality = 'high'; hx.drawImage(c, 0, 0, h.width, h.height); x.drawImage(h, (q.left + X) * PX, (Y - q.top) * PX, W * PX, T * PX); n++;
}
await fetch((qs.get('to') || 'http://127.0.0.1:5199/') + 'map' + m + '.jpg', { method: 'POST', body: await o.convertToBlob({ type: 'image/jpeg', quality: .95 }) }); return JSON.stringify({ map: w.map.def.name, size: [o.width, o.height], views: n, errs: G.errs });
