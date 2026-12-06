// Дамп секций и дерева ресурсов PE — чистый Node, без Python
const fs = require('fs');
const bin = fs.readFileSync(process.argv[2] || 'release/NEUROFORGE.exe');
const pe = bin.readUInt32LE(0x3c);
const coff = pe + 4;
const nSec = bin.readUInt16LE(coff + 2);
const optSize = bin.readUInt16LE(coff + 16);
const secOff = coff + 20 + optSize;
console.log('machine:', bin.readUInt16LE(coff).toString(16), 'sections:', nSec, 'optHdr:', optSize);
const opt = coff + 24;
console.log('magic:', bin.readUInt16LE(opt).toString(16), '(20b=PE32+)');
const nDirs = bin.readUInt32LE(opt + 108);
console.log('dataDirectories:', nDirs);
const dd = opt + 112;
const names = ['export','import','resource','exception','certificate','baseReloc','debug','arch','globalptr','tls','loadcfg','boundimp','iat','delayimp','clr','rsv'];
for (let i = 0; i < Math.min(nDirs, 16); i++) {
  const rva = bin.readUInt32LE(dd + i * 8), size = bin.readUInt32LE(dd + i * 8 + 4);
  if (rva || size) console.log(`  dd[${i}] ${names[i]}: rva=0x${rva.toString(16)} size=${size}`);
}
const secs = [];
for (let i = 0; i < nSec; i++) {
  const o = secOff + i * 40;
  const s = {
    name: bin.slice(o, o + 8).toString('latin1').replace(/\0+$/, ''),
    vsize: bin.readUInt32LE(o + 8), vaddr: bin.readUInt32LE(o + 12),
    rawsize: bin.readUInt32LE(o + 16), rawptr: bin.readUInt32LE(o + 20),
    chars: bin.readUInt32LE(o + 36),
  };
  secs.push(s);
  console.log(`  sec ${s.name.padEnd(9)} vaddr=0x${s.vaddr.toString(16).padStart(8,'0')} vsize=0x${s.vsize.toString(16).padStart(8,'0')} rawptr=0x${s.rawptr.toString(16).padStart(8,'0')} rawsize=0x${s.rawsize.toString(16).padStart(9,'0')} chars=0x${s.chars.toString(16)}`);
}
const lastEnd = Math.max(...secs.map(s => s.rawptr + s.rawsize));
console.log('sections end:', lastEnd, 'file:', bin.length, 'overlay:', bin.length - lastEnd);

// дерево ресурсов
const rsrc = secs.find(s => s.name === '.rsrc');
if (!rsrc) { console.log('нет секции .rsrc'); process.exit(0); }
const rva2off = rva => { const s = secs.find(x => rva >= x.vaddr && rva < x.vaddr + Math.max(x.vsize, x.rawsize)); return s ? s.rawptr + (rva - s.vaddr) : -1; };
const base = rsrc.rawptr;
const TN = {1:'CURSOR',2:'BITMAP',3:'ICON',4:'MENU',5:'DIALOG',6:'STRING',9:'ACCELERATOR',10:'RCDATA',11:'MESSAGETABLE',12:'GROUP_CURSOR',14:'GROUP_ICON',16:'VERSION',24:'MANIFEST'};
function walk(off, depth, pathStr) {
  const nNamed = bin.readUInt16LE(off + 12), nId = bin.readUInt16LE(off + 14);
  const total = nNamed + nId;
  for (let i = 0; i < total; i++) {
    const e = off + 16 + i * 8;
    let name = bin.readUInt32LE(e), dataOff = bin.readUInt32LE(e + 4);
    let label;
    if (name & 0x80000000) {
      const so = base + (name & 0x7fffffff); const len = bin.readUInt16LE(so);
      label = '"' + bin.slice(so + 2, so + 2 + len * 2).toString('utf16le') + '"';
    } else label = depth === 0 ? (TN[name] || name) : String(name);
    const p = pathStr + '/' + label;
    if (dataOff & 0x80000000) walk(base + (dataOff & 0x7fffffff), depth + 1, p);
    else {
      const d = base + dataOff;
      const rva = bin.readUInt32LE(d), size = bin.readUInt32LE(d + 4);
      console.log(`  RES ${p}  dataEntryOff=0x${dataOff.toString(16)} rva=0x${rva.toString(16)} size=${size} fileOff=0x${rva2off(rva).toString(16)}`);
    }
  }
}
console.log('=== ресурсы ===');
walk(base, 0, '');
