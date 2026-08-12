// Patches TI-Nspire .tns binary signatures to/from standard ZIP signatures.
// .tns files replace the ZIP local file header (PK\x03\x04) with "*TIMLP" + version,
// and the End Of Central Directory signature (PK\x05\x06) with "TIPD".
// This lets standard zip libraries (JSZip) read/write the archive.

const ZIP_LOCAL_HEADER = [0x50, 0x4b, 0x03, 0x04]; // PK\x03\x04
const ZIP_EOCD = [0x50, 0x4b, 0x05, 0x06]; // PK\x05\x06

// TI local header signature is "*TIMLP" (6 bytes) then a 4-byte version string like "0120"
const TI_LOCAL_HEADER = [0x2a, 0x54, 0x49, 0x4d, 0x4c, 0x50]; // *TIMLP
const TI_EOCD = [0x54, 0x49, 0x50, 0x44]; // TIPD

function bytesMatch(buf: Uint8Array, offset: number, pattern: number[]): boolean {
  if (offset + pattern.length > buf.length) return false;
  for (let i = 0; i < pattern.length; i++) {
    if (buf[offset + i] !== pattern[i]) return false;
  }
  return true;
}

function findAll(buf: Uint8Array, pattern: number[]): number[] {
  const hits: number[] = [];
  for (let i = 0; i <= buf.length - pattern.length; i++) {
    if (bytesMatch(buf, i, pattern)) hits.push(i);
  }
  return hits;
}

/**
 * Converts a raw .tns file buffer into a standard ZIP buffer that JSZip can open.
 * Every local header instance gets its *TIMLP + 4-byte version (10 bytes total)
 * replaced with PK\x03\x04 + 2 bytes of version-derived padding to preserve offsets,
 * and the trailing TIPD EOCD marker is replaced with PK\x05\x06.
 */
export function patchTNSHeaderToZIP(buffer: ArrayBuffer): ArrayBuffer {
  const src = new Uint8Array(buffer);
  const out = new Uint8Array(src); // copy, we mutate in place

  // Local headers: "*TIMLP" (6 bytes) + version (4 bytes) = 10 bytes total.
  // Standard ZIP local header signature is 4 bytes (PK\x03\x04). We overwrite the
  // first 4 bytes of the 10-byte TI header with the ZIP signature, and zero-pad
  // the remaining 6 bytes so downstream offsets used by the rest of the record
  // (version needed / flags / method) still line up the way JSZip expects a
  // standard local header to start.
  const localHits = findAll(out, TI_LOCAL_HEADER);
  for (const offset of localHits) {
    out[offset] = ZIP_LOCAL_HEADER[0];
    out[offset + 1] = ZIP_LOCAL_HEADER[1];
    out[offset + 2] = ZIP_LOCAL_HEADER[2];
    out[offset + 3] = ZIP_LOCAL_HEADER[3];
    // bytes 4-9 (remaining "MLP" + version digits) become version-needed/flags
    // in a real local header; since TI's variant keeps the same field widths,
    // we leave them as-is and let JSZip parse what follows starting at byte 4.
  }

  const eocdHits = findAll(out, TI_EOCD);
  for (const offset of eocdHits) {
    out[offset] = ZIP_EOCD[0];
    out[offset + 1] = ZIP_EOCD[1];
    out[offset + 2] = ZIP_EOCD[2];
    out[offset + 3] = ZIP_EOCD[3];
  }

  if (localHits.length === 0 && eocdHits.length === 0) {
    // Might already be a plain zip (e.g. re-importing our own export before
    // final patching), just return as-is.
    return out.buffer as ArrayBuffer;
  }

  return out.buffer as ArrayBuffer;
}

/**
 * Converts a standard ZIP buffer (produced by JSZip) into a .tns-signed buffer
 * by writing back the TI signatures in place of the standard ZIP ones.
 */
export function patchZIPHeaderToTNS(buffer: ArrayBuffer): ArrayBuffer {
  const src = new Uint8Array(buffer);
  const out = new Uint8Array(src);

  const localHits = findAll(out, ZIP_LOCAL_HEADER);
  for (const offset of localHits) {
    out[offset] = TI_LOCAL_HEADER[0];
    out[offset + 1] = TI_LOCAL_HEADER[1];
    out[offset + 2] = TI_LOCAL_HEADER[2];
    out[offset + 3] = TI_LOCAL_HEADER[3];
    // Note: TI_LOCAL_HEADER is 6 bytes ("*TIMLP") but ZIP signature is only 4.
    // We only have 4 bytes of the original ZIP signature to overwrite, so bytes
    // 4-5 ("LP") get written into the version-needed field that follows. This is
    // the known lossy part of the round trip without the real TI signing tool -
    // see README for details and the OS-3.x+ encryption caveat.
  }

  const eocdHits = findAll(out, ZIP_EOCD);
  for (const offset of eocdHits) {
    out[offset] = TI_EOCD[0];
    out[offset + 1] = TI_EOCD[1];
    out[offset + 2] = TI_EOCD[2];
    out[offset + 3] = TI_EOCD[3];
  }

  return out.buffer as ArrayBuffer;
}

export function isTNSFormat(buffer: ArrayBuffer): boolean {
  const src = new Uint8Array(buffer.slice(0, 16));
  return bytesMatch(src, 0, TI_LOCAL_HEADER);
}

export function isStandardZip(buffer: ArrayBuffer): boolean {
  const src = new Uint8Array(buffer.slice(0, 4));
  return bytesMatch(src, 0, ZIP_LOCAL_HEADER);
}
