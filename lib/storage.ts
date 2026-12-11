// lib/storage.ts
// Yüklenen dosyalar diskte storage/<kategori>/<clubId>/ altında tutulur (public/ DIŞINDA:
// doğrudan adresle açılamaz, sadece yetki kontrolü yapan route handler üzerinden indirilir).

import { mkdir, readdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";

const ROOT = path.join(process.cwd(), "storage");
export const MAX_FILE_BYTES = 8 * 1024 * 1024;

// İzin verilen türler. HTML/SVG/JS yok: tarayıcıda çalışıp XSS'e yol açabilir.
const TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".pgn": "application/x-chess-pgn",
  ".txt": "text/plain; charset=utf-8",
};
export const ALLOWED_EXT = Object.keys(TYPES);

// 19.4 Ses kayıtları (sadece açılış bölümü kaydı için; materyal yüklemede izinli değil)
const AUDIO_TYPES: Record<string, string> = { ".webm": "audio/webm", ".ogg": "audio/ogg", ".m4a": "audio/mp4" };
export const AUDIO_EXT = Object.keys(AUDIO_TYPES);
// Uzantı yetmez: dosyanın ilk baytları gerçekten o biçim mi?
export function isAudioContent(ext: string, b: Buffer) {
  if (ext === ".webm") return b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  if (ext === ".ogg") return b.subarray(0, 4).toString("latin1") === "OggS";
  if (ext === ".m4a") return b.subarray(4, 8).toString("latin1") === "ftyp";
  return false;
}

function safeName(name: string) {
  const ext = path.extname(name).toLowerCase();
  const base = path.basename(name, path.extname(name)).replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(0, 80) || "dosya";
  return base + ext;
}

function dir(kind: string, clubId: string) {
  // clubId / kind dışarıdan gelmez ama yine de yol dışına çıkılamasın
  if (!/^[a-z]+$/.test(kind) || !/^[a-z0-9]+$/i.test(clubId)) throw new Error("geçersiz yol");
  return path.join(ROOT, kind, clubId);
}

export function validateUpload(file: File): string | null {
  if (file.size === 0) return "Dosya boş.";
  if (file.size > MAX_FILE_BYTES) return "Dosya en fazla 8 MB olabilir.";
  if (!TYPES[path.extname(file.name).toLowerCase()]) return `İzin verilen türler: ${ALLOWED_EXT.join(", ")}`;
  return null;
}

// Diske yazar: <id>__<güvenli ad>. data verilirse dosya yeniden okunmaz (önceden kontrol edildiyse)
export async function saveFile(kind: string, clubId: string, id: string, file: File, data?: Buffer) {
  const d = dir(kind, clubId);
  await mkdir(d, { recursive: true });
  const name = safeName(file.name);
  await writeFile(path.join(d, `${id}__${name}`), data ?? Buffer.from(await file.arrayBuffer()));
  return name;
}

export async function readStoredFile(kind: string, clubId: string, id: string) {
  const d = dir(kind, clubId);
  const files = await readdir(d).catch(() => [] as string[]);
  const stored = files.find((f) => f.startsWith(`${id}__`));
  if (!stored) return null;
  const name = stored.slice(id.length + 2);
  return {
    name,
    data: await readFile(path.join(d, stored)),
    type: TYPES[path.extname(name).toLowerCase()] ?? AUDIO_TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream",
  };
}

export async function deleteStoredFile(kind: string, clubId: string, id: string) {
  const d = dir(kind, clubId);
  const files = await readdir(d).catch(() => [] as string[]);
  await Promise.all(files.filter((f) => f.startsWith(`${id}__`)).map((f) => rm(path.join(d, f))));
}
