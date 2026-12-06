// Вшивает иконку и версию в собранный Windows-exe (Bun).
// Всё делается ПОБАЙТНО НА МЕСТЕ: размеры ресурсов не меняются, разметка PE остаётся прежней.
// Чистый Node + sharp, без Python, без Windows, без wine.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const EXE = process.argv[2] || path.join(__dirname, '..', 'release', 'NEUROFORGE.exe');
const ICON_PNG = path.join(__dirname, 'icon.png');

const META = {
  FileDescription: 'NEUROFORGE - AI Training Lab',
  FileVersion: '1.0.0.0',
  InternalName: 'neuroforge',
  OriginalFilename: 'NEUROFORGE.exe',
  ProductName: 'NEUROFORGE',
  ProductVersion: '1.0.0.0',
  CompanyName: 'NEUROFORGE',
  LegalCopyright: 'MIT License',
};
const VERSION_INT = { major: 1, minor: 0, patch: 0, build: 0 };

// ---------- разбор PE ----------
function parsePE(bin) {
  const pe = bin.readUInt32LE(0x3c);
  const coff = pe + 4;
  const nSec = bin.readUInt16LE(coff + 2);
  const optSize = bin.readUInt16LE(coff + 16);
  const secOff = coff + 20 + optSize;
  const secs = [];
  for (let i = 0; i < nSec; i++) {
    const o = secOff + i * 40;
    secs.push({
      name: bin.slice(o, o + 8).toString('latin1').replace(/\0+$/, ''),
      vsize: bin.readUInt32LE(o + 8), vaddr: bin.readUInt32LE(o + 12),
      rawsize: bin.readUInt32LE(o + 16), rawptr: bin.readUInt32LE(o + 20),
    });
  }
  return { secs, rva2off: (rva) => {
    const s = secs.find(x => rva >= x.vaddr && rva < x.vaddr + Math.max(x.vsize, x.rawsize));
    if (!s) throw new Error('RVA вне секций: 0x' + rva.toString(16));
    return s.rawptr + (rva - s.vaddr);
  } };
}

// обход дерева ресурсов: возвращает { type, name, lang, dataEntryOff }
function walkResources(bin, rsrcBase, onLeaf) {
  const readStr = (off) => {
    const len = bin.readUInt16LE(off);
    return bin.slice(off + 2, off + 2 + len * 2).toString('utf16le');
  };
  (function walk(off, depth, type, name) {
    const n = bin.readUInt16LE(off + 12) + bin.readUInt16LE(off + 14);
    for (let i = 0; i < n; i++) {
      const e = off + 16 + i * 8;
      const rawName = bin.readUInt32LE(e);
      const sub = bin.readUInt32LE(e + 4);
      const label = (rawName & 0x80000000) ? readStr(rsrcBase + (rawName & 0x7fffffff)) : rawName;
      const curType = depth === 0 ? label : type;
      const curName = depth === 1 ? label : name;
      if (sub & 0x80000000) walk(rsrcBase + (sub & 0x7fffffff), depth + 1, curType, curName);
      else onLeaf({ type: curType, name: curName, lang: depth === 2 ? label : null, dataEntryOff: rsrcBase + (sub & 0x7fffffff) });
    }
  })(rsrcBase, 0, null, null);
}

// ---------- 1. иконка: 256x256 DIB, тот же размер, что и у Bun ----------
async function buildIconDib(totalSize) {
  const { data } = await sharp(ICON_PNG).resize(256, 256, { fit: 'cover' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = 256, H = 256;
  const xor = Buffer.alloc(W * H * 4);           // BGRA, строки снизу вверх
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const src = ((H - 1 - y) * W + x) * 4;     // переворот по вертикали
      const dst = (y * W + x) * 4;
      xor[dst] = data[src + 2];                  // B
      xor[dst + 1] = data[src + 1];              // G
      xor[dst + 2] = data[src];                  // R
      xor[dst + 3] = data[src + 3];              // A
    }
  }
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0);
  header.writeInt32LE(W, 4);
  header.writeInt32LE(H * 2, 8);                 // XOR + AND-маска
  header.writeUInt16LE(1, 12);                   // planes
  header.writeUInt16LE(32, 14);                  // bpp
  header.writeUInt32LE(0, 16);                   // BI_RGB
  header.writeUInt32LE(xor.length, 20);          // biSizeImage
  const andMask = Buffer.alloc((W / 8) * H);     // 1bpp маска, всё прозрачно => нули
  const dib = Buffer.concat([header, xor, andMask]);
  if (dib.length > totalSize) throw new Error(`DIB ${dib.length} > ${totalSize}`);
  return Buffer.concat([dib, Buffer.alloc(totalSize - dib.length)]); // добиваем нулями до прежнего размера
}

// ---------- 2. VERSION: VS_VERSION_INFO, помещается в прежние 656 байт ----------
function u16str(s) { const b = Buffer.from(s + '\0', 'utf16le'); return b; }
function align4(b) { const pad = (4 - (b.length % 4)) % 4; return pad ? Buffer.concat([b, Buffer.alloc(pad)]) : b; }

