// Uniforms and shader snippets shared by every material: cloud shadows, fog of war, haze, weather.
import * as THREE from 'three';
import { HALF, N } from '../sim/map.js';
export const YAW = Math.PI / 4, PITCH = 42 * Math.PI / 180;
export const CAM_DIR = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH));
export const CAM_RIGHT = new THREE.Vector3(Math.cos(YAW), 0, -Math.sin(YAW));
export const CAM_UP = new THREE.Vector3().crossVectors(CAM_DIR, CAM_RIGHT).normalize();

export const G = {
  tMen: { value: null } /* bones of all soldiers, body.js */, uTime: { value: 0 }, uHalf: { get value() { return HALF; } }, uBias: { value: 0 }, uFow: { value: null }, uNoise: { value: null }, uCamo: { value: null }, uCloudT: { value: null }, uCloudR: { value: new THREE.Vector4(0, 0, 1, 0) } /* the shade of the clouds over the screen, see sky() in engine.js: from where, one over how wide, is it there */, uFowOn: { value: 1 },
  uHaze: { value: new THREE.Color(0x9fb2c4) }, uHazeAmt: { value: 0.0016 }, uFocus: { value: new THREE.Vector3() },
  uCloud: { value: 0.55 }, uWet: { value: 0 }, uGlow: { value: 1 }, uMist: { value: 0 }, tRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uReflH: { value: 0 }, uSnow: { value: 0 }, uStorm: { value: 0 } /* how hard it blows: sand or snow, 0 to 1 */, uTurf: { value: new THREE.Vector3(.105, .125, .040) } /* what grows on heaped earth */, uWind: { value: new THREE.Vector2(1, .35) },
  uSky: { value: null }, uFogK: { value: 1 } /* the eye opens in the dark: unknown ground must not start to shine */, uHeight: { value: null }, uGround: { value: null }, uMask: { value: null }, uSunDir: { value: new THREE.Vector3(.5, .6, -.4).normalize() }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  // 1 while the landscape is drawn into its kept tiles (plate.js), 0 for the live picture, -1 for the menu icons
  uPlate: { value: 0 }, uSh2: { value: null }, uSh2M: { value: new THREE.Matrix4() }, uSh2On: { value: 0 }, uGC: { value: new THREE.Vector2() },
  uLit: { value: null }, uLitB: { value: new THREE.Vector3() }, uLitN: { value: 0 }, // light of lamps and fires on smoke, see lit.js; how much more sky light it gets by night
  uSunDirW: { value: null }, uPush: { value: null }, uPushOn: { value: 0 } /* blasts and rotors on trees and grass, see push.js */, uWake: { value: null }, uSwell: { value: null }, uSwK: { value: 0 },
  uShS: { value: new THREE.Vector4(0, 0, 459, .08) }, uJit: { value: 0 }, uBnc: { value: new THREE.Color(0, 0, 0) }, uRim: { value: new THREE.Color(0, 0, 0) }, uKey: { value: 1 }, uAmbK: { value: 1 }, uSeaS: { value: .12 }, uMoon: { value: 1 }, uSeaN: { value: 0 }, // light that changes during a match, see sky.js
};

