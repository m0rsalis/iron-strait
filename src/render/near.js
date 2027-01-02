// Where could the shadow of something that moves fall at all? Every pixel of the landscape used to look seven times into the shadow map of the vehicles, and nearly
// everywhere there was nothing to be found. So the map is first boiled down to blocks of 16 by 16, each of which keeps the highest thing in it and in the blocks around
// it, as far as anybody looks sideways. One look at a block then says that the sun gets through. Only where that is certain: the shadows themselves stay as they were.
import * as THREE from 'three'; import { tri } from './plate.js';
const B = 16, VERT = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', REACH = 1.68, MORE = 4; // texels to a block; how far softSh in plate.js looks, in metres; and smoothSh in globals.js, in texels
export const NEAR_GLSL = /* glsl */`uniform highp sampler2D uNear; bool clearSky(vec3 c) { return c.x > 0. && c.y > 0. && c.x < 1. && c.y < 1. && c.z - .0004 <= texelFetch(uNear, ivec2(c.xy * vec2(textureSize(uNear, 0))), 0).r; }\n`;
export class Near {
  constructor(w, h) {
    const T = (k) => new THREE.WebGLRenderTarget(Math.ceil(w / k), Math.ceil(h / k), { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.FloatType, format: THREE.RedFormat }), M = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VERT, uniforms: { t: { value: null }, ...u }, fragmentShader: 'precision highp float; uniform highp sampler2D t;' + (u ? 'uniform ivec2 n;' : '') + `void main(){ ivec2 p = ivec2(gl_FragCoord.xy), e = textureSize(t, 0) - 1; float d = 1.; ${f} gl_FragColor = vec4(d, 0., 0., 1.); }` });
    this.a = T(4); this.b = T(B); this.c = T(B); this.four = M('for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) d = min(d, texelFetch(t, min(p * 4 + ivec2(x, y), e), 0).r);'); this.wide = M('for (int y = -n.y; y <= n.y; y++) for (int x = -n.x; x <= n.x; x++) d = min(d, texelFetch(t, clamp(p + ivec2(x, y), ivec2(0), e), 0).r);', { n: { value: new THREE.Vector2(2, 2) } });
    this.q = tri(); this.sc = new THREE.Scene(); this.sc.add(this.q); this.oc = new THREE.Camera(); this.w = w; this.h = h;
  }
  // map: the depths as the sun sees them. s: see uShBS, its x and y say what part of the map a metre is
  draw(r, map, s) {
    const go = (m, t, to) => { m.uniforms.t.value = t; this.q.material = m; r.setRenderTarget(to); r.render(this.sc, this.oc); }; this.wide.uniforms.n.value.set(Math.ceil((REACH * s.x * this.w + MORE) / B), Math.ceil((REACH * s.y * this.h + MORE) / B));
    go(this.four, map, this.a); go(this.four, this.a.texture, this.b); go(this.wide, this.b.texture, this.c); return this.c.texture;
  }
  dispose() { for (const o of [this.a, this.b, this.c, this.four, this.wide, this.q.geometry]) o.dispose(); }
}
