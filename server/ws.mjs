// The server's end of a WebSocket (RFC 6455), text messages only, with strict limits: anybody on the network may be at the other end.
import { createHash } from 'node:crypto';
const MAX = 32768, GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', text = new TextDecoder('utf-8', { fatal: true });
export function accept(req, sock, head) {
  const key = req.headers['sec-websocket-key']; if (req.method !== 'GET' || (req.headers.upgrade || '').toLowerCase() !== 'websocket' || req.headers['sec-websocket-version'] !== '13' || !/^[A-Za-z0-9+/]{22}==$/.test(key || '')) { sock.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); return null; }
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + GUID).digest('base64')}\r\n\r\n`); sock.setNoDelay(true); sock.setTimeout(0); const c = new Conn(sock); if (head?.length) queueMicrotask(() => c.take(head)); return c;
}
class Conn {
  constructor(sock) { this.s = sock; this.buf = Buffer.alloc(0); this.parts = null; this.size = 0; this.open = true; this.alive = true; this.ctl = 30; this.at = Date.now(); this.onmessage = this.onclose = () => {}; sock.on('data', (d) => this.take(d)); sock.on('error', () => this.end()); sock.on('end', () => this.end()); sock.on('close', () => this.end()); this.beat = setInterval(() => { if (!this.alive) return this.end(); this.alive = false; this.frame(9, Buffer.alloc(0)); }, 12000); this.beat.unref?.(); }
  frame(op, d) { if (!this.open || this.s.destroyed) return; const n = d.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.alloc(10); if (n >= 65536) { h[0] = 128 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); } this.s.write(Buffer.concat([h, d])); if (this.s.writableLength > 8e6) this.end(); /* does not listen any more */ }
  send(o) { this.frame(1, Buffer.from(typeof o === 'string' ? o : JSON.stringify(o))); }
  close(code = 1000, why = '') { if (!this.open) return; const b = Buffer.alloc(2 + Buffer.byteLength(why)); b.writeUInt16BE(code); b.write(why, 2); this.frame(8, b); this.s.end(); this.end(true); }
  end(soft) { if (!this.open) return; this.open = false; clearInterval(this.beat); if (soft) setTimeout(() => this.s.destroy(), 1000).unref?.(); else this.s.destroy(); this.onclose(); }
  // pings and the like cost the other end nothing but are work here: thirty at once and one a second are plenty, a browser sends one in twelve seconds
  spare() { const n = Date.now(); this.ctl = Math.min(30, this.ctl + (n - this.at) / 1000); this.at = n; return --this.ctl >= 0; }
  take(d) {
    if (!this.open) return; this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    while (this.open && this.buf.length >= 2) {
      const b = this.buf, fin = b[0] & 128, op = b[0] & 15; let n = b[1] & 127, p = 2; if (b[0] & 112 || !(b[1] & 128)) return this.close(1002); if (op > 7 && (n > 125 || !fin)) return this.close(1002);
      if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); p = 4; } else if (n === 127) return this.close(1009); if (n + this.size > MAX) return this.close(1009); if (b.length < p + 4 + n) return;
      const m = b.subarray(p, p + 4), x = Buffer.from(b.subarray(p + 4, p + 4 + n)); for (let i = 0; i < n; i++) x[i] ^= m[i & 3]; this.buf = b.subarray(p + 4 + n);
      if (op === 8) return this.close(1000); if (op > 8 && !this.spare()) return this.close(1008); if (op === 9) { this.frame(10, x); continue; } if (op === 10) { this.alive = true; continue; } if (op === 2) return this.close(1003); if (op > 2 || op === 1 && this.parts || op === 0 && !this.parts) return this.close(1002);
      (this.parts ||= []).push(x); this.size += n; if (this.parts.length > 64) return this.close(1009); if (!fin) continue; const all = this.parts.length > 1 ? Buffer.concat(this.parts) : x; this.parts = null; this.size = 0; this.alive = true; let s; try { s = text.decode(all); } catch { return this.close(1007); } this.onmessage(s);
    }
  }
}
