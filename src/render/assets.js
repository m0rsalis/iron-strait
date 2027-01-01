import * as THREE from 'three';

import { again, grab } from '../net.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { setReal, addReal } from './real.js'; import { KINDS } from './sheet.js'; import { pack } from './shell.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ground photographed from a drone: one tile really covers 15 to 30 metres, so stones, ruts and tussocks have their true size
export const GROUND = ['aerial_grass_rock', 'coast_sand_rocks_02', 'coast_land_rocks_01', 'marble_cliff_05', 'aerial_beach_01', 'dirt_aerial_02', 'aerial_ground_rock', 'rocks_ground_09', 'concrete_floor_damaged_01', 'snow_02'];
export const NORTH = ['weathered_planks', 'marble_cliff_05']; // what the buildings of the North add to it, with tiles of its own
export const SURF = ['green_metal_rust', 'metal_plate', 'concrete_wall_008', 'corrugated_iron_02', 'worn_corrugated_iron', 'red_brick_03', 'painted_plaster_wall', 'clay_roof_tiles_02', 'grey_roof_tiles_02', 'weathered_planks', 'rusty_painted_metal', 'concrete_panels', 'concrete_floor_worn_001'];

const img = (u) => grab(u, 'blob').then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }));
function pixels(bm, s) { const c = new OffscreenCanvas(s, s), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, s, s); return x.getImageData(0, 0, s, s).data; }

