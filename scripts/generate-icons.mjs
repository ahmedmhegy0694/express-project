// Generates the PWA app icons with zero dependencies (Node's zlib only).
// Design: dark rounded background + a green "activity ring" + a downward
// chevron — signalling fitness progress / weight trending down.
import zlib from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '..', 'client', 'public', 'icons');
mkdirSync(OUT, { recursive: true });

// --- minimal PNG encoder (RGBA, 8-bit) -----------------------------------
function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // raw scanlines with filter byte 0
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- drawing helpers ------------------------------------------------------
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function mixColor(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

// Soft edge: returns 0..1 coverage for a signed distance (negative = inside).
function cover(dist, aa) {
  return Math.max(0, Math.min(1, 0.5 - dist / aa));
}

function drawIcon(size, { maskable }) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const aa = size / 256; // anti-alias width

  // Corner radius: full square for maskable, rounded otherwise.
  const radius = maskable ? 0 : size * 0.22;

  const bgTop = [0x1b, 0x24, 0x40];
  const bgBot = [0x0f, 0x11, 0x17];
  const ringA = [0x2f, 0xd9, 0x8a];
  const ringB = [0x6c, 0xe0, 0xb0];

  const ringR = size * 0.3; // ring centre radius
  const ringT = size * 0.1; // ring thickness

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      let r, g, b, a = 255;

      // Rounded-rect background mask.
      let inBg = 1;
      if (radius > 0) {
        const dx = Math.abs(x + 0.5 - cx) - (size / 2 - radius);
        const dy = Math.abs(y + 0.5 - cy) - (size / 2 - radius);
        const outside =
          Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - radius;
        inBg = cover(outside, aa * 2);
      }

      // Vertical gradient background.
      const t = y / size;
      [r, g, b] = mixColor(bgTop, bgBot, t);

      // Activity ring.
      const px = x + 0.5 - cx;
      const py = y + 0.5 - cy;
      const dist = Math.hypot(px, py);
      const ringDist = Math.abs(dist - ringR) - ringT / 2;
      const ringCov = cover(ringDist, aa * 2);
      if (ringCov > 0) {
        const ang = (Math.atan2(py, px) + Math.PI) / (2 * Math.PI);
        const rc = mixColor(ringA, ringB, ang);
        r = Math.round(lerp(r, rc[0], ringCov));
        g = Math.round(lerp(g, rc[1], ringCov));
        b = Math.round(lerp(b, rc[2], ringCov));
      }

      // Downward chevron in the middle (two thick strokes meeting at a point).
      const chevCov = chevron(px, py, size, aa);
      if (chevCov > 0) {
        r = Math.round(lerp(r, 0xff, chevCov));
        g = Math.round(lerp(g, 0xff, chevCov));
        b = Math.round(lerp(b, 0xff, chevCov));
      }

      a = Math.round(255 * inBg);
      buf[i] = r;
      buf[i + 1] = g;
      buf[i + 2] = b;
      buf[i + 3] = a;
    }
  }
  return encodePNG(size, size, buf);
}

// Distance to a thick "v" chevron pointing down, centred.
function chevron(px, py, size, aa) {
  const half = size * 0.13; // horizontal reach
  const drop = size * 0.1; // vertical drop to the tip
  const thick = size * 0.05;
  const topY = -size * 0.02;
  // Two segments: left arm and right arm.
  const d1 = segDist(px, py, -half, topY, 0, topY + drop);
  const d2 = segDist(px, py, half, topY, 0, topY + drop);
  const d = Math.min(d1, d2) - thick / 2;
  return cover(d, aa * 2);
}
function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - (ax + c * vx), py - (ay + c * vy));
}

const targets = [
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'maskable-512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, maskable: true },
];
for (const t of targets) {
  const png = drawIcon(t.size, { maskable: t.maskable });
  writeFileSync(join(OUT, t.name), png);
  console.log(`wrote ${t.name} (${png.length} bytes)`);
}