// Pictures in between hold brightness squeezed into 0..1, darks spread out: edges average the way the eye sees them and nothing sparkles.
export const ENC = /* glsl */`
#ifndef ENC_
#define ENC_
vec3 enc(vec3 c) { c = max(c, 0.); return sqrt(c / (1. + max(c.r, max(c.g, c.b)))); }
vec3 dec(vec3 e) { e *= e; return e / max(1. - max(e.r, max(e.g, e.b)), 2e-3); }
#endif
`;
// Smooth shadow edge without noise for things that move: a tent over four by four texels, skipped where nothing stands near.
const SMOOTH_SH = /* glsl */`
float smoothSh(sampler2D m, vec3 c, float bias) { if (c.x < .002 || c.y < .002 || c.x > .998 || c.y > .998 || c.z > 1.) return 1.; vec2 S = vec2(textureSize(m, 0)), p = c.xy * S; float z = c.z - bias;
  float a = step(z, textureLod(m, c.xy, 0.).r) + step(z, textureLod(m, (p + vec2(1.8, .9)) / S, 0.).r) + step(z, textureLod(m, (p + vec2(-.9, 1.8)) / S, 0.).r) + step(z, textureLod(m, (p + vec2(-1.8, -.9)) / S, 0.).r) + step(z, textureLod(m, (p + vec2(.9, -1.8)) / S, 0.).r); if (a > 4.5) return 1.; if (a < .5) return 0.;
  p -= .5; ivec2 b = ivec2(floor(p)) - 1; vec2 f = fract(p); vec4 wx = vec4(1. - f.x, 1., 1., f.x), wy = vec4(1. - f.y, 1., 1., f.y); float s = 0.; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += wx[x] * wy[y] * step(z, texelFetch(m, b + ivec2(x, y), 0).r); return s / 9.; }
`;
// the shade of clouds, also for vertex shaders. Needs uNoise, uWind, uTime and uCloud
// uHalf: half the width of the map in metres. Maps come in more than one size, and a compiled shader outlives a match
export const HALF_GLSL = '\n#ifndef HALF_\n#define HALF_\nuniform float uHalf; vec2 mapUv(vec2 p){ return (p + uHalf) / (uHalf * 2.); }\n#endif\n';
export const CLOUD_GLSL = HALF_GLSL + /* glsl */`
uniform sampler2D uCloudT; uniform vec4 uCloudR;
float cloudFresh(vec2 p){ vec2 q = p * .0021 + uWind * uTime * .0028; float n = texture2D(uNoise, q).r * .50 + texture2D(uNoise, q * 2.3 + .37).g * .30 + texture2D(uNoise, q * 5.1 + .71).b * .20; /* pools of sun a few dozen metres wide between darker ground */ return mix(1., smoothstep(.60, .44, n), uCloud); }
float cloudShadow(vec2 p){ return uCloudR.w > .5 ? texture2D(uCloudT, (p - uCloudR.xy) * uCloudR.z).r : cloudFresh(p); }
`;
export const COMMON = ENC + SMOOTH_SH + /* glsl */`
uniform float uPlate;
uniform float uTime, uGlow, uMist, uHazeAmt, uCloud, uWet, uSnow, uFowOn; uniform sampler2D uFow, uNoise, uCamo; uniform vec3 uHaze, uFocus, uTurf; uniform vec2 uWind; uniform float uFogK;
${CLOUD_GLSL}
uniform float uBias, uSh2On; uniform sampler2D uSh2; uniform mat4 uSh2M; uniform vec3 uSunDirW; uniform vec3 uBnc; uniform sampler2D uSky;
// how much of the sky a point can see: little under trees, between walls and in a gully, all of it above the roofs. See Terrain.sky.
float skyVis(vec3 p) { vec2 s = texture2D(uSky, mapUv(p.xz)).rg; float e = max(abs(p.x), abs(p.z)); return mix(mix(s.r, 1., clamp((p.y - (s.g * 48. - 10.)) / 13., 0., 1.)), 1., smoothstep(uHalf - 6., uHalf + 6., e)); }
/* the bank of cloud over land nobody has seen. It lies between us and the ground, so its pattern must not climb up trees and roofs: that would draw their outline into the dark. Billows drift at two speeds, and the side towards the light is paler. Returns its colour, and how dense it is there. No slopes are asked for: it is looked up inside branches */
vec2 below(vec3 p, float h){ return p.xz - vec2(${(CAM_DIR.x / CAM_DIR.y).toFixed(5)}, ${(CAM_DIR.z / CAM_DIR.y).toFixed(5)}) * h; }
float bank(vec2 q){ return textureLod(uNoise, q * .0058 + uTime * .0040, 0.).r * .62 + textureLod(uNoise, q * .0171 - vec2(.0052, -.0034) * uTime, 0.).g * .38; }
vec4 veil(vec3 p){ vec2 q = below(p, p.y); float d = bank(q), l = (d - bank(q + vec2(-9., -3.))) * 1.5, s = smoothstep(.12, .88, d); return vec4(mix(vec3(.0190, .0203, .0222), vec3(.0445, .0450, .0455), clamp(s * .8 + .1 + l, 0., 1.)) * uFogK, d); }
// h: how high it stands above the ground. Whatever stands in unseen land but in front of land we see is lost from the foot up, never cut out of the picture
vec2 seenAt(vec3 p, float h){ vec2 f = textureLod(uFow, mapUv(p.xz), 0.).rg; if (h > .35 && min(f.r, f.g) < .996) f = max(f, textureLod(uFow, mapUv(below(p, h)), 0.).rg * 1.45 - .45); /* a little darker than the land behind, or single leaves would float in the dark */ return f; }
vec3 fowMix(vec3 c, vec3 p, float h){ vec2 f = seenAt(p, h); if (min(f.r, f.g) > .996) return c;
    float l = dot(c, vec3(.3, .59, .11));
    /* ground seen before but not watched now: cooler and calmer, never black */ c = mix(mix(vec3(l), c, .58) * vec3(.66, .70, .76), c, smoothstep(.05, .95, f.r)); if (f.g > .996) return c; vec4 v = veil(p); return mix(v.rgb, c, smoothstep(.08, .8, f.g + (.5 - v.a) * .9 * (1. - f.g) * smoothstep(0., .3, f.g))); }
vec3 fowMix(vec3 c, vec3 p){ return fowMix(c, p, 0.); }
// Where the map ends: the land goes on, but darker and duller, and a faint broken line shows where units and buildings stop
vec3 rim(vec3 c, vec3 p){ vec2 q = abs(p.xz); float e = max(q.x, q.y) - uHalf + 4.; if (e < -.5) return c; float l = dot(c, vec3(.3, .59, .11)), s = q.x > q.y ? p.z : p.x; c = mix(c, mix(vec3(l), c, .74) * .58, smoothstep(-.3, 7., e)); return mix(c, vec3(1., .96, .86) * (l * 1.5 + .035), smoothstep(.34, .16, abs(e)) * smoothstep(.17, .20, abs(fract(s / 6.) - .5)) * .42); }
vec3 applyWorld(vec3 c, vec3 p){
  const float d = 310.; float fh = exp(-max(p.y, 0.) * .05);
  c = mix(c, uHaze, clamp((1. - exp(-d * uHazeAmt)) * (.55 + .45 * fh), 0., .7));
  // ground mist drifting in slow banks, thicker in the hollows
  if (uMist > .002) { float a = texture2D(uNoise, p.xz * .0045 + uWind * uTime * .0016).r, b = texture2D(uNoise, p.xz * .013 - uWind.yx * uTime * .0022).g; float m = smoothstep(.42, .72, a * .65 + b * .35) * exp(-max(p.y - 1., 0.) * .11); c = mix(c, uHaze * 1.05, m * uMist); }
  if (uFowOn > .5) c = rim(fowMix(c, p), p);
  return c; }
`;
// Sun shadows that start hard where an object touches the ground and soften with distance, as a real light source of some width
// makes them. First look for what stands in the way and how far off it is, then blur by that distance. Samples turn every frame and
// the resolve pass averages them. uShS: map units per metre (x, y), depth range in metres, blur per metre of distance.
{ const C = THREE.ShaderChunk, a = C.shadowmap_pars_fragment, i = a.lastIndexOf('float getShadow( sampler2D shadowMap'), q = a.slice(i).search(/#endif\s+#if NUM_SUN_LIGHT_SHADOWS/), j = i + q; if (i < 0 || q < 0) throw new Error('three.js changed its shadow code');
  // sample positions on a spiral disk, worked out once here; the shader only turns them
  const tap = (n, turn, f) => Array.from({ length: n }, (_, k) => { const r = Math.sqrt((k + .5) / n), t = k * 2.399963 + turn; return f(`vec2(${(Math.cos(t) * r).toFixed(5)}, ${(Math.sin(t) * r).toFixed(5)})`); }).join('\n      ');
  C.lights_fragment_begin = C.lights_fragment_begin.replace('( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. ) ? getShadow( directionalShadowMap');
  C.shadowmap_pars_fragment = a.slice(0, i) + /* glsl */`uniform vec4 uShS; uniform float uJit;
    float getShadow(sampler2D map, vec2 size, float inten, float bias, float radius, vec4 c) {
      c.xyz /= c.w; vec3 dx = dFdx(c.xyz), dy = dFdy(c.xyz); if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.; c.z += bias;
      #ifdef WORLD_FX
      if (uPlate < .5) return mix(1., smoothSh(map, c.xyz, 0.), inten);
      #endif
      // how the receiving surface itself tilts towards the light, so that a wide blur does not shade it with itself
      float det = dx.x * dy.y - dx.y * dy.x; vec2 sl = abs(det) > 1e-13 ? vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det * uShS.xy : vec2(0.); float l = length(sl) * uShS.z; if (l > 2.6) sl *= 2.6 / l;
      #ifdef FLAT_SHADOW
      sl *= 0.; // leaves have no surface to follow
      #endif
      /* from pass to pass the disk turns by the golden angle: whatever their number, the passes cover it evenly */ float ph = fract(fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) + .61803399 * uJit) * 6.2831853, R = clamp(uShS.w * 13., .4, 2.4), sum = 0., n = 0., cs = cos(ph), sn = sin(ph); mat2 T = mat2(cs, sn, -sn, cs) * R; vec2 o; float g;
      ${tap(5, 0, (v) => `o = T * ${v}; g = (c.z + dot(sl, o) - textureLod(map, c.xy + o * uShS.xy, 0.).r) * uShS.z; if (g > .10) { sum += g; n++; }`)}
      // all clear or all covered: the blur is never wider than the search, so only the edges need the second look
      if (n < .5) return 1.; if (n > 4.5) return 1. - inten; float w = clamp(sum / n * uShS.w, .05, R), s = 0.; float e = (.04 + w * .10) / uShS.z;
      T *= w / R;
      ${tap(7, 1.7, (v) => `o = T * ${v}; s += step(c.z + dot(sl, o) - e, textureLod(map, c.xy + o * uShS.xy, 0.).r);`)}
      return mix(1., s / 7., inten); }
  ` + a.slice(j); }
G.uSunDirW.value = G.uSunDir.value; // the same direction under a second name: some shaders declare the first one themselves
const VPARS = 'varying vec3 vWPos;\n';
const VPOS = `\n{ vec4 wp_ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n wp_ = instanceMatrix * wp_;\n#endif\n vWPos = (modelMatrix * wp_).xyz; }\n`;

// Cloud shadow is applied to the sun for every lit material.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef WORLD_FX\n directLight.color *= cloudSh; if (uSh2On > .5 && dot(geometryNormal, directLight.direction) > 0.) { vec4 s2 = uSh2M * vec4(vWPos + uSunDirW * .12, 1.); directLight.color *= smoothSh(uSh2, s2.xyz, .0004); }\n#endif\n');

let uid = 0;
// What is the same all over a map and never changes in a match is written into the shader as a plain number. As a uniform it kept every pixel carrying the streets, runways and dunes of other maps along
const fixed = (q, set) => { for (const [k, v] of Object.entries(set)) { const n = (x) => (+x).toFixed(4), is = new RegExp(`\\b${k}\\b`); if (!is.test(q)) continue; let t = 'float'; q = q.replace(/uniform (float|vec2) ([^;]*);/g, (a, ty, l) => { const w = l.split(',').map((x) => x.trim()); if (!w.includes(k)) return a; t = ty; const o = w.filter((x) => x !== k); return (o.length ? `uniform ${ty} ${o.join(', ')}; ` : '') + `const ${ty} ${k} = ${ty === 'float' ? n(v) : `vec2(${v.map(n).join(', ')})`};`; }); if (!q.includes(`const ${t} ${k} = `)) throw new Error('not a uniform: ' + k); } return q; };
export function patch(mat, o = {}) {
  mat.defines = { ...(mat.defines || {}), WORLD_FX: '' }; const key = 'w' + (o.key || uid++);
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, o.uniforms || {});
    s.vertexShader = VPARS + (o.vpars || '') + s.vertexShader;
    if (o.vnormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vnormal);
    if (o.vert) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vert);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', (o.project || '#include <project_vertex>') + (o.noWPos ? '' : VPOS));
    let f = s.fragmentShader; f = f.replace('#include <common>', '#include <common>\n' + VPARS + COMMON + (o.fpars || ''));
    f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float cloudSh = cloudShadow(vWPos.xz);\n');
    if (o.color) f = f.replace('#include <map_fragment>', o.color);
    if (o.rough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.rough);
    if (o.metal) f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + o.metal);
    if (o.normal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal);
    // specular antialiasing: where the final normal turns faster than the pixels can follow, widen the highlight instead of letting it sparkle
    f = f.replace('#include <lights_physical_fragment>', '{ vec3 nX = dFdx(normal), nY = dFdy(normal); float kv = min(.5 * (dot(nX, nX) + dot(nY, nY)), .32); float r2 = roughnessFactor * roughnessFactor; roughnessFactor = sqrt(sqrt(clamp(r2 * r2 + kv, 0., 1.))); }\n#include <lights_physical_fragment>');
    if (o.emissive) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emissive);
    // sunlit ground throws warm light up onto walls and undersides
    f = f.replace('#include <aomap_fragment>', '#ifdef STANDARD\n { vec3 wB = inverseTransformDirection(normal, viewMatrix); reflectedLight.indirectDiffuse += BRDF_Lambert(material.diffuseColor) * uBnc * (.5 - .5 * wB.y) * mix(.45, 1., cloudSh);\n float skV = skyVis(vWPos + wB * 1.2); reflectedLight.indirectDiffuse *= mix(vec3(skV), vec3(1.), skV) * mix(vec3(1.02, 1.04, .92), vec3(1.), skV); reflectedLight.indirectSpecular *= mix(.12, 1., skV); }\n#endif\n#include <aomap_fragment>');
    if (o.ao) f = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + o.ao);
    f = f.replace('#include <opaque_fragment>', (o.preout || '') + '\n#include <opaque_fragment>\n gl_FragColor.rgb = applyWorld(gl_FragColor.rgb, vWPos);\n' + (o.post || '') + (o.blend ? '' : `
#ifdef STANDARD
 // the kept landscape remembers how much of its light is sunlight, so that clouds and passing vehicles can still take it away
 if (uPlate > .5) gl_FragColor.a = clamp(dot(reflectedLight.directDiffuse + reflectedLight.directSpecular, vec3(.3, .59, .11)) / max(dot(outgoingLight, vec3(.3, .59, .11)), 1e-5), 0., .985);
#endif
`) + ' if (uPlate > -.5) gl_FragColor.rgb = enc(gl_FragColor.rgb);\n');
    s.fragmentShader = f; if (o.hook) o.hook(s); if (o.set) { s.fragmentShader = fixed(s.fragmentShader, o.set); s.vertexShader = fixed(s.vertexShader, o.set); }
  };
  mat.customProgramCacheKey = () => key; return mat;
}
// Depth material sharing the same vertex animation as its colour material.
export function depthPatch(o = {}) {
  const m = new THREE.MeshDepthMaterial({ side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, G, o.uniforms || {}); s.vertexShader = (o.vpars || '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vert || '')); if (o.project) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', o.project); if (o.frag) s.fragmentShader = (o.fpars || '') + s.fragmentShader.replace('#include <map_fragment>', o.frag); };
  m.customProgramCacheKey = () => 'd' + o.key; return m;
}

