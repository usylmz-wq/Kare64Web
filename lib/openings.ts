// lib/openings.ts — 16.6 Açılış kütüphanesi (kulübe ait). Ağaç mantığı: lib/opening-tree.ts
// Kural 1: Opening'de clubId var (dbForClub). OpeningLine'da yok → üst kayıt (opening) kontrol edilerek erişilir.

import { dbForClub, prisma } from "./tenant-db";
import type { Result } from "./members";
import { Role, isChapterKind, isOpeningLevel } from "./constants";
import { AUDIO_EXT, MAX_FILE_BYTES, deleteStoredFile, isAudioContent, saveFile } from "./storage";
import { parseChapterPgn } from "./opening-chapter";
import { parseMoves } from "./puzzle-logic";
import { playLine, startsWith } from "./opening-tree";

const fail = (error: string): Result => ({ ok: false, error });
const ok = (message: string): Result => ({ ok: true, message });
const MAX_PLIES = 60;
const AUDIO_KIND = "openingaudio"; // storage/openingaudio/<clubId>/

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
  // 19.4 Bölümlerin ses dosyaları diskte: kayıtlar Cascade ile gitmeden önce sil
  const withAudio = await prisma.openingChapter.findMany({ where: { openingId: id, audioName: { not: null } }, select: { id: true } });
  await Promise.all(withAudio.map((c) => deleteStoredFile(AUDIO_KIND, clubId, c.id)));
  await prisma.opening.delete({ where: { id } }); // varyantlar ve bölümler Cascade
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

// ── 19.1 Bölümler (OpeningChapter'da clubId yok → opening.clubId ile kontrol, kural 1) ──

export function findChapter(clubId: string, id: string) {
  return prisma.openingChapter.findFirst({ where: { id, opening: { clubId } } });
}

// Bölüm ekle / düzenle: hamleler ve açıklamalar PGN'den okunur
export async function saveChapter(clubId: string, openingId: string, id: string | null, title: string, kind: string, pgn: string): Promise<Result> {
  if (!(await findOpening(clubId, openingId))) return fail("Açılış bulunamadı.");
  // Liste numarayı kendisi gösterir: baştaki "01. " gibi numarayı at ("1...Nf6" hamle olduğu için kalır)
  const t = title.trim().replace(/^\d{1,3}\.\s+/, "").slice(0, 200);
  if (!t) return fail("Bölüm başlığı gerekli.");
  if (!isChapterKind(kind)) return fail("Bölüm türünü seç.");
  const r = parseChapterPgn(pgn);
  if (!r.ok) return fail(r.error);
  const data = { title: t, kind, moves: r.data.moves.join(" "), comments: JSON.stringify(r.data.comments) };
  if (id) {
    const ch = await findChapter(clubId, id);
    if (!ch || ch.openingId !== openingId) return fail("Bölüm bulunamadı.");
    // Hamle sayısı kısaldıysa artık olmayan yıldızları at
    const stars = ch.stars.split(" ").filter((x) => x && Number(x) < r.data.moves.length).join(" ");
    await prisma.openingChapter.update({ where: { id }, data: { ...data, stars } });
    return ok("Bölüm kaydedildi.");
  }
  const last = await prisma.openingChapter.findFirst({ where: { openingId }, orderBy: { order: "desc" }, select: { order: true } });
  await prisma.openingChapter.create({ data: { ...data, openingId, order: (last?.order ?? -1) + 1 } });
  return ok("Bölüm eklendi.");
}

export async function deleteChapter(clubId: string, id: string): Promise<Result> {
  if (!(await findChapter(clubId, id))) return fail("Bölüm bulunamadı.");
  await deleteStoredFile(AUDIO_KIND, clubId, id); // 19.4 ses kaydı (varsa)
  await prisma.openingChapter.delete({ where: { id } });
  return ok("Bölüm silindi.");
}

