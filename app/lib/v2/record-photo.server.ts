// Frame checks bound the browser's work. The browser still has to decode
// the compressed data successfully before it can show the original.
function fits(width: number, height: number) {
  return (
    width > 0 &&
    height > 0 &&
    width <= 8192 &&
    height <= 8192 &&
    width * height <= 16_000_000
  );
}
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  let v = i;
  for (let bit = 0; bit < 8; bit++) v = (v >>> 1) ^ (v & 1 ? 0xedb88320 : 0);
  return v;
});
function png(view: DataView) {
  if (
    view.byteLength < 45 ||
    view.getUint32(0) !== 0x89504e47 ||
    view.getUint32(4) !== 0x0d0a1a0a
  )
    return false;
  let offset = 8;
  let data = false;
  for (let count = 0; count < 4096 && offset + 12 <= view.byteLength; count++) {
    const length = view.getUint32(offset);
    const type = view.getUint32(offset + 4);
    const end = offset + 8 + length;
    if (end + 4 > view.byteLength) return false;
    let crc = -1;
    for (let i = offset + 4; i < end; i++)
      crc = (crc >>> 8) ^ (table[(crc ^ view.getUint8(i)) & 255] ?? 0);
    if (~crc >>> 0 !== view.getUint32(end)) return false;
    if (!count) {
      if (type !== 0x49484452 || length !== 13) return false; // IHDR
      if (!fits(view.getUint32(16), view.getUint32(20))) return "dimensions";
    } else if (type === 0x49484452 || type === 0x6163544c) return false; // Duplicate header or animated PNG
    if (type === 0x49444154 && length > 0) data = true; // IDAT
    if (type === 0x49454e44)
      return data && !length && end + 4 === view.byteLength; // IEND
    offset = end + 4;
  }
  return false;
}

// Only inspect what follows an actual end-of-image marker in the scan.
// Preserve the entire original for hashing, storage, download and preview.
function validJpegTail(view: DataView, offset: number) {
  const length = view.byteLength - offset;
  if (length === 0) return true;
  // Some exports append a fixed tag, four reserved zeros and 16 opaque
  // bytes. Never skip unrecognized content or search backwards for EOI.
  if (length === 24 && view.getUint32(offset) === 0xcc4bcc9b)
    return view.getUint32(offset + 4) === 0;
  // Allow zero padding through a block boundary or a final line ending.
  if (length > 4095) return false;
  if (length === 1 && view.getUint8(offset) === 10) return true;
  if (length >= 2 && view.getUint16(view.byteLength - 2) === 0x0d0a)
    return new Uint8Array(
      view.buffer,
      view.byteOffset + offset,
      length - 2,
    ).every((byte) => byte === 0);
  return new Uint8Array(view.buffer, view.byteOffset + offset, length).every(
    (byte) => byte === 0,
  );
}

function jpeg(view: DataView) {
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return false;
  let frame = false;
  let scan = false;
  let offset = 2;
  let segments = 0;
  let data = false;
  while (offset < view.byteLength) {
    if (view.getUint8(offset++) !== 0xff) {
      if (!scan) return false;
      data = true;
      continue;
    }
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++;
    if (offset === view.byteLength) return false;
    const marker = view.getUint8(offset++);
    if (scan && (marker === 0 || (marker >= 0xd0 && marker <= 0xd7))) continue;
    if (marker === 0xd9) return scan && data && validJpegTail(view, offset);
    if (scan && !data) return false;
    scan = false;
    if (++segments > 4096 || offset + 2 > view.byteLength) return false;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > view.byteLength) return false;
    if (marker === 0xc0 || marker === 0xc2) {
      // baseline or progressive
      if (
        frame ||
        length < 11 ||
        view.getUint8(offset + 2) !== 8 ||
        length !== 8 + 3 * view.getUint8(offset + 7)
      )
        return false;
      if (!fits(view.getUint16(offset + 5), view.getUint16(offset + 3)))
        return "dimensions";
      frame = true;
    } else if (marker === 0xda) {
      if (!frame || length < 8 || length !== 6 + 2 * view.getUint8(offset + 2))
        return false;
      scan = true;
      data = false;
    } else if (
      !(marker >= 0xe0 && marker <= 0xef) &&
      ![0xc4, 0xdb, 0xdd, 0xfe].includes(marker)
    )
      return false;
    offset += length;
  }
  return false;
}

export function checkPhoto(
  mime: string,
  bytes: ArrayBuffer,
): boolean | "dimensions" {
  if (bytes.byteLength > 5 * 1024 * 1024) return false;
  const view = new DataView(bytes);
  return mime === "image/png" ? png(view) : mime === "image/jpeg" && jpeg(view);
}
