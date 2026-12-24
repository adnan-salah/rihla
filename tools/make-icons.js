// Draws the app icon (a lit lantern on the indigo night) at the sizes phones ask for: `node tools/make-icons.js`.
// Written by hand so that no image library or outside artwork is needed.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const BG = [0x1b, 0x1f, 0x4b], GLOW = [0x5a, 0x4a, 0x55], LAMP = [0xf5, 0xb5, 0x44];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function png(size) {
  const rows = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / size; // 0 at the centre, 0.5 at the edge
    const edge = (at) => Math.min(1, Math.max(0, (at - r) * size / 2 + 0.5)); // soft one-pixel edge
    const c = mix(mix(BG, GLOW, edge(0.33)), LAMP, edge(0.25)); // stays inside the "safe zone" for round icon masks
    rows.set(c, y * (size * 3 + 1) + 1 + x * 3);
  }
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
mkdirSync('icons', { recursive: true });
for (const size of [180, 192, 512]) writeFileSync(`icons/icon-${size}.png`, png(size));
console.log('Wrote icons/icon-180.png, icon-192.png and icon-512.png');
