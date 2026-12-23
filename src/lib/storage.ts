import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { DATA_DIR, DB_PATH, UPLOAD_DIR } from "./config";
import { MAX_STORAGE_BYTES } from "./limits";
import { sanitizeFileStem, randomSuffix } from "./util";

export class StorageValidationError extends Error {}

function directoryBytes(dir: string): number {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += directoryBytes(full);
    else if (entry.isFile()) total += fs.statSync(full).size;
  }
  return total;
}

export function storageUsageBytes(): number {
  let total = directoryBytes(UPLOAD_DIR);
  for (const file of [DB_PATH, `${DB_PATH}-wal`, `${DB_PATH}-shm`]) {
    try {
      if (fs.existsSync(file)) total += fs.statSync(file).size;
    } catch {}
  }
  return total;
}

export function assertStorageAvailable(additionalBytes: number) {
  if (storageUsageBytes() + additionalBytes > MAX_STORAGE_BYTES) {
    throw new StorageValidationError(
      "Storage limit reached (max 1 GB). Delete some images before uploading more."
    );
  }
}

export function allowedImageExtension(filename: string): string | null {
  const match = /\.([a-z0-9]+)$/i.exec(filename || "");
  if (!match) return null;
  const ext = match[1].toLowerCase();
  return ["webp", "jpg", "jpeg", "png", "gif", "avif"].includes(ext) ? ext : null;
}

export function looksLikeImage(ext: string, bytes: Buffer): boolean {
  switch (ext) {
    case "webp":
      return bytes.length >= 12 && bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
    case "jpg":
    case "jpeg":
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "png":
      return bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    case "gif":
      return bytes.length >= 4 && bytes.subarray(0, 4).toString() === "GIF8";
    case "avif":
      if (bytes.length < 12) return false;
      const brand = bytes.subarray(8, 12).toString();
      return bytes.subarray(4, 8).toString() === "ftyp" && (brand === "avif" || brand === "avis");
    default:
      return false;
  }
}

export async function convertImageToWebp(bytes: Buffer, originalName: string): Promise<Buffer> {
  const ext = allowedImageExtension(originalName);
  if (!ext) throw new StorageValidationError("Only webp, jpg, png, gif or avif images are allowed");
  if (!looksLikeImage(ext, bytes)) {
    throw new StorageValidationError("File content does not match an allowed image format");
  }

  try {
    const output = await sharp(bytes, { animated: ext === "gif" })
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 })
      .toBuffer();

    if (
      output.length < 12 ||
      output.subarray(0, 4).toString() !== "RIFF" ||
      output.subarray(8, 12).toString() !== "WEBP"
    ) {
      throw new Error("Invalid webp output");
    }
    if (ext === "webp" && output.length >= bytes.length) return bytes;
    return output;
  } catch {
    throw new StorageValidationError("Could not process image. Please upload a valid image file.");
  }
}

export async function saveImageFile(
  collection: string,
  recordId: string,
  originalName: string,
  bytes: Buffer
): Promise<string> {
  const output = await convertImageToWebp(bytes, originalName);
  assertStorageAvailable(output.length);
  const stem = originalName.replace(/\.[^.]+$/, "");
  const filename = `${sanitizeFileStem(stem)}_${randomSuffix(10)}.webp`;
  const dir = path.join(UPLOAD_DIR, collection, recordId);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, filename), output);
  return filename;
}

export function removeFiles(collection: string, recordId: string, files: string[]) {
  for (const filename of files) {
    const target = path.join(UPLOAD_DIR, collection, recordId, filename);
    try {
      fs.rmSync(target, { force: true });
    } catch (error) {
      console.warn(`[storage] could not remove ${target}:`, error);
    }
  }
}

export function removeRecordDir(collection: string, recordId: string) {
  const dir = path.join(UPLOAD_DIR, collection, recordId);
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch (error) {
    console.warn(`[storage] could not remove ${dir}:`, error);
  }
}

export function collectFilesRecursive(root: string, current = ""): { relPath: string; absPath: string }[] {
  const dir = current ? path.join(root, current) : root;
  if (!fs.existsSync(dir)) return [];
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  const output: { relPath: string; absPath: string }[] = [];
  for (const entry of entries) {
    const rel = current ? path.join(current, entry.name) : entry.name;
    const abs = path.join(root, rel);
    if (entry.isDirectory()) {
      output.push(...collectFilesRecursive(root, rel));
    } else if (entry.isFile()) {
      output.push({ relPath: rel.split(path.sep).join("/"), absPath: abs });
    }
  }
  return output;
}

export function contentTypeForFilename(filename: string): string {
  const ext = (filename.split(".").pop() || "").toLowerCase();
  switch (ext) {
    case "webp":
      return "image/webp";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "gif":
      return "image/gif";
    case "avif":
      return "image/avif";
    case "svg":
      return "image/svg+xml";
    case "pdf":
      return "application/pdf";
    default:
      return "application/octet-stream";
  }
}

export function ensureDataDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export function tempUploadStagingDir(): string {
  return fs.mkdtempSync(path.join(DATA_DIR, "flare-import-"));
}
