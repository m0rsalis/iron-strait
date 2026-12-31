// Shrinks the pictures that the review page shows. usage: node prep.mjs SHOTS IMG   (sharp comes from tools/models: run npm install there first)
import { createRequire } from 'node:module'; import fs from 'node:fs';
const sharp = createRequire(new URL('../models/', import.meta.url))('sharp'), [SHOTS, IMG] = process.argv.slice(2), page = fs.readFileSync(new URL('index.html', import.meta.url), 'utf8');
const names = new Set([...[...page.matchAll(/\['(\w+_pair_\w+)'/g)], ...page.matchAll(/img\/(\w+)\.jpg/g)].map((m) => m[1])); fs.mkdirSync(IMG, { recursive: true });
for (const n of names) await sharp(`${SHOTS}/${n}.jpg`).resize(n.includes('pair') ? 1400 : 2200).jpeg({ quality: 84, mozjpeg: true }).toFile(`${IMG}/${n}.jpg`);
console.log(names.size, 'pictures');