// Sırayı bir yukarı / aşağı taşı (komşusuyla yer değiştir)
export async function moveChapter(clubId: string, id: string, dir: -1 | 1): Promise<Result> {
  const ch = await findChapter(clubId, id);
  if (!ch) return fail("Bölüm bulunamadı.");
  const all = await prisma.openingChapter.findMany({ where: { openingId: ch.openingId }, orderBy: [{ order: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = all.findIndex((c) => c.id === id);
  const j = i + dir;
  if (j < 0 || j >= all.length) return ok("");
  [all[i], all[j]] = [all[j], all[i]];
  await prisma.$transaction(all.map((c, k) => prisma.openingChapter.update({ where: { id: c.id }, data: { order: k } })));
  return ok("");
}

// ── 19.3 Yıldızlı hamleler ve "Sına" sonucu ──

export const MAX_STARS = 30;
export const parseStars = (s: string) => s.split(" ").filter(Boolean).map(Number).filter(Number.isInteger);

// Yıldızlar sadece öğrencinin renginin hamleleri olabilir (beyazla oynarken 0, 2, 4... sıradaki hamleler)
export async function setChapterStars(clubId: string, chapterId: string, plies: number[]): Promise<Result> {
  const ch = await prisma.openingChapter.findFirst({ where: { id: chapterId, opening: { clubId } }, select: { moves: true, opening: { select: { color: true } } } });
  if (!ch) return fail("Bölüm bulunamadı.");
  const n = ch.moves.split(" ").filter(Boolean).length;
  const side = ch.opening.color === "b" ? 1 : 0;
  const list = [...new Set(plies)].sort((a, b) => a - b);
  if (list.length > MAX_STARS) return fail(`En fazla ${MAX_STARS} yıldız.`);
  if (list.some((p) => !Number.isInteger(p) || p < 0 || p >= n || p % 2 !== side)) return fail("Sadece öğrencinin renginin hamleleri yıldızlanabilir.");
  await prisma.openingChapter.update({ where: { id: chapterId }, data: { stars: list.join(" ") } });
  return ok(list.length ? `${list.length} hamle yıldızlandı.` : "Yıldızlar kaldırıldı.");
}

// Öğrenci "Sına" turunu bitirdi: bulduğu yıldızlı hamleler. En iyi sonuç saklanır.
export async function saveChapterResult(
  v: { clubId: string; userId: string; role: string },
  chapterId: string,
  found: number[],
): Promise<Result & { best?: number; total?: number }> {
  if (v.role !== Role.STUDENT) return ok(""); // eğitmen deneyebilir, kayıt tutulmaz
  const ch = await findChapter(v.clubId, chapterId);
  if (!ch) return fail("Bölüm bulunamadı.");
  const stars = new Set(parseStars(ch.stars));
  if (stars.size === 0) return fail("Bu bölümde yıldızlı hamle yok.");
  const count = new Set(found.filter((p) => stars.has(p))).size; // yıldız olmayanlar sayılmaz
  const db = dbForClub(v.clubId);
  const prev = await db.openingChapterResult.findFirst({ where: { userId: v.userId, chapterId } });
  if (!prev) {
    await db.openingChapterResult.create({ data: { clubId: v.clubId, userId: v.userId, chapterId, found: count, total: stars.size } });
    return { ok: true, message: "Kaydedildi.", best: count, total: stars.size };
  }
  // Yıldızlar değiştiyse eski sonuç yeni toplamla karşılaştırılamaz → son sonucu yaz
  const best = prev.total === stars.size ? Math.max(prev.found, count) : count;
  await db.openingChapterResult.update({ where: { id: prev.id }, data: { found: best, total: stars.size } });
  return { ok: true, message: "Kaydedildi.", best, total: stars.size };
}

// ── 19.4 Eğitmenin ses kaydı ──
// marks: k. pozisyonun kayıttaki başlangıç zamanı (ms). Kayıt bölüm bitmeden durdurulabilir → en fazla hamle sayısı + 1.
export function parseMarks(json: string): number[] {
  try {
    const a = JSON.parse(json);
    return Array.isArray(a) && a.every((x) => Number.isInteger(x) && x >= 0) ? a : [];
  } catch {
    return [];
  }
}

export async function saveChapterAudio(clubId: string, chapterId: string, file: File, marksJson: string): Promise<Result> {
  const ch = await findChapter(clubId, chapterId);
  if (!ch) return fail("Bölüm bulunamadı.");
  if (!file || file.size === 0) return fail("Kayıt boş.");
  if (file.size > MAX_FILE_BYTES) return fail("Kayıt en fazla 8 MB olabilir (yaklaşık 30 dakika).");
  const ext = (file.name.match(/\.[a-z0-9]+$/i)?.[0] ?? "").toLowerCase();
  if (!AUDIO_EXT.includes(ext)) return fail("Desteklenmeyen ses biçimi.");
  const data = Buffer.from(await file.arrayBuffer());
  if (!isAudioContent(ext, data)) return fail("Dosya bir ses kaydı değil.");
  const n = ch.moves.split(" ").filter(Boolean).length;
  const marks = parseMarks(marksJson);
  if (marks.length < 2 || marks.length > n + 1 || marks[0] !== 0 || marks.some((m, i) => i > 0 && m < marks[i - 1])) {
    return fail("Hamle zamanları geçersiz. En az bir hamle ilerleterek kaydet.");
  }
  await deleteStoredFile(AUDIO_KIND, clubId, chapterId); // eski kayıt
  const name = await saveFile(AUDIO_KIND, clubId, chapterId, new File([], "kayit" + ext), data);
  await prisma.openingChapter.update({ where: { id: chapterId }, data: { audioName: name, audioMarks: JSON.stringify(marks) } });
  return ok("Ses kaydı kaydedildi.");
}

export async function deleteChapterAudio(clubId: string, chapterId: string): Promise<Result> {
  if (!(await findChapter(clubId, chapterId))) return fail("Bölüm bulunamadı.");
  await deleteStoredFile(AUDIO_KIND, clubId, chapterId);
  await prisma.openingChapter.update({ where: { id: chapterId }, data: { audioName: null, audioMarks: "" } });
  return ok("Ses kaydı silindi; bölüm yine tarayıcı sesiyle anlatılır.");
}
