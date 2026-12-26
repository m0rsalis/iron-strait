// Build-menu pictures are rendered from the real game models with the real materials.
import { lens } from '../render/slim.js';
import * as THREE from 'three';
import { model } from '../render/models.js';
import { G, CAM_DIR } from '../render/globals.js';
import { COLORS, UNITS } from '../sim/data.js';
const W = 176, H = 136;
export function renderIcons(eng, types, fac, color) {
  const r = eng.r, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, W / H, 1, 300), keep = {}; sc.onBeforeRender = lens; for (const [k, v] of Object.entries({ uFowOn: 0, uHazeAmt: 0, uCloud: 0, uSnow: 0, uWet: .25, uMist: 0, uGlow: .5, uPlate: -1, uSh2On: 0, uBias: 0 })) { keep[k] = G[k].value; G[k].value = v; }
  sc.environment = eng.env.texture; sc.environmentIntensity = .75; sc.background = new THREE.Color(0x3a4038); const sun = new THREE.DirectionalLight(0xfff0da, 5); sun.position.set(-6, 8, 7); const rim = new THREE.DirectionalLight(0xa8c4e0, 2); rim.position.set(6, 3, -8); sc.add(sun, rim);
  const old = { s: r.getSize(new THREE.Vector2()), pr: r.getPixelRatio(), tm: r.toneMapping, ex: r.toneMappingExposure, sh: r.shadowMap.enabled }; r.setPixelRatio(1); r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.5; const tc = new THREE.Color(COLORS[color]), out = {}, junk = [];
  for (const t of types) {
    const m = model(t, fac), g = new THREE.Group(), box = new THREE.Box3(); const mats = eng.ents.mats[fac];
    for (const p of m.parts) { const ge = p.geo.clone(), n = ge.attributes.position.count, d = new Float32Array(n * 4), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { d[i * 4 + 1] = m.isB || m.bb ? 1 : 0; c[i * 3] = tc.r; c[i * 3 + 1] = tc.g; c[i * 3 + 2] = tc.b; } ge.setAttribute('aData', new THREE.BufferAttribute(d, 4)); ge.setAttribute('aTeam', new THREE.BufferAttribute(c, 3)); if (m.inf) { ge.setAttribute('aAnim', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 === 2 ? 1 : 0)), 4)); if (!ge.attributes.aBone) ge.setAttribute('aBone', new THREE.BufferAttribute(new Float32Array(n), 1)); } if (p.load) continue; const me = new THREE.Mesh(ge, m.inf ? mats.i : m.isB || m.bb ? mats.b : mats.u); me.frustumCulled = false; if (p.pivot) me.position.set(...p.pivot); if (p.spin === 'tur') me.rotation.y = m.isB ? .5 : -.15; g.add(me); ge.computeBoundingBox(); box.union(ge.boundingBox.clone().translate(me.position)); junk.push(ge); }
    const sea = UNITS[t]?.cls === 'ship'; g.rotation.y = m.isB ? 0 : m.inf ? .5 : sea ? 1.05 : .1; sc.add(g); const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()); if (t === 'heli' || t === 'lift') { s.x *= .55; s.z *= .72; } if (sea) { s.x *= .5; s.z *= .80; s.y *= .6; } const rad = Math.max(Math.hypot(s.x, s.z) * .5, s.y * .9) * (m.inf ? .74 : .82); c.applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y); if (m.inf) c.y += s.y * .12;
    const dir = CAM_DIR.clone(); dir.y *= m.isB ? .85 : .6; dir.normalize(); cam.position.copy(c).addScaledVector(dir, rad / Math.sin(10 * Math.PI / 180) * .92); cam.lookAt(c); r.setRenderTarget(null); r.clear(); r.render(sc, cam); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.drawImage(r.domElement, 0, 0, W, H); out[t] = `url(${cv.toDataURL('image/jpeg', .86)})`; sc.remove(g);
  }
  junk.forEach((g) => g.dispose()); for (const k in keep) G[k].value = keep[k]; r.toneMapping = old.tm; r.toneMappingExposure = old.ex; r.setPixelRatio(old.pr); r.setSize(old.s.x, old.s.y, false); eng.resize(); return out;
}
export const POWER_SVG = { recon: '<path d="M3 13l18-7-7 13-3-5zM11 14l10-8"/>', strike: '<path d="M12 2l2 8 8 5v2l-8-2-1 5 2 2h-6l2-2-1-5-8 2v-2l8-5z"/>', para: '<path d="M3 11a9 8 0 0118 0zM3 11l9 9 9-9M9 11l3 9 3-9"/>', missile: '<path d="M12 2c3 3 3 7 3 13H9c0-6 0-10 3-13zM9 11l-4 5v3l4-2M15 11l4 5v3l-4-2M10 18v4M14 18v4"/>' };
