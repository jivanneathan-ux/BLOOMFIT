/** What a file really is, judged by its first bytes and never by its name. */
export type ImageType = {
  mime: "image/jpeg" | "image/png" | "image/webp";
  extension: "jpg" | "png" | "webp";
};

export function detectImage(bytes: Uint8Array): ImageType | null {
  const starts = (...signature: number[]) => signature.every((value, index) => bytes[index] === value);
  if (starts(0xff, 0xd8, 0xff)) return { mime: "image/jpeg", extension: "jpg" };
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { mime: "image/png", extension: "png" };
  const webp = [0x57, 0x45, 0x42, 0x50].every((value, index) => bytes[index + 8] === value);
  if (starts(0x52, 0x49, 0x46, 0x46) && webp) return { mime: "image/webp", extension: "webp" };
  return null;
}

/** Vercel accepts request bodies up to 4.5 MB. Photos are resized on the phone first. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
