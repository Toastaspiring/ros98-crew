// Puts files into one .zip, without squeezing them (sound is already small).

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

function crc(bytes) {
  let c = -1;
  for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

/** files: [{ name, data: Uint8Array | string }] */
export function zip(files, when = new Date()) {
  const text = new TextEncoder();
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
  const day = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const parts = [], list = [];
  let at = 0;
  for (const f of files) {
    const name = text.encode(f.name), data = typeof f.data === 'string' ? text.encode(f.data) : f.data, sum = crc(data);
    const head = (start, size) => {
      const v = new DataView(new ArrayBuffer(size));
      let o = 0;
      const w2 = (n) => { v.setUint16(o, n, true); o += 2; }, w4 = (n) => { v.setUint32(o, n, true); o += 4; };
      w4(start); if (size === 46) w2(20);
      w2(20); w2(0x800); w2(0); w2(time); w2(day); w4(sum); w4(data.length); w4(data.length); w2(name.length); w2(0);
      if (size === 46) { w2(0); w2(0); w2(0); w4(0); w4(at); }
      return new Uint8Array(v.buffer);
    };
    list.push(head(0x02014b50, 46), name);
    parts.push(head(0x04034b50, 30), name, data);
    at += 30 + name.length + data.length;
  }
  const size = list.reduce((s, p) => s + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...list, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
