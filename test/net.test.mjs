import test from 'node:test'; import assert from 'node:assert/strict'; import { again, grab } from '../src/net.js';
test('a load that fails twice still succeeds', async () => { let n = 0; assert.equal(await again(async () => { if (++n < 3) throw new Error('x'); return 'ok'; }, 3, 1), 'ok'); assert.equal(n, 3); });
test('a load that keeps failing reports the error after three tries', async () => { let n = 0; await assert.rejects(again(async () => { n++; throw new Error('gone'); }, 3, 1), /gone/); assert.equal(n, 3); });
test('a missing file is an error, not an empty asset', async () => { const f = globalThis.fetch; globalThis.fetch = async () => ({ ok: false, status: 404 }); try { await assert.rejects(grab('a.bin', 'arrayBuffer'), /a\.bin 404/); } finally { globalThis.fetch = f; } });