// The noise picture without its repeat. Laid out as it is it comes back every 16 or 90 metres, and from above every meadow, every thaw and every stony plain showed the same spots in rows.
// Here the ground is cut into three-cornered pieces whose corners each take another part of the picture; in between they flow into one another, and what the mixing takes from the contrast is given back.
// Needs uNoise. uv: as for a plain look-up; dx, dy: how uv changes from pixel to pixel (0 in a vertex shader)
export const FREE_GLSL = /* glsl */`
      vec2 deal_(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }
      vec4 freeNoise(vec2 uv, vec2 dx, vec2 dy) { vec2 q = mat2(1., 0., -.57735027, 1.15470054) * uv * 1.9, c = floor(q); vec3 b = vec3(fract(q), 0.); b.z = 1. - b.x - b.y; float s = step(0., -b.z), t = 2. * s - 1.; vec3 w = vec3(-b.z * t, s - b.y * t, s - b.x * t); w = pow(w, vec3(5.)); w = max(w / (w.x + w.y + w.z) - .03, 0.); w /= w.x + w.y + w.z; /* in most places one or two of the three count for nothing and need not be fetched. Taken off all of them first, so that none breaks off at an edge */
        vec4 m = textureLod(uNoise, vec2(.5), 8.), o = vec4(0.); if (w.x > 0.) o += (textureGrad(uNoise, uv + deal_(c + s), dx, dy) - m) * w.x; if (w.y > 0.) o += (textureGrad(uNoise, uv + deal_(c + vec2(s, 1. - s)), dx, dy) - m) * w.y; if (w.z > 0.) o += (textureGrad(uNoise, uv + deal_(c + vec2(1. - s, s)), dx, dy) - m) * w.z; return clamp(m + o / sqrt(dot(w, w)), 0., 1.); }
`;
// Where a thin cover of snow still lies, above 0 it does. It goes first from open ground in the sun, and lasts in hollows and on the strip a wood keeps in shade; some meadows are nearly white and others nearly bare.
// The ground asks with its slope, the grass asks the same way, or tufts would stand in rows on white ground. Needs FREE_GLSL, uMask, uHeight and uHalf
export const SNOW_GLSL = /* glsl */`
      float lies(vec2 p, vec4 a, vec4 b, vec4 c, float lean) { const vec2 S = vec2(-.87, .49); /* towards the sun, which stands there on every map with snow */
        vec2 m = (p + (b.rg - .5) * 7. + uHalf) / (uHalf * 2.), t = 1. / vec2(uHalf * 2.); float wood = max(textureLod(uMask, m + S * 5. * t, 0.).g, textureLod(uMask, m + S * 11. * t, 0.).g * .8);
        vec2 h = ((p + uHalf) * .5 + .5) / (uHalf + 1.), q = vec2(7. / (uHalf + 1.), 0.); float hollow = (textureLod(uHeight, h + q, 0.).r + textureLod(uHeight, h - q, 0.).r + textureLod(uHeight, h + q.yx, 0.).r + textureLod(uHeight, h - q.yx, 0.).r) * .25 - textureLod(uHeight, h, 0.).r;
        float far = textureLod(uNoise, p * .0031 + .13, 0.).g; return a.r * .34 + b.a * .30 + c.g * .22 + a.b * .14 + (far - .5) * mix(.20, .34, smoothstep(.45, .55, uSnow)) + smoothstep(.45, .55, uSnow) * .02 + wood * .10 - .005 + clamp(hollow * .10, -.07, .10) - lean * .55 - (.5 + (.5 - uSnow * 1.25) * .34); }
`;
export function makeNoiseTexture(size = 256) {
  // tileable multi-octave value noise in RGBA with different seeds
  const d = new Uint8Array(size * size * 4); const oct = (seed) => { const out = new Float32Array(size * size); let amp = 1, tot = 0; for (let p = 4; p <= 128; p *= 2) { const g = new Float32Array(p * p); let s = seed * 131 + p * 17 | 1; for (let i = 0; i < p * p; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; g[i] = ((s ^ s >>> 13) >>> 0) / 4294967296; } for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const fx = x / size * p, fy = y / size * p, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = g[j * p + i], b = g[j * p + (i + 1) % p], c = g[(j + 1) % p * p + i], e = g[(j + 1) % p * p + (i + 1) % p]; out[y * size + x] += amp * ((a + (b - a) * u) * (1 - v) + (c + (e - c) * u) * v); } tot += amp; amp *= .55; } return out.map((q) => q / tot); };
  for (let k = 0; k < 4; k++) { const o = oct(k + 3); let lo = 1, hi = 0; for (const q of o) { lo = Math.min(lo, q); hi = Math.max(hi, q); } for (let i = 0; i < o.length; i++) d[i * 4 + k] = (o[i] - lo) / (hi - lo) * 255; }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// Where the patches of camouflage lie: three fields of noise with a wandering edge, one in each colour, over 64 measures of cloth. Every pixel of every hull used to work this
