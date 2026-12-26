// The picture of a player. The browser sends nothing but the colours of 128 by 128 dots, and the file others get is made from them here. So no file from
// outside is ever opened or passed on, and nothing that hides in one, such as the place a photo was taken, gets this far.
import zlib from 'node:zlib';
export const SIDE = 128, SIZE = SIDE * SIDE * 3;
// zlib.crc32 only came with Node 20.15
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), crc = zlib.crc32 || ((b) => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; });
const part = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
export function png(rgb) {
  if (rgb.length !== SIZE) throw new Error('not a picture'); const W = SIDE * 3, out = Buffer.alloc((W + 1) * SIDE), head = Buffer.alloc(13); head.writeUInt32BE(SIDE); head.writeUInt32BE(SIDE, 4); head[8] = 8; head[9] = 2; /* eight bits each of red, green and blue */
  // every row as the difference to its neighbours, the way that leaves least of it
  const line = Buffer.alloc(W); for (let y = 0; y < SIDE; y++) { let best = Infinity; for (let f = 0; f < 5; f++) { let sum = 0; for (let x = 0; x < W; x++) { const i = y * W + x, a = x > 2 ? rgb[i - 3] : 0, b = y ? rgb[i - W] : 0, c = x > 2 && y ? rgb[i - W - 3] : 0; let p = 0; if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = a + b >> 1; else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } const v = line[x] = rgb[i] - p & 255; sum += v < 128 ? v : 256 - v; } if (sum < best) { best = sum; out[y * (W + 1)] = f; line.copy(out, y * (W + 1) + 1); } } }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(out, { level: 9 })), part('IEND', Buffer.alloc(0))]);
}
