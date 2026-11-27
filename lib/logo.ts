// lib/logo.ts — Kulüp logosu: yükleme, değiştirme, kaldırma.
// Dosya storage/logos/<clubId>/ altında; herkese açık /logo/<clubId> adresinden sunulur
// (logo zaten herkese açık sayfalarda görünen bir bilgi). Club.logoUrl = "/logo/<id>?v=<zaman>".

import { prisma } from "./tenant-db";
import { deleteStoredFile, saveFile } from "./storage";

export const MAX_LOGO_BYTES = 1024 * 1024;

// Uzantıya değil dosyanın ilk baytlarına bak: adı .png olup içi başka şey olan dosya reddedilir.
// SVG kabul edilmez (içine çalıştırılabilir kod gizlenebilir).
function sniff(buf: Uint8Array): ".png" | ".jpg" | ".webp" | null {
  const b = (i: number) => buf[i];
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return ".png";
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return ".jpg";
  if (String.fromCharCode(...buf.slice(0, 4)) === "RIFF" && String.fromCharCode(...buf.slice(8, 12)) === "WEBP") return ".webp";
  return null;
}

// Kaydetmeden önce kontrol (ör. kulüp oluşturulmadan önce)
export async function checkLogo(file: File): Promise<{ error: string } | { bytes: Uint8Array<ArrayBuffer>; ext: string }> {
  if (file.size === 0) return { error: "Logo dosyası boş." };
  if (file.size > MAX_LOGO_BYTES) return { error: "Logo en fazla 1 MB olabilir." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniff(bytes);
  if (!ext) return { error: "Logo PNG, JPG veya WebP resmi olmalı." };
  return { bytes, ext };
}

export async function setClubLogo(clubId: string, file: File): Promise<string | null> {
  const c = await checkLogo(file);
  if ("error" in c) return c.error;
  const { bytes, ext } = c;
  await deleteStoredFile("logos", clubId, "logo");
  // Adı biz veriyoruz (gerçek türe göre uzantı) → yüklenen dosyanın adı/uzantısı önemsiz
  await saveFile("logos", clubId, "logo", new File([bytes], `logo${ext}`));
  await prisma.club.update({ where: { id: clubId }, data: { logoUrl: `/logo/${clubId}?v=${Date.now()}` } });
  return null;
}

export async function removeClubLogo(clubId: string) {
  await deleteStoredFile("logos", clubId, "logo");
  await prisma.club.update({ where: { id: clubId }, data: { logoUrl: null } });
}