// out with four looks into the noise. Beyond the edge the pattern turns back on itself, so there is no seam
export function camo(r, noise) {
  const t = new THREE.WebGLRenderTarget(1024, 1024, { type: 'UNSIGNED_INT_2_10_10_10_REV', internalFormat: 'RGB10_A2', depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping });
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { n: { value: noise } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D n; void main() { vec2 q = gl_FragCoord.xy / 16.; q += (textureLod(n, q * .9, 4.3).rg - .5) * .16; gl_FragColor = vec4((vec3(textureLod(n, q * .085 + .13, .8).r, textureLod(n, q.yx * .10 + .57, 1.).g, textureLod(n, q * .12 + .31, 1.3).b) - .1875) / .625, 1.); }' });
  const me = new THREE.Mesh(g, m), s = new THREE.Scene(), old = r.getRenderTarget(); me.frustumCulled = false; s.add(me); r.setRenderTarget(t); r.render(s, new THREE.Camera()); r.setRenderTarget(old); g.dispose(); m.dispose(); return t.texture;
}

// Fog-of-war texture, eased over time so edges glide instead of popping.
export class Fow {
  constructor() { this.cur = new Float32Array(N * N * 2); this.data = new Uint8Array(N * N * 2); this.tgt = new Float32Array(N * N * 2); this.tex = new THREE.DataTexture(this.data, N, N, THREE.RGFormat); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; G.uFow.value = this.tex; }
  target(vis, seen) { const t = this.tgt; for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { let a = 0, b = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = Math.min(N - 1, Math.max(0, z + j)) * N + Math.min(N - 1, Math.max(0, x + i)), w = i && j ? 1 : i || j ? 2 : 4; a += vis[k] * w; b += seen[k] * w; } const k = (z * N + x) * 2; t[k] = a / 16; t[k + 1] = b / 16; } }
  lift() { this.tgt.fill(1); } // no fog at all, on a map of whatever size
  update(dt, snap) { const f = snap ? 1 : 1 - Math.exp(-dt * 5), c = this.cur, t = this.tgt, d = this.data; for (let i = 0; i < c.length; i++) { c[i] += (t[i] - c[i]) * f; d[i] = c[i] * 255; } this.tex.needsUpdate = true; }
}
