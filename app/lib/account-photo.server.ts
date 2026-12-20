import { Buffer } from "node:buffer";

// A single small, square JPEG from the editor. Never accept a URL, SVG, or original upload.
const prefix = "data:image/jpeg;base64,";
export const profileKey = "sbhWorkspacePortrait";
export function profilePhoto(value: unknown) {
  if (typeof value !== "string" || value.length > 22000 || !value.startsWith(prefix)) return undefined;
  const encoded = value.slice(prefix.length);
  const bytes = Buffer.from(encoded, "base64");
  if (
    bytes.length < 24 ||
    bytes.length > 16_000 ||
    bytes.toString("base64") !== encoded ||
    bytes.readUInt16BE(0) !== 0xffd8 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
  )
    return undefined;
  let frame = false;
  for (let pos = 2; pos + 4 < bytes.length;) {
    if (bytes[pos] !== 0xff) return undefined;
    const marker = bytes[pos + 1],
      length = bytes.readUInt16BE(pos + 2);
    if (length < 2 || pos + length + 2 >= bytes.length) return undefined;
    if (marker === 0xc0 || marker === 0xc2) {
      if (
        length < 11 ||
        frame ||
        bytes.readUInt16BE(pos + 5) !== 192 ||
        bytes.readUInt16BE(pos + 7) !== 192
      )
        return undefined;
      frame = true;
    } else if (marker === 0xda) {
      return frame && length >= 8 ? value : undefined;
    } else if (![0xe0, 0xe2, 0xdb, 0xc4, 0xdd, 0xee].includes(marker)) return undefined;
    pos += length + 2;
  }
  return undefined;
}

export function portraitPreferences(previous: Record<string, unknown>, photo?: string) {
  const next = { ...previous };
  if (photo) next[profileKey] = photo;
  else delete next[profileKey];
  if (photo && Buffer.byteLength(JSON.stringify(next), "utf8") > 63_000) return null;
  return next;
}
