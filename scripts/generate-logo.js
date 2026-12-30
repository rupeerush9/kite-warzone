// scripts/generate-logo.js - High-Res 3D Warzone Logo & Android Icons Generator
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

console.log('🎨 Generating 3D Kite Warzone Logos & Android App Icons...');

function createPNG(width, height, pixelFn) {
  const bytesPerPixel = 4;
  const rowSize = width * bytesPerPixel;
  const rawData = Buffer.alloc(height * (1 + rowSize));

  let rawOffset = 0;
  for (let y = 0; y < height; y++) {
    rawData[rawOffset++] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x / width, y / height, x, y);
      rawData[rawOffset++] = Math.max(0, Math.min(255, Math.floor(r)));
      rawData[rawOffset++] = Math.max(0, Math.min(255, Math.floor(g)));
      rawData[rawOffset++] = Math.max(0, Math.min(255, Math.floor(b)));
      rawData[rawOffset++] = Math.max(0, Math.min(255, Math.floor(a)));
    }
  }

  const deflated = zlib.deflateSync(rawData);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function createChunk(type, data) {
    const len = data.length;
    const buf = Buffer.alloc(8 + len + 4);
    buf.writeUInt32BE(len, 0);
    buf.write(type, 4);
    data.copy(buf, 8);

    const crcTable = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[n] = c;
    }
    let crc = 0xffffffff;
    for (let i = 4; i < 8 + len; i++) crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
    crc = crc ^ 0xffffffff;
    buf.writeInt32BE(crc, 8 + len);
    return buf;
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6;

  return Buffer.concat([
    signature,
    createChunk('IHDR', ihdr),
    createChunk('IDAT', deflated),
    createChunk('IEND', Buffer.alloc(0))
  ]);
}

function warzoneLogoShader(nx, ny) {
  const cx = nx * 2 - 1;
  const cy = ny * 2 - 1;
  const dist = Math.sqrt(cx * cx + cy * cy);

  if (dist > 0.98) return [0, 0, 0, 0];

  // Metallic Golden Ring
  if (dist > 0.88 && dist <= 0.98) {
    const glow = Math.sin(Math.atan2(cy, cx) * 8) * 35;
    return [255, 195 + glow, 20, 255];
  }

  // Dark Fiery Warzone Gradient
  let bgR = 30 + (1 - dist) * 55;
  let bgG = 12 + (1 - dist) * 20;
  let bgB = 18 + (1 - dist) * 30;

  // Diamond Kite
  const kx = Math.abs(cx * 1.35);
  const ky = cy * 1.35 + 0.08;
  if ((kx + Math.abs(ky)) < 0.68) {
    if (cx < 0) return [255, Math.floor(80 + (1 - kx) * 120), 10, 255]; // Fire Orange
    return [225, 20, 45, 255]; // Fighter Crimson
  }

  // Bamboo Cross Spines
  if (Math.abs(cx) < 0.032 && Math.abs(cy + 0.05) < 0.58) return [255, 245, 190, 255];
  const bowY = cy + 0.16 - cx * cx * 0.95;
  if (Math.abs(bowY) < 0.035 && Math.abs(cx) < 0.48) return [255, 245, 190, 255];

  // Golden Tail
  if (cy > 0.36 && cy < 0.65 && Math.abs(cx) < (cy - 0.36) * 0.95) return [255, 215, 0, 255];

  return [bgR, bgG, bgB, 255];
}

// Write Web Logo
const wwwAssets = path.join(__dirname, '..', 'www', 'assets');
fs.mkdirSync(wwwAssets, { recursive: true });
fs.writeFileSync(path.join(wwwAssets, 'logo.png'), createPNG(512, 512, warzoneLogoShader));
console.log('✅ Created www/assets/logo.png (512x512)');

// Write Android Icons
const resDir = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
const sizes = { 'mipmap-mdpi': 48, 'mipmap-hdpi': 72, 'mipmap-xhdpi': 96, 'mipmap-xxhdpi': 144, 'mipmap-xxxhdpi': 192 };

Object.entries(sizes).forEach(([folder, size]) => {
  const dir = path.join(resDir, folder);
  if (fs.existsSync(dir)) {
    const icon = createPNG(size, size, warzoneLogoShader);
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), icon);
    fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), icon);
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), icon);
    console.log(`✅ Updated Android icon: ${folder}`);
  }
});
