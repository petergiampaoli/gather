// Generates the PWA icons from a 16×16 pixel-art campfire grid. No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ICON = [
  '1s11111s111s1111',
  '1111111111111111',
  '1111111g11111111',
  '111111gg11111111',
  '11111ghhg1111111',
  '1111ghhhhg111111',
  '1111ghhihg111111',
  '111ghhiihgg11111',
  '111ghhiiihg11111',
  '11gghhiihhgg1111',
  '11ghhhhihhhg1111',
  '11ghhhhhhhhg1111',
  '112ghhhhhhg21111',
  '2222787878722222',
  '2222222222222222',
  '2222222222222222',
];

const PALETTE = {
  '1': [12, 19, 15],
  '2': [22, 36, 28],
  s: [92, 122, 102],
  g: [232, 149, 63],
  h: [255, 210, 122],
  i: [255, 243, 196],
  '7': [74, 54, 38],
  '8': [107, 78, 51],
};

const SRC = 16;

function render(size) {
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sx = Math.min(SRC - 1, Math.floor((x * SRC) / size));
      const sy = Math.min(SRC - 1, Math.floor((y * SRC) / size));
      const ch = ICON[sy][sx];
      const [r, g, b] = PALETTE[ch] ?? PALETTE['1'];
      const i = (y * size + x) * 4;
      rgba[i] = r;
      rgba[i + 1] = g;
      rgba[i + 2] = b;
      rgba[i + 3] = 255;
    }
  }
  return rgba;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

const outDir = path.resolve('public/icons');
fs.mkdirSync(outDir, { recursive: true });
for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
  ['favicon-32.png', 32],
]) {
  fs.writeFileSync(path.join(outDir, name), encodePNG(size, size, render(size)));
  console.log('wrote', name, size + 'x' + size);
}