function mkArray(d, s, n, srgb) { const t = new THREE.DataArrayTexture(d, s, s, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
// skins of the detailed models. Colour sheets: rgb + ambient shade. Relief sheets: normal xy, roughness, and worn edges (above half) or gaps (below half)
// The sheets of one layer: h*.webp of vehicles and men, b*.webp the shade of buildings, s*.webp the older ones
async function layer(A, B, l, s, kind, k) {
  const at = l * s * s * 4, url = `models/skins/${kind}${k}`;
  if (kind[0] === 'b') { const m = await img(url + '.webp'), d = pixels(m, s * 2), w = s * 8; for (let y = 0, o = at; y < s; y++) for (let x = 0; x < s; x++, o += 4) { const i = y * w + x * 4, k = i + s * w; A[o + 3] = d[i]; B[o + 3] = d[i + s * 4]; B[o + 1] = d[k]; B[o] = d[k + s * 4]; } m.close(); return; }
  if (kind[0] === 'h') { const [c, m, d] = await Promise.all(['c', 'n', 'm'].map((k) => img(url + k + '.webp'))), pc = pixels(c, s), pn = pixels(m, s), pd = pixels(d, s); for (let i = 0; i < pc.length; i += 4) { pc[i + 3] = pd[i]; pn[i + 3] = pd[i + 1]; } A.set(pc, at); B.set(pn, at); c.close(); m.close(); d.close(); return; }
  const [c, m] = await Promise.all([img(url + 'c.webp'), img(url + 'n.webp')]); A.set(pixels(c, s), at); B.set(pixels(m, s), at); c.close(); m.close();
}
const six = async (jobs) => { let q = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (q < jobs.length) await jobs[q++](); })); }, all = (l) => Promise.all(l.map((n) => grab('models/' + n, n.endsWith('json') ? 'json' : 'arrayBuffer'))), each = (n, f) => Array.from({ length: n }, (_, i) => () => f(i));
async function skins(tick, bj) {
  const [bb, j, bin, hj, hb] = await all(['bld.bin', 'real.json', 'real.bin', 'hero.json', 'hero.bin']), n0 = j.sheets, n1 = n0 + hj.sheets, n = n1 + bj.sheets, s = SKIN.res, A = new Uint8Array(s * s * 4 * n), B = new Uint8Array(s * s * 4 * n);
  await six([...each(n0, (i) => layer(A, B, i, s, 's', i)), ...each(hj.sheets, (i) => layer(A, B, n0 + i, s, 'h', i)), ...each(bj.sheets, (i) => layer(A, B, n1 + i, s, 'b', i))]); tick();
  setReal(j.models, bin, hj.models, hb, n0, bj.models, bb, n1, SURF.length); return { a: mkArray(A, s, n, true), n: mkArray(B, s, n, false), layers: n };
}
// What only the North has: 50 sheets and 10 MB of shapes that most matches never show. So it comes with the first match that has such an army, and goes behind everything else
let third = null;
export const loadNorth = (as, surf = as.surfs) => third ||= (async () => {
  const K = as.skins, s = SKIN.res, [hj, hb, bj, bb] = await all(['hero_n.json', 'hero_n.bin', 'bld_n.json', 'bld_n.bin']), n0 = K.layers, n1 = n0 + hj.sheets, n = n1 + bj.sheets, A = new Uint8Array(s * s * 4 * n), B = new Uint8Array(s * s * 4 * n); A.set(K.a.image.data); B.set(K.n.image.data);
  await six([...each(hj.sheets, (i) => layer(A, B, n0 + i, s, 'hn', i)), ...each(bj.sheets, (i) => layer(A, B, n1 + i, s, 'bn', i))]); addReal(hj, hb, bj, bb, n0, n1, surf); K.a.dispose(); K.n.dispose(); Object.assign(K, { a: mkArray(A, s, n, true), n: mkArray(B, s, n, false), layers: n });
})().catch((e) => { third = null; throw e; });
export const SKIN = { res: 512 }; // half of the files: from the camera's one distance the two look the same, and this takes a quarter of the memory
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
async function trees(k = 'trees') {
  const [a, n, m, z, j] = await Promise.all([...['a', 'n', 'm', 'd'].map((c) => img(`tex/${k}_${c}.webp`)), grab(`tex/${k}.json`, 'json')]); const W = a.width, H = a.height;
  const get = (b) => { const c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); return x.getImageData(0, 0, W, H).data; }; const da = get(a), dn = get(n), dm = get(m), dz = get(z), A = new Uint8Array(da), Nn = new Uint8Array(dn); const Sn = new Uint8Array(W * H * 2); for (let i = 0; i < W * H; i++) { A[i * 4 + 3] = dm[i * 4]; Nn[i * 4 + 3] = dz[i * 4]; /* how far each leaf stands before or behind the trunk */ Sn[i * 2] = dm[i * 4 + 1]; Sn[i * 2 + 1] = dm[i * 4 + 2]; }
  // tight outline of every sprite in 6 rows, so tree quads do not waste fill on empty texels
  const R = 7, hull = []; const tw = W / j.cols, th = H / j.rows; for (let v = 0; v < j.v.length; v++) { const x0 = (v % j.cols) * tw, y0 = Math.floor(v / j.cols) * th, band = []; for (let b = 0; b < R - 1; b++) { let lo = tw, hi = 0; for (let y = Math.floor(th * (1 - (b + 1) / (R - 1))); y < Math.floor(th * (1 - b / (R - 1))); y += 2) for (let x = 0; x < tw; x += 2) if (dm[((y0 + y) * W + x0 + x) * 4] > 60) { if (x < lo) lo = x; if (x > hi) hi = x; } band.push(hi < lo ? [0, 0] : [Math.max(-.5, (lo - 8) / tw - .5), Math.min(.5, (hi + 8) / tw - .5)]); } for (let r = 0; r < R; r++) { const a = band[Math.max(0, r - 1)], c = band[Math.min(R - 2, r)]; hull.push(new THREE.Vector2(Math.min(a[0], c[0]), Math.max(a[1], c[1]))); } }
  // mip chain that preserves alpha coverage so distant canopies do not thin out
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const sn = mk(Sn, false); sn.format = THREE.RGFormat; return { a: mk(A, true), n: mk(Nn, false), s: sn, meta: j, hull };
}
// textures and models are the same for every map, only the sky differs
let shared = null, palms = null; const ARID = new Set(['desert', 'dust', 'steppe']); // they share a sheet of plants: thorn, acacia, dry grass
export async function unpack(r, as, half) { const b = as.boom; if (!b.sim) { b.sim = await pack(r, b.files, half, () => new Promise((ok) => setTimeout(ok, 0))); b.files = null; } return as; }
export async function loadAssets(theme, progress) {
  const s = shared ||= loadShared(progress).catch((e) => { shared = null; throw e; }); const own = ARID.has(theme) ? (palms ||= trees('palms').catch((e) => { palms = null; throw e; })) : null; const [a, hdr, tree] = await Promise.all([s, loadSky(theme), own]); progress(1); return { ...a, tree: tree || a.tree, rocks: a.rocks.map((r) => ({ ...r, geo: r.geo.clone() })), hdr };
}
async function loadShared(progress) {
  const bj = await grab('models/bld.json', 'json'), surfs = [...SURF, ...new Set([...bj.tex, ...NORTH])]; let done = 0; const total = GROUND.length + surfs.length + 4; const tick = () => progress(++done / total);
  const gl = new GLTFLoader(); const glb = (n) => again(() => gl.loadAsync(`models/${n}.glb`)).then((g) => { const out = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) { const ge = o.geometry.clone().applyMatrix4(o.matrixWorld); out.push({ geo: ge, mat: o.material, name: o.name }); } }); return out; });
  const sheet = (n) => img(`fx/${n}.webp`).then((b) => { const t = new THREE.Texture(b); t.flipY = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; });
  // the simulated blasts are only fetched here; shell.js unpacks them one by one
  const files = Promise.all(Object.keys(KINDS).map(async (k) => [k, await Promise.all(['a', 'b'].map((p) => grab(`fx/${k}_${p}.jpg`, 'blob')))])).then((l) => (tick(), Object.fromEntries(l)));
  const [boom, ground, surf, tree, rocks, skin] = await Promise.all([Promise.all(['boom_a_l', 'boom_a_d', 'boom_b_l', 'boom_b_d'].map(sheet)), arrays(GROUND, 1536, tick, false, true), arrays(surfs, 512, tick, true) /* a tile covers 1 to 6 m, so this is still over 100 texels a metre */, trees().then((t) => (tick(), t)), glb('rock_moss_set_01'), skins(tick, bj)]); boom.files = await files; const gt = new THREE.Texture(await img('tex/grass.png')); gt.flipY = false; gt.minFilter = THREE.LinearMipmapLinearFilter; gt.anisotropy = 2; gt.needsUpdate = true; tick();
  return { grass: gt, boom, skins: skin, ground, surf, surfs, tree, rocks };
}
export async function loadSky(theme) {
  const t = await again(() => new HDRLoader().setDataType(THREE.FloatType).loadAsync(`tex/sky_${theme === 'clear' || theme === 'harvest' || ARID.has(theme) || theme === 'alps' ? 'summer' : theme === 'night' || theme === 'evening' ? 'dusk' : theme === 'firstsnow' || theme === 'slush' ? 'winter' : theme}.hdr`)); t.mapping = THREE.EquirectangularReflectionMapping; if (theme === 'rain') { /* lead-grey, not blue: wet roofs show whatever colour the sky has */ const d = t.image.data; for (let i = 0; i < d.length; i += 4) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; d[i] += (l * 1.0 - d[i]) * .72; d[i + 1] += (l - d[i + 1]) * .72; d[i + 2] += (l * 1.05 - d[i + 2]) * .72; } }
  const d = t.image.data; for (let i = 0; i < d.length; i += 4) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; for (let k = 0; k < 3; k++) d[i + k] = Math.min(12, l + (d[i + k] - l) * .5); } // the sun itself is a real light; half the colour keeps wet mud from turning blue
  return t;
}