function stringEntry(key, value) {
  const keyBuf = u16str(key);
  const valBuf = Buffer.from(value + '\0', 'utf16le');
  const headLen = 6 + keyBuf.length;
  const padLen = (4 - (headLen % 4)) % 4;
  const total = headLen + padLen + valBuf.length;
  const h = Buffer.alloc(6);
  h.writeUInt16LE(total, 0);
  h.writeUInt16LE(value.length + 1, 2);          // wValueLength (в символах, с nul)
  h.writeUInt16LE(1, 4);                         // wType = text
  return align4(Buffer.concat([h, keyBuf, Buffer.alloc(padLen), valBuf]));
}

function buildVersion(meta, maxSize, strict) {
  // StringTable "040904b0"
  const strings = Object.entries(meta).map(([k, v]) => stringEntry(k, v));
  const stKey = u16str('040904b0');
  const stHeadLen = 6 + stKey.length;
  const stPad = (4 - (stHeadLen % 4)) % 4;
  const stBody = Buffer.concat([Buffer.alloc(stPad), ...strings]);
  const st = Buffer.alloc(6);
  st.writeUInt16LE(6 + stKey.length + stBody.length, 0);
  st.writeUInt16LE(0, 2); st.writeUInt16LE(1, 4);
  const stringTable = Buffer.concat([st, stKey, stBody]);

  // StringFileInfo
  const sfKey = u16str('StringFileInfo');
  const sfPad = (4 - ((6 + sfKey.length) % 4)) % 4;
  const sf = Buffer.alloc(6);
  sf.writeUInt16LE(6 + sfKey.length + sfPad + stringTable.length, 0);
  sf.writeUInt16LE(0, 2); sf.writeUInt16LE(1, 4);
  const stringFileInfo = Buffer.concat([sf, sfKey, Buffer.alloc(sfPad), stringTable]);

  // VarFileInfo -> Translation
  const trVal = Buffer.alloc(4); trVal.writeUInt16LE(0x0409, 0); trVal.writeUInt16LE(0x04b0, 2);
  const trKey = u16str('Translation');
  const trPad = (4 - ((6 + trKey.length) % 4)) % 4;
  const tr = Buffer.alloc(6);
  tr.writeUInt16LE(6 + trKey.length + trPad + trVal.length, 0);
  tr.writeUInt16LE(4, 2); tr.writeUInt16LE(0, 4);
  const translation = Buffer.concat([tr, trKey, Buffer.alloc(trPad), trVal]);

  const vfKey = u16str('VarFileInfo');
  const vfPad = (4 - ((6 + vfKey.length) % 4)) % 4;
  const vf = Buffer.alloc(6);
  vf.writeUInt16LE(6 + vfKey.length + vfPad + translation.length, 0);
  vf.writeUInt16LE(0, 2); vf.writeUInt16LE(1, 4);
  const varFileInfo = Buffer.concat([vf, vfKey, Buffer.alloc(vfPad), translation]);

  // VS_FIXEDFILEINFO
  const ffi = Buffer.alloc(52);
  ffi.writeUInt32LE(0xfeef04bd, 0);
  ffi.writeUInt32LE(0x00010000, 4);
  ffi.writeUInt32LE((VERSION_INT.major << 16) | VERSION_INT.minor, 8);
  ffi.writeUInt32LE((VERSION_INT.patch << 16) | VERSION_INT.build, 12);
  ffi.writeUInt32LE((VERSION_INT.major << 16) | VERSION_INT.minor, 16);
  ffi.writeUInt32LE((VERSION_INT.patch << 16) | VERSION_INT.build, 20);
  ffi.writeUInt32LE(0x3f, 24);                   // flagsMask
  ffi.writeUInt32LE(0x00040004, 32);             // VOS_NT_WINDOWS32
  ffi.writeUInt32LE(1, 36);                      // VFT_APP

  const rootKey = u16str('VS_VERSION_INFO');
  const rootPad = (4 - ((6 + rootKey.length) % 4)) % 4;
  const children = align4(Buffer.concat([stringFileInfo, varFileInfo]));
  const body = Buffer.concat([Buffer.alloc(rootPad), ffi, children]);
  const root = Buffer.alloc(6);
  root.writeUInt16LE(6 + rootKey.length + body.length, 0);
  root.writeUInt16LE(52, 2);                     // wValueLength = sizeof(VS_FIXEDFILEINFO)
  root.writeUInt16LE(0, 4);                      // wType = binary
  const blob = Buffer.concat([root, rootKey, body]);
  if (blob.length > maxSize) {
    if (strict) throw new Error(`VERSION ${blob.length} > ${maxSize}`);
    return null;
  }
  return Buffer.concat([blob, Buffer.alloc(maxSize - blob.length)]);
}

// Поля версии по убыванию важности: если всё не влезает в прежний размер ресурса,
// отбрасываем наименее нужные — размер блока обязан остаться ровно verSize.
const PRIORITY = ['ProductName', 'FileDescription', 'FileVersion', 'ProductVersion', 'CompanyName', 'LegalCopyright', 'OriginalFilename', 'InternalName'];
function fitVersion(maxSize) {
  for (let n = PRIORITY.length; n >= 1; n--) {
    const meta = {};
    for (const k of PRIORITY.slice(0, n)) meta[k] = META[k];
    const blob = buildVersion(meta, maxSize, false);
    if (blob) {
      console.log(`RT_VERSION: вместилось ${n} полей (${Object.keys(meta).join(', ')})`);
      return blob;
    }
  }
  throw new Error('Не удалось уложить VERSION даже с одним полем');
}

