// lib/openings.ts — 16.6 Açılış kütüphanesi (kulübe ait). Ağaç mantığı: lib/opening-tree.ts
// Kural 1: Opening'de clubId var (dbForClub). OpeningLine'da yok → üst kayıt (opening) kontrol edilerek erişilir.

import { dbForClub, prisma } from "./tenant-db";
import type { Result } from "./members";
import { isOpeningLevel } from "./constants";
import { parseMoves } from "./puzzle-logic";
import { playLine, startsWith } from "./opening-tree";

const fail = (error: string): Result => ({ ok: false, error });
const ok = (message: string): Result => ({ ok: true, message });
const MAX_PLIES = 60;

export function findOpening(clubId: string, id: string) {
  return dbForClub(clubId).opening.findFirst({ where: { id } });
}

export async function saveOpening(clubId: string, userId: string, id: string | null, name: string, color: string, level: string, description: string): Promise<Result> {
  const n = name.trim().slice(0, 200);
  if (!n) return fail("Açılış adı gerekli.");
  if (color !== "w" && color !== "b") return fail("Öğrencinin oynayacağı rengi seç.");
  if (!isOpeningLevel(level)) return fail("Seviye seç.");
  const d = description.trim().slice(0, 1000) || null;
  const db = dbForClub(clubId);
  if (id) {
    if (!(await findOpening(clubId, id))) return fail("Açılış bulunamadı.");
    await db.opening.update({ where: { id }, data: { name: n, color, level, description: d } });
    return ok("Kaydedildi.");
  }
  await db.opening.create({ data: { clubId, name: n, color, level, description: d, createdById: userId } });
  return ok("Açılış oluşturuldu.");
}

export async function deleteOpening(clubId: string, id: string): Promise<Result> {
  if (!(await findOpening(clubId, id))) return fail("Açılış bulunamadı.");
  await prisma.opening.delete({ where: { id } }); // varyantlar Cascade
  return ok("Açılış silindi.");
}

// Varyant ekle. Zaten ağaçta olan (başka bir varyantın başı) eklenmez;
// yeni varyant eskisini uzatıyorsa eskisi silinir (ağaç aynı kalır, tekrar olmaz).
export async function addLine(clubId: string, openingId: string, raw: string): Promise<Result> {
  if (!(await findOpening(clubId, openingId))) return fail("Açılış bulunamadı.");
  const moves = parseMoves(raw);
  if (moves.length === 0) return fail("Önce tahtada hamleleri oyna.");
  if (moves.length > MAX_PLIES) return fail(`Varyant en fazla ${MAX_PLIES} yarım hamle olabilir.`);
  if (!playLine(moves)) return fail("Hamle dizisi geçersiz.");
  const lines = await prisma.openingLine.findMany({ where: { openingId }, select: { id: true, moves: true } });
  const parsed = lines.map((l) => ({ id: l.id, moves: parseMoves(l.moves) }));
  if (parsed.some((l) => startsWith(l.moves, moves))) return fail("Bu varyant zaten ağaçta.");
  const extended = parsed.filter((l) => startsWith(moves, l.moves)).map((l) => l.id);
  await prisma.$transaction([
    prisma.openingLine.deleteMany({ where: { id: { in: extended }, openingId } }),
    prisma.openingLine.create({ data: { openingId, moves: moves.join(" ") } }),
  ]);
  return ok("Varyant ağaca eklendi.");
}

export async function deleteLine(clubId: string, lineId: string): Promise<Result> {
  const line = await prisma.openingLine.findFirst({ where: { id: lineId, opening: { clubId } } });
  if (!line) return fail("Varyant bulunamadı.");
  await prisma.openingLine.delete({ where: { id: lineId } });
  return ok("Varyant silindi.");
}
