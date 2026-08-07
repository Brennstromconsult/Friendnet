import { randomBytes } from "crypto";
import fs from "fs";
import fsp from "fs/promises";
import multer from "multer";
import path from "path";
import sharp from "sharp";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/** Thrown for anything the user can fix (wrong type, corrupt file). */
export class UploadError extends Error {}

// Files are held in memory (small caps), verified, re-encoded, and only then
// written to disk under a random name — the original bytes never land on disk.
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
});
export const songUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
});

function isImageMagic(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true; // jpeg
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true; // png
  if (buf.subarray(0, 4).toString("latin1") === "GIF8") return true; // gif87a/89a
  if (
    buf.subarray(0, 4).toString("latin1") === "RIFF" &&
    buf.subarray(8, 12).toString("latin1") === "WEBP"
  )
    return true; // webp
  return false;
}

function isMp3Magic(buf: Buffer): boolean {
  if (buf.length < 3) return false;
  if (buf.subarray(0, 3).toString("latin1") === "ID3") return true; // ID3v2 tag
  return buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0; // bare MPEG frame sync
}

const IMAGE_SIZES: Record<string, { width: number; height: number }> = {
  avatar: { width: 400, height: 400 },
  banner: { width: 1280, height: 480 },
  background: { width: 1600, height: 1600 },
  wallpost: { width: 1024, height: 1024 },
  message: { width: 1024, height: 1024 },
};

// Wall posts are the only image kind with both an inline <img> and a
// separate "open full size" link, and the only one large enough (1024px)
// to matter on mobile data. The size above becomes the full-size original;
// this becomes the inline display copy every mobile feed/profile view
// actually downloads.
const WALLPOST_DISPLAY_SIZE = { width: 800, height: 800 };

/** `/uploads/<hash>.webp` (display) -> `/uploads/<hash>-full.webp` */
export function wallpostFullPath(displayPath: string): string {
  return displayPath.replace(/\.webp$/, "-full.webp");
}

/**
 * Verify magic bytes, then re-encode through sharp (strips EXIF/metadata and
 * neutralizes malformed images — a file that isn't really an image throws).
 * Output is always webp (keeps GIF animation and PNG transparency), stored
 * under a random filename. Returns the public path.
 *
 * For "wallpost", also writes a second, smaller "-full.webp" companion file
 * alongside the returned display path — see wallpostFullPath.
 */
export async function saveImage(
  buf: Buffer | undefined,
  kind: "avatar" | "banner" | "background" | "wallpost" | "message"
): Promise<string> {
  if (!buf || !buf.length || !isImageMagic(buf)) {
    throw new UploadError("That file doesn't look like a jpeg/png/webp/gif image.");
  }
  const { width, height } = IMAGE_SIZES[kind];
  const name = `${randomBytes(16).toString("hex")}.webp`;
  try {
    const pipeline = sharp(buf, { animated: true, limitInputPixels: 30_000_000 }).rotate(); // apply EXIF orientation before it gets stripped
    const full = await pipeline
      .clone()
      .resize({ width, height, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    if (kind === "wallpost") {
      const display = await pipeline
        .clone()
        .resize({ width: WALLPOST_DISPLAY_SIZE.width, height: WALLPOST_DISPLAY_SIZE.height, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer();
      await fsp.writeFile(path.join(UPLOAD_DIR, wallpostFullPath(name)), full);
      await fsp.writeFile(path.join(UPLOAD_DIR, name), display);
    } else {
      await fsp.writeFile(path.join(UPLOAD_DIR, name), full);
    }
  } catch {
    throw new UploadError("That image couldn't be processed — it may be corrupt.");
  }
  return `/uploads/${name}`;
}

/** MP3 only; magic-byte checked, stored under a random name, never executed
 *  or transformed. Served as audio/mpeg by the static route. */
export async function saveSong(buf: Buffer | undefined): Promise<string> {
  if (!buf || !buf.length || !isMp3Magic(buf)) {
    throw new UploadError("Profile songs must be MP3 files.");
  }
  const name = `${randomBytes(16).toString("hex")}.mp3`;
  await fsp.writeFile(path.join(UPLOAD_DIR, name), buf);
  return `/uploads/${name}`;
}

/** Best-effort removal of a previously uploaded file (basename only — a
 *  stored path can never reach outside the uploads dir). */
export async function deleteUpload(publicPath: string | null | undefined): Promise<void> {
  if (!publicPath || !publicPath.startsWith("/uploads/")) return;
  const base = path.basename(publicPath);
  await fsp.unlink(path.join(UPLOAD_DIR, base)).catch(() => {});
  // Wall post images may have a "-full.webp" companion (see wallpostFullPath).
  // Harmless no-op for avatar/banner/background, which never have one.
  await fsp.unlink(path.join(UPLOAD_DIR, wallpostFullPath(base))).catch(() => {});
}
