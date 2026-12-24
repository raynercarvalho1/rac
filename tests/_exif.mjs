// Monta uma foto fictícia só com o bloco EXIF (data e, se pedido, GPS), em JPEG ou num contêiner HEIC mínimo. corpo = bytes de um JPEG de verdade (começa em FFD8) para o navegador conseguir abrir.
export function exifJpeg({ data, lat, lon, le = false, heic = false, corpo = null }) {
  const b = Buffer.alloc(400), u16 = (v, o) => (le ? b.writeUInt16LE(v, o) : b.writeUInt16BE(v, o)), u32 = (v, o) => (le ? b.writeUInt32LE(v, o) : b.writeUInt32BE(v, o));
  const ent = (o, tag, tipo, n, v) => { u16(tag, o); u16(tipo, o + 2); u32(n, o + 4); if (typeof v === "string") b.write(v, o + 8, "latin1"); else u32(v, o + 8); };
  b.write(le ? "II" : "MM", 0); u16(42, 2); u32(8, 4);
  const gps = lat !== undefined; u16(gps ? 2 : 1, 8); ent(10, 0x8769, 4, 1, 60); if (gps) ent(22, 0x8825, 4, 1, 120);
  u16(1, 60); ent(62, 0x9003, 2, 20, 90); b.write(data + "\0", 90, "latin1");
  if (gps) { const dms = (v, o) => { const s = Math.abs(v), d = Math.floor(s), m = Math.floor((s - d) * 60), x = Math.round(((s - d) * 60 - m) * 60 * 10000); [[d, 1], [m, 1], [x, 10000]].forEach(([a, c], i) => { u32(a, o + i * 8); u32(c, o + i * 8 + 4); }); };
    u16(4, 120); ent(122, 1, 2, 2, lat < 0 ? "S\0" : "N\0"); ent(134, 2, 5, 3, 200); ent(146, 3, 2, 2, lon < 0 ? "W\0" : "E\0"); ent(158, 4, 5, 3, 230); dms(lat, 200); dms(lon, 230); }
  const ex = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), b]);
  if (heic) return Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic\0\0\0\0mif1heic", "latin1"), Buffer.alloc(60, 1), ex]);
  const cab = Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 0]); cab.writeUInt16BE(ex.length + 2, 4);
  return Buffer.concat([cab, ex, corpo ? corpo.subarray(2) : Buffer.from([0xff, 0xd9])]);
}