// ---------- 3. контрольная сумма PE (Bun пишет валидную — после правки ресурсов пересчитываем) ----------
function updateChecksum(bin) {
  const pe = bin.readUInt32LE(0x3c);
  const csOff = pe + 24 + 64;                    // PE32+: CheckSum
  const old = bin.readUInt32LE(csOff);
  bin.writeUInt32LE(0, csOff);
  let sum = 0;
  const n = bin.length - (bin.length % 2);
  for (let i = 0; i < n; i += 2) {
    sum += bin.readUInt16LE(i);
    sum = (sum >>> 16) + (sum & 0xffff);         // свёртка переноса
  }
  if (bin.length % 2) { sum += bin[bin.length - 1]; sum = (sum >>> 16) + (sum & 0xffff); }
  sum = ((sum >>> 16) + (sum & 0xffff)) >>> 0;
  const val = (sum + bin.length) >>> 0;
  bin.writeUInt32LE(val, csOff);
  console.log(`CheckSum  : 0x${old.toString(16)} -> 0x${val.toString(16)}`);
  return csOff;
}

// ---------- главный поток ----------
(async () => {
  const bin = fs.readFileSync(EXE);
  if (bin.slice(0, 2).toString() !== 'MZ') throw new Error('Это не PE-файл');
  const orig = Buffer.from(bin);
  const { secs, rva2off } = parsePE(bin);
  const rsrc = secs.find(s => s.name === '.rsrc');
  if (!rsrc) throw new Error('Нет секции .rsrc');

  let iconLeaf = null, versionLeaf = null, groupLeaf = null;
  walkResources(bin, rsrc.rawptr, (leaf) => {
    if (leaf.type === 3) iconLeaf = leaf;             // RT_ICON
    if (leaf.type === 14) groupLeaf = leaf;           // RT_GROUP_ICON
    if (leaf.type === 16) versionLeaf = leaf;         // RT_VERSION
  });
  if (!iconLeaf || !versionLeaf) throw new Error('Не найдены ресурсы ICON/VERSION');

  const iconRva = bin.readUInt32LE(iconLeaf.dataEntryOff), iconSize = bin.readUInt32LE(iconLeaf.dataEntryOff + 4);
  const verRva = bin.readUInt32LE(versionLeaf.dataEntryOff), verSize = bin.readUInt32LE(versionLeaf.dataEntryOff + 4);
  const iconOff = rva2off(iconRva), verOff = rva2off(verRva);
  console.log(`RT_ICON   : off=0x${iconOff.toString(16)} size=${iconSize}`);
  console.log(`RT_VERSION: off=0x${verOff.toString(16)} size=${verSize}`);

  // иконка
  const dib = await buildIconDib(iconSize);
  dib.copy(bin, iconOff);
  // GROUP_ICON (bytesInRes) оставляем как есть — размер не изменился
  const gRva = bin.readUInt32LE(groupLeaf.dataEntryOff);
  console.log(`RT_GROUP_ICON @0x${rva2off(gRva).toString(16)} — не трогаем (размер тот же)`);

  // версия
  const ver = fitVersion(verSize);
  ver.copy(bin, verOff);

  // контрольная сумма
  const csOff = updateChecksum(bin);

  fs.writeFileSync(EXE, bin);

  // --- контроль: что изменились ТОЛЬКО два диапазона ---
  const regions = [];
  let start = -1;
  for (let i = 0; i < bin.length; i++) {
    if (bin[i] !== orig[i]) { if (start < 0) start = i; }
    else if (start >= 0) { regions.push([start, i - 1]); start = -1; }
  }
  if (start >= 0) regions.push([start, bin.length - 1]);
  const merged = [];
  for (const r of regions) {
    const last = merged[merged.length - 1];
    if (last && r[0] - last[1] <= 64) last[1] = r[1]; else merged.push([...r]);
  }
  console.log('\nИзменённые диапазоны (иконка, версия + 4 байта CheckSum):');
  for (const [a, b] of merged) {
    const what = a === csOff ? 'CheckSum' : (a === iconOff + 40 ? 'RT_ICON (пиксели)' : (a === verOff ? 'RT_VERSION' : '??'));
    console.log(`  0x${a.toString(16)} - 0x${b.toString(16)}  (${b - a + 1} байт)  ${what}`);
  }
  const expected = merged.length === 3 && merged.every(r => [csOff, iconOff + 40, verOff].includes(r[0]));
  console.log('размер файла:', bin.length, '=== прежний:', orig.length, '=>', bin.length === orig.length);
  console.log(expected && bin.length === orig.length
    ? '\nOK: правились только ресурсы, PE-разметка не тронута'
    : '\nВНИМАНИЕ: неожиданные изменения, проверь вывод');
})();
