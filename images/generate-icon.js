const fs = require('fs');
const zlib = require('zlib');
const SIZE = 128;

function createPNG(size) {
  const pixels = Buffer.alloc(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const cx = x - size / 2, cy = y - size / 2;
      const dist = Math.sqrt(cx * cx + cy * cy);
      const radius = size / 2 - 4;

      if (dist < radius) {
        // Dark background
        pixels[idx] = 20; pixels[idx+1] = 25; pixels[idx+2] = 40; pixels[idx+3] = 255;
      } else {
        pixels[idx] = pixels[idx+1] = pixels[idx+2] = pixels[idx+3] = 0;
      }

      // Purple ring
      if (dist >= radius - 8 && dist < radius) {
        pixels[idx] = 130; pixels[idx+1] = 80; pixels[idx+2] = 255; pixels[idx+3] = 255;
      }
    }
  }

  // Draw notepad icon in center
  function setPixel(px, py, r, g, b) {
    if (px >= 0 && px < size && py >= 0 && py < size) {
      const idx = (py * size + px) * 4;
      pixels[idx] = r; pixels[idx+1] = g; pixels[idx+2] = b; pixels[idx+3] = 255;
    }
  }
  function rect(x, y, w, h, r, g, b) {
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++)
        setPixel(x+dx, y+dy, r, g, b);
  }

  // Notepad body
  rect(38, 32, 52, 64, 255, 255, 255);
  // Lines on notepad
  rect(46, 46, 36, 4, 130, 80, 255);
  rect(46, 56, 36, 4, 130, 80, 255);
  rect(46, 66, 28, 4, 130, 80, 255);
  rect(46, 76, 20, 4, 200, 160, 255);
  // Git branch dot
  rect(82, 78, 10, 10, 0, 200, 120);

  const PNG_SIG = Buffer.from([137,80,78,71,13,10,26,10]);
  function crc32(buf) {
    let crc = 0xFFFFFFFF, t = [];
    for (let i = 0; i < 256; i++) { let c = i; for (let j = 0; j < 8; j++) c = (c&1)?(0xEDB88320^(c>>>1)):(c>>>1); t[i]=c; }
    for (let i = 0; i < buf.length; i++) crc = t[(crc^buf[i])&0xFF]^(crc>>>8);
    return (crc^0xFFFFFFFF)>>>0;
  }
  function chunk(type, data) {
    const tb = Buffer.from(type,'ascii'), len = Buffer.alloc(4), cv = Buffer.alloc(4);
    len.writeUInt32BE(data.length); cv.writeUInt32BE(crc32(Buffer.concat([tb,data])));
    return Buffer.concat([len,tb,data,cv]);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size,0); ihdr.writeUInt32BE(size,4);
  ihdr[8]=8; ihdr[9]=6;
  const raw = Buffer.alloc(size*(size*4+1));
  for (let y = 0; y < size; y++) {
    raw[y*(size*4+1)] = 0;
    pixels.copy(raw, y*(size*4+1)+1, y*size*4, (y+1)*size*4);
  }
  fs.writeFileSync(__dirname+'/icon.png', Buffer.concat([PNG_SIG, chunk('IHDR',ihdr), chunk('IDAT',zlib.deflateSync(raw)), chunk('IEND',Buffer.alloc(0))]));
  console.log('✅ icon.png created');
}
createPNG(SIZE);
