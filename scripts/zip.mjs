import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';

/** A small ZIP writer: forward-slash names, UTF-8 names, deflate. Enough for a lesson package; no dependency. */
export function createZip(entries) {
  const parts = [], central = [];
  let offset = 0;
  const date = ((2026 - 1980) << 9) | (12 << 5) | 24;   // fixed stamp, so the same files always give the same zip
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8'), packed = deflateRawSync(data), sum = crc32(data) >>> 0;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10); local.writeUInt16LE(date, 12); local.writeUInt32LE(sum, 14);
    local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26);
    parts.push(local, nameBuf, packed);
    const head = Buffer.alloc(46);
    head.writeUInt32LE(0x02014b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(20, 6); head.writeUInt16LE(0x0800, 8); head.writeUInt16LE(8, 10);
    head.writeUInt16LE(0, 12); head.writeUInt16LE(date, 14); head.writeUInt32LE(sum, 16);
    head.writeUInt32LE(packed.length, 20); head.writeUInt32LE(data.length, 24); head.writeUInt16LE(nameBuf.length, 28); head.writeUInt32LE(offset, 42);
    central.push(head, nameBuf);
    offset += local.length + nameBuf.length + packed.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

/** Reads a zip made by createZip (or any plain zip) back into `{ name, data }` entries. Used by the checks. */
export function readZip(zip) {
  const end = zip.length - 22;
  if (zip.readUInt32LE(end) !== 0x06054b50) throw Error('Not a zip file');
  const count = zip.readUInt16LE(end + 10);
  let offset = zip.readUInt32LE(end + 16);
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (zip.readUInt32LE(offset) !== 0x02014b50) throw Error('Bad central directory');
    const size = zip.readUInt32LE(offset + 20), nameLength = zip.readUInt16LE(offset + 28), extra = zip.readUInt16LE(offset + 30), comment = zip.readUInt16LE(offset + 32), local = zip.readUInt32LE(offset + 42);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    entries.push({ name: zip.subarray(offset + 46, offset + 46 + nameLength).toString('utf8'), data: inflateRawSync(zip.subarray(start, start + size)) });
    offset += 46 + nameLength + extra + comment;
  }
  return entries;
}
