// Сборка .ico из build/icon.png (PNG-вложенния разных размеров, Vista+) — Node/sharp, без Python
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'icon.png');
const OUT = path.join(__dirname, 'icon.ico');
const SIZES = [256, 128, 64, 48, 32, 24, 16];

(async () => {
  const imgs = [];
  for (const s of SIZES) {
    imgs.push(await sharp(SRC).resize(s, s, { fit: 'cover' }).png().toBuffer());
  }
  const dirSize = 6 + 16 * imgs.length;
  let offset = dirSize;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);           // reserved
  header.writeUInt16LE(1, 2);           // type: icon
  header.writeUInt16LE(imgs.length, 4); // count

  const entries = imgs.map((buf, i) => {
    const e = Buffer.alloc(16);
    const s = SIZES[i];
    e.writeUInt8(s >= 256 ? 0 : s, 0);  // width (0 = 256)
    e.writeUInt8(s >= 256 ? 0 : s, 1);  // height
    e.writeUInt8(0, 2);                 // colors
    e.writeUInt8(0, 3);                 // reserved
    e.writeUInt16LE(1, 4);              // planes
    e.writeUInt16LE(32, 6);             // bit count
    e.writeUInt32LE(buf.length, 8);     // size
    e.writeUInt32LE(offset, 12);        // offset
    offset += buf.length;
    return e;
  });

  fs.writeFileSync(OUT, Buffer.concat([header, ...entries, ...imgs]));
  console.log(`OK ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(1)} KB, ${SIZES.join('/')} px)`);
})();
