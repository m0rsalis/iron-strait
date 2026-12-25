import * as THREE from 'three';
import { again, grab } from '../net.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { setReal } from './real.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const GROUND = ['forrest_ground_01', 'brown_mud_leaves_01', 'forest_ground_04', 'rock_face_03', 'coast_sand_01', 'brown_mud_03', 'brown_mud_rocks_01', 'asphalt_02', 'concrete_floor_worn_001', 'snow_02'];
export const SURF = ['green_metal_rust', 'metal_plate', 'concrete_wall_008', 'corrugated_iron_02', 'worn_corrugated_iron', 'red_brick_03', 'painted_plaster_wall', 'clay_roof_tiles_02', 'grey_roof_tiles_02', 'weathered_planks', 'rusty_painted_metal', 'concrete_panels', 'concrete_floor_worn_001'];

const img = (u) => grab(u, 'blob').then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }));
function pixels(bm, s) { const c = new OffscreenCanvas(s, s), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, s, s); return x.getImageData(0, 0, s, s).data; }

function mkArray(d, s, n, srgb) { const t = new THREE.DataArrayTexture(d, s, s, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
// skins of the detailed models: colour sheets, and half-size sheets with relief + roughness
async function skins(tick) {
  const [j, bin] = await Promise.all([grab('models/real.json', 'json'), grab('models/real.bin', 'arrayBuffer')]); const n = j.sheets, s = SKIN.res, h = s / 2, A = new Uint8Array(s * s * 4 * n), B = new Uint8Array(h * h * 4 * n); let q = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (q < n) { const l = q++; const [c, m] = await Promise.all([img(`models/skins/s${l}c.webp`), img(`models/skins/s${l}n.webp`)]); A.set(pixels(c, s), l * s * s * 4); B.set(pixels(m, h), l * h * h * 4); c.close(); m.close(); } })); tick();
  setReal(j.models, bin); return { a: mkArray(A, s, n, true), n: mkArray(B, h, n, false) };
}
export const SKIN = { res: 1024 };
async function arrays(list, s, tick, normalise0, relief) {
  const A = new Uint8Array(s * s * 4 * list.length), B = new Uint8Array(s * s * 4 * list.length), avg = [];
  await Promise.all(list.map(async (n, l) => {
    const [d, no, ar, hi] = (await Promise.all(['diff', 'nor', 'arm', ...(relief ? ['disp'] : [])].map((k) => img(`tex/${n}_${k}.jpg`)))).map((b) => pixels(b, s));
    // measured height, stretched so every surface uses the full range
    let hm = 0, hs = 0; if (hi) { for (let i = 0; i < hi.length; i += 16) hm += hi[i]; hm /= hi.length / 16; for (let i = 0; i < hi.length; i += 16) hs += (hi[i] - hm) ** 2; hs = Math.sqrt(hs / (hi.length / 16)); }
    const o = l * s * s * 4; let r = 0, g = 0, b = 0; for (let i = 0; i < s * s * 4; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const m = s * s; r /= m; g /= m; b /= m; avg[l] = [r / 255, g / 255, b / 255];
    const L = (r + g + b) / 3; const grey = normalise0 && l === 0;
    for (let i = 0; i < s * s * 4; i += 4) {
      const y = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; if (grey) { const q = Math.min(255, 188 * (y / L)); A[o + i] = A[o + i + 1] = A[o + i + 2] = q; } else { A[o + i] = d[i]; A[o + i + 1] = d[i + 1]; A[o + i + 2] = d[i + 2]; } A[o + i + 3] = Math.max(0, Math.min(255, 128 + (hi ? (hi[i] - hm) / hs * 46 : (y - L) * 1.6)));
      B[o + i] = no[i]; B[o + i + 1] = 255 - no[i + 1]; B[o + i + 2] = ar[i + 1]; B[o + i + 3] = ar[i];
    } tick();
  }));
  const mk = (d, srgb) => mkArray(d, s, list.length, srgb);
  return { a: mk(A, true), n: mk(B, false), avg };
}
async function trees() {
  const [a, n, m, j] = await Promise.all([img('tex/trees_a.png'), img('tex/trees_n.png'), img('tex/trees_m.png'), grab('tex/trees.json', 'json')]); const W = a.width, H = a.height;
  const get = (b) => { const c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); return x.getImageData(0, 0, W, H).data; }; const da = get(a), dn = get(n), dm = get(m), A = new Uint8Array(da), Nn = new Uint8Array(dn); const Sn = new Uint8Array(W * H * 2); for (let i = 0; i < W * H; i++) { A[i * 4 + 3] = dm[i * 4]; Sn[i * 2] = dm[i * 4 + 1]; Sn[i * 2 + 1] = dm[i * 4 + 2]; }
  // tight outline of every sprite in 6 rows, so tree quads do not waste fill on empty texels
  const R = 7, hull = []; const tw = W / j.cols, th = H / j.rows; for (let v = 0; v < 8; v++) { const x0 = (v % j.cols) * tw, y0 = Math.floor(v / j.cols) * th, band = []; for (let b = 0; b < R - 1; b++) { let lo = tw, hi = 0; for (let y = Math.floor(th * (1 - (b + 1) / (R - 1))); y < Math.floor(th * (1 - b / (R - 1))); y += 2) for (let x = 0; x < tw; x += 2) if (dm[((y0 + y) * W + x0 + x) * 4] > 60) { if (x < lo) lo = x; if (x > hi) hi = x; } band.push(hi < lo ? [0, 0] : [Math.max(-.5, (lo - 8) / tw - .5), Math.min(.5, (hi + 8) / tw - .5)]); } for (let r = 0; r < R; r++) { const a = band[Math.max(0, r - 1)], c = band[Math.min(R - 2, r)]; hull.push(new THREE.Vector2(Math.min(a[0], c[0]), Math.max(a[1], c[1]))); } }
  // mip chain that preserves alpha coverage so distant canopies do not thin out
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const sn = mk(Sn, false); sn.format = THREE.RGFormat; return { a: mk(A, true), n: mk(Nn, false), s: sn, meta: j, hull };
}
// textures and models are the same for every map, only the sky differs
let shared = null;
export async function loadAssets(theme, progress) {
  const s = shared ||= loadShared(progress).catch((e) => { shared = null; throw e; }); const [a, hdr] = await Promise.all([s, loadSky(theme)]); progress(1); return { ...a, rocks: a.rocks.map((r) => ({ ...r, geo: r.geo.clone() })), hdr };
}
async function loadShared(progress) {
  let done = 0; const total = GROUND.length + SURF.length + 4; const tick = () => progress(++done / total);
  const gl = new GLTFLoader(); const glb = (n) => again(() => gl.loadAsync(`models/${n}.glb`)).then((g) => { const out = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) { const ge = o.geometry.clone().applyMatrix4(o.matrixWorld); out.push({ geo: ge, mat: o.material, name: o.name }); } }); return out; });
  const sheet = (n) => img(`fx/${n}.webp`).then((b) => { const t = new THREE.Texture(b); t.flipY = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; });
  const [boom, ground, surf, tree, rocks, crate, barrel, barrier, skin] = await Promise.all([Promise.all(['boom_a_l', 'boom_a_d', 'boom_b_l', 'boom_b_d'].map(sheet)), arrays(GROUND, 1024, tick, false, true), arrays(SURF, 1024, tick, true), trees().then((t) => (tick(), t)), glb('rock_moss_set_01'), glb('wooden_military_crate'), glb('Barrel_01').then((t) => (tick(), t)), glb('concrete_road_barrier'), skins(tick)]); const gt = new THREE.Texture(await img('tex/grass.png')); gt.flipY = false; gt.minFilter = THREE.LinearMipmapLinearFilter; gt.anisotropy = 8; gt.needsUpdate = true; tick();
  return { grass: gt, boom, skins: skin, ground, surf, tree, rocks, crate, barrel, barrier };
}
export async function loadSky(theme) {
  const t = await again(() => new HDRLoader().setDataType(THREE.FloatType).loadAsync(`tex/sky_${theme}.hdr`)); t.mapping = THREE.EquirectangularReflectionMapping;
  const d = t.image.data; for (let i = 0; i < d.length; i += 4) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; for (let k = 0; k < 3; k++) d[i + k] = Math.min(12, l + (d[i + k] - l) * .5); } // the sun itself is a real light; half the colour keeps wet mud from turning blue
  return t;
}
