// Build-menu pictures are rendered from the real game models with the real materials.
import { PORTRAIT } from '../render/body.js';
import { lens } from '../render/slim.js';
import * as THREE from 'three';
import { model } from '../render/models.js';
import { G, CAM_DIR } from '../render/globals.js';
import { UNITS, BUILDINGS, sideOf } from '../sim/data.js';
const W = 176, H = 136, BG = [22, 25, 18];
// One look for all of them: the same brightness whatever the paint, colours held back towards the olive of the panel, and a soft light behind the thing
export function grade(d, w = W, h = H) {
  const b0 = [d[0], d[1], d[2]], is = (i) => Math.abs(d[i] - b0[0]) + Math.abs(d[i + 1] - b0[1]) + Math.abs(d[i + 2] - b0[2]) > 12; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (is(i)) { s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; n++; }
  const k = n ? Math.max(.6, Math.min(1.7, 98 / (s / n))) : 1;
  for (let i = 0; i < d.length; i += 4) { const p = i / 4, x = (p % w) / w - .5, y = (p / w | 0) / h - .46, q = Math.max(0, 1 - Math.hypot(x, y * .9) * 1.7), back = 1 + q * q * 1.7; if (!is(i)) { for (let c = 0; c < 3; c++) d[i + c] = BG[c] * back; continue; }
    const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, (l * [1.03, 1, .86][c] * .5 + d[i + c] * .5) * k); }
  return d;
}
export function renderIcons(eng, types, fac) {
  const r = eng.r, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, W / H, 1, 300), keep = {}; sc.onBeforeRender = lens; for (const [k, v] of Object.entries({ uFowOn: 0, uHazeAmt: 0, uCloud: 0, uSnow: 0, uWet: .25, uMist: 0, uGlow: .5, uPlate: -1, uSh2On: 0, uBias: 0 })) { keep[k] = G[k].value; G[k].value = v; }
  sc.environment = eng.env.texture; sc.environmentIntensity = .75; sc.background = new THREE.Color(0x1d211a); const sun = new THREE.DirectionalLight(0xfff0da, 5); sun.position.set(-6, 8, 7); const rim = new THREE.DirectionalLight(0xa8c4e0, 2); rim.position.set(6, 3, -8); sc.add(sun, rim);
  const old = { s: r.getSize(new THREE.Vector2()), pr: r.getPixelRatio(), tm: r.toneMapping, ex: r.toneMappingExposure, sh: r.shadowMap.enabled }; r.setPixelRatio(1); r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.5; const tc = new THREE.Color(0x808080) /* grey is nobody's colour: the paint of the owner is left off, see own() in kit.js */, out = {}, junk = [];
  for (const t of types) {
    const m = model(t, BUILDINGS[t]?.neutral ? fac & 1 : fac), g = new THREE.Group(), box = new THREE.Box3(); const mats = eng.ents.mats[fac] || eng.ents.mats[sideOf(fac)];
    const only = m.parts.some((p) => p.shape === 4) ? 2 : 0; for (const p of m.parts) { if (p.spin === 'rig' || p.shape >= 0 && p.shape !== only) continue; /* of what is built in a line, one straight piece */ const ge = p.geo.clone(), n = ge.attributes.position.count, d = new Float32Array(n * 4), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { d[i * 4 + 1] = m.isB || m.bb ? 1 : 0; c[i * 3] = tc.r; c[i * 3 + 1] = tc.g; c[i * 3 + 2] = tc.b; } ge.setAttribute('aData', new THREE.BufferAttribute(d, 4)); ge.setAttribute('aTeam', new THREE.BufferAttribute(c, 3)); if (m.inf) { ge.setAttribute('aAnim', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 || p !== m.parts[0] ? 0 : PORTRAIT(m.hold))), 4)); if (!ge.attributes.aBone) ge.setAttribute('aBone', new THREE.BufferAttribute(new Float32Array(n), 1)); } if (p.load) continue; const me = new THREE.Mesh(ge, m.inf ? mats.i : m.isB || m.bb ? mats.b : mats.u); me.frustumCulled = false; if (p.pivot) me.position.set(...p.pivot); if (p.spin === 'tur') me.rotation.y = m.isB ? .5 : -.15; g.add(me); ge.computeBoundingBox(); box.union(ge.boundingBox.clone().translate(me.position)); junk.push(ge); } if (m.inf && !m.parts[1]) box.set(new THREE.Vector3(-.40, .62, -.2), new THREE.Vector3(.40, 1.86, .3)); /* the shape at rest says nothing about how he stands */
    const sea = UNITS[t]?.cls === 'ship'; g.rotation.y = m.isB ? 0 : m.inf ? .5 : sea ? 1.05 : .1; sc.add(g); const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()); if (t === 'heli' || t === 'lift' || t === 'hoplite') { s.x *= .55; s.z *= .72; } if (sea) { s.x *= .5; s.z *= .80; s.y *= .6; } const rad = Math.max(Math.hypot(s.x, s.z) * .5, s.y * .9) * (m.inf ? .74 : .82); c.applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y); if (m.inf) c.y += s.y * .12;
    const dir = CAM_DIR.clone(); dir.y *= m.isB ? .85 : .6; dir.normalize(); cam.position.copy(c).addScaledVector(dir, rad / Math.sin(10 * Math.PI / 180) * .92); cam.lookAt(c); r.setRenderTarget(null); r.clear(); r.render(sc, cam); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.drawImage(r.domElement, 0, 0, W, H); const im = x.getImageData(0, 0, W, H); grade(im.data); x.putImageData(im, 0, 0); out[t] = `url(${cv.toDataURL('image/jpeg', .86)})`; sc.remove(g);
  }
  junk.forEach((g) => g.dispose()); for (const k in keep) G[k].value = keep[k]; r.toneMapping = old.tm; r.toneMappingExposure = old.ex; r.setPixelRatio(old.pr); r.setSize(old.s.x, old.s.y, false); eng.resize(); return out;
}
export const POWER_SVG = { guard: '<path d="M3 11l9-7 9 7M5.500 10v10h13V10M9 20v-5a3 3 0 016 0v5M12 9.500v.01"/>', echelon: '<path d="M3 17h9v-4h-2l-1-2H5l-1 2H3zM8 11l5-2M3 20h9M15 5l6 7-6 7M12 5l4 4.500"/>', recon: '<path d="M3 13l18-7-7 13-3-5zM11 14l10-8"/>', para: '<path d="M3 11a9 8 0 0118 0zM3 11l9 9 9-9M9 11l3 9 3-9"/>', missile: '<path d="M12 2c3 3 3 7 3 13H9c0-6 0-10 3-13zM9 11l-4 5v3l4-2M15 11l4 5v3l-4-2M10 18v4M14 18v4"/>' };
