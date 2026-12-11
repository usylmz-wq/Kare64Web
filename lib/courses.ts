// lib/courses.ts — 16.5 Müfredat: müfredat (Course) → ders (CourseLesson) → adım (CourseStep)
// Kulübün eğitmenleri ve yöneticisi düzenler; eğitmen derste sunum modunda anlatır (/sunum?ders=<id>).
// Kural 1: Course'ta clubId var (dbForClub). CourseLesson/CourseStep'te yok → her zaman
// üst kaydın (course.clubId) bu kulübe ait olduğu kontrol edilerek erişilir.

import { Chess } from "chess.js";
import type { Prisma } from "@prisma/client";
import { dbForClub, prisma } from "./tenant-db";
import { StepType, isGameStep } from "./constants";
import { validateLevel, type LevelData } from "./learn/types";
import type { Result } from "./members";
import { parseMoves, playUci } from "./puzzle-logic";
import { deleteStoredFile, saveFile } from "./storage";
import { checkAudioUpload } from "./audio";

const AUDIO_KIND = "courseaudio"; // 20.2 storage/courseaudio/<clubId>/<stepId>__kayit.webm
// Silinecek bölümlerin ses dosyaları (kayıtlar Cascade ile gider, dosyalar diskte kalmasın)
async function deleteStepAudios(clubId: string, where: Prisma.CourseStepWhereInput) {
  const steps = await prisma.courseStep.findMany({ where: { ...where, audioName: { not: null } }, select: { id: true } });
  await Promise.all(steps.map((s) => deleteStoredFile(AUDIO_KIND, clubId, s.id)));
}

const fail = (error: string): Result => ({ ok: false, error });
const ok = (message: string): Result => ({ ok: true, message });
const clean = (s: string, max: number) => s.trim().slice(0, max);

// ── Bulma (kulüp kontrolüyle) ──────────────────────
export function findCourse(clubId: string, id: string) {
  return dbForClub(clubId).course.findFirst({ where: { id } });
}
export function findCourseLesson(clubId: string, id: string) {
  return prisma.courseLesson.findFirst({ where: { id, course: { clubId } }, include: { course: { select: { id: true, title: true } } } });
}
function findStep(clubId: string, id: string) {
  return prisma.courseStep.findFirst({ where: { id, courseLesson: { course: { clubId } } } });
}

// Sıra numarası: listenin sonuna ekle
const nextOrder = (rows: { order: number }[]) => (rows.length ? Math.max(...rows.map((r) => r.order)) + 1 : 0);

// ↑/↓: komşusuyla yer değiştir (sıra numaraları boşluklu olabilir)
async function swap<T extends { id: string; order: number }>(rows: T[], id: string, dir: -1 | 1, save: (id: string, order: number) => Prisma.PrismaPromise<unknown>) {
  const i = rows.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return;
  // Eşit sıra numaralarında da çalışsın diye index'e göre yeniden numarala
  const orders = rows.map((_, k) => k);
  [orders[i], orders[j]] = [orders[j], orders[i]];
  const ops = rows.flatMap((r, k) => (r.order !== orders[k] ? [save(r.id, orders[k])] : []));
  if (ops.length) await prisma.$transaction(ops); // hepsi birlikte ya da hiçbiri
}

// ── Müfredat ───────────────────────────────────────
export async function saveCourse(clubId: string, userId: string, id: string | null, title: string, description: string): Promise<Result> {
  const t = clean(title, 200);
  if (!t) return fail("Müfredat adı gerekli.");
  const d = clean(description, 1000) || null;
  const db = dbForClub(clubId);
  if (id) {
    if (!(await findCourse(clubId, id))) return fail("Müfredat bulunamadı.");
    await db.course.update({ where: { id }, data: { title: t, description: d } });
    return ok("Kaydedildi.");
  }
  const all = await db.course.findMany({ select: { order: true } });
  await db.course.create({ data: { clubId, title: t, description: d, order: nextOrder(all), createdById: userId } });
  return ok("Müfredat oluşturuldu.");
}

export async function deleteCourse(clubId: string, id: string): Promise<Result> {
  if (!(await findCourse(clubId, id))) return fail("Müfredat bulunamadı.");
  await deleteStepAudios(clubId, { courseLesson: { courseId: id } });
  // Ders programındaki bağlantıları kopar (FK NoAction), sonra sil (dersler/adımlar Cascade)
  await prisma.$transaction([
    dbForClub(clubId).lesson.updateMany({ where: { courseLesson: { courseId: id } }, data: { courseLessonId: null } }),
    dbForClub(clubId).assignment.updateMany({ where: { courseLesson: { courseId: id } }, data: { courseLessonId: null } }), // 18.1 ödev bağlantısı
    prisma.course.delete({ where: { id } }),
  ]);
  return ok("Müfredat silindi.");
}

export async function moveCourse(clubId: string, id: string, dir: -1 | 1) {
  const rows = await dbForClub(clubId).course.findMany({ select: { id: true, order: true }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
  await swap(rows, id, dir, (cid, order) => prisma.course.update({ where: { id: cid }, data: { order } }));
}

// ── Ders ───────────────────────────────────────────
export async function saveCourseLesson(clubId: string, courseId: string, id: string | null, title: string, description: string): Promise<Result> {
  const t = clean(title, 200);
  if (!t) return fail("Ders adı gerekli.");
  const d = clean(description, 2000) || null;
  if (id) {
    const l = await findCourseLesson(clubId, id);
    if (!l) return fail("Ders bulunamadı.");
    await prisma.courseLesson.update({ where: { id }, data: { title: t, description: d } });
    return ok("Kaydedildi.");
  }
  if (!(await findCourse(clubId, courseId))) return fail("Müfredat bulunamadı.");
  const all = await prisma.courseLesson.findMany({ where: { courseId }, select: { order: true } });
  await prisma.courseLesson.create({ data: { courseId, title: t, description: d, order: nextOrder(all) } });
  return ok("Ders eklendi.");
}

export async function deleteCourseLesson(clubId: string, id: string): Promise<Result> {
  if (!(await findCourseLesson(clubId, id))) return fail("Ders bulunamadı.");
  await deleteStepAudios(clubId, { courseLessonId: id });
  await prisma.$transaction([
    dbForClub(clubId).lesson.updateMany({ where: { courseLessonId: id }, data: { courseLessonId: null } }),
    dbForClub(clubId).assignment.updateMany({ where: { courseLessonId: id }, data: { courseLessonId: null } }), // 18.1 ödev bağlantısı
    prisma.courseLesson.delete({ where: { id } }),
  ]);
  return ok("Ders silindi.");
}

export async function moveCourseLesson(clubId: string, id: string, dir: -1 | 1) {
  const l = await findCourseLesson(clubId, id);
  if (!l) return;
  const rows = await prisma.courseLesson.findMany({ where: { courseId: l.courseId }, select: { id: true, order: true }, orderBy: { order: "asc" } });
  await swap(rows, id, dir, (cid, order) => prisma.courseLesson.update({ where: { id: cid }, data: { order } }));
}

// ── Adım ───────────────────────────────────────────
export type StepInput = { type: string; title: string; text: string; fen: string; moves: string; data?: string };

const EMPTY_FEN = "8/8/8/8/8/8/8/8 w - - 0 1";

// 18.2 Oyun bölümü: ayarlar JSON (data). Kurallar öğrenme yolundakiyle aynı (validateLevel).
function parseGame(input: StepInput): { data: LevelData; fen: string } | string {
  let data: LevelData;
  try {
    data = JSON.parse(input.data ?? "");
  } catch {
    return "Oyun ayarları eksik.";
  }
  const err = validateLevel(input.type, data);
  if (err) return err;
  const fen = "fen" in data ? data.fen : "positions" in data && data.positions[0] ? data.positions[0].fen : EMPTY_FEN;
  return fen.length > 100 ? "Pozisyon çok uzun." : { data, fen };
}

// Pozisyon geçerli mi, hamleler bu pozisyondan sırayla oynanabiliyor mu?
export function validateStep(input: StepInput): string | null {
  if (!input.title.trim()) return "Bölüm başlığı gerekli.";
  if (isGameStep(input.type)) {
    const g = parseGame(input);
    return typeof g === "string" ? g : null;
  }
  if (input.type !== StepType.EXPLAIN && input.type !== StepType.QUIZ) return "Bölüm türü seç.";
  let chess: Chess;
  try {
    chess = new Chess(input.fen.trim());
  } catch {
    return "Pozisyon geçersiz (iki şah da tahtada olmalı).";
  }
  const moves = parseMoves(input.moves);
  for (const m of moves) if (!playUci(chess, m)) return `Hamle oynanamıyor: ${m}`;
  if (input.type === StepType.QUIZ && moves.length === 0) return "Soru bölümünde öğrencinin bulacağı hamleyi tahtada oyna.";
  if (input.moves.length > 1000) return "Hamle dizisi çok uzun.";
  return null;
}

export async function saveStep(clubId: string, courseLessonId: string, id: string | null, input: StepInput): Promise<Result> {
  const err = validateStep(input);
  if (err) return fail(err);
  const game = isGameStep(input.type) ? parseGame(input) : null;
  const data = {
    type: input.type,
    title: clean(input.title, 200),
    text: clean(input.text, 4000) || null,
    // Oyun bölümünde pozisyon ayarlardan gelir, hamle yok
    fen: game && typeof game !== "string" ? game.fen : input.fen.trim(),
    moves: game ? "" : parseMoves(input.moves).join(" "),
    data: game && typeof game !== "string" ? JSON.stringify(game.data) : null,
  };
  if (id) {
    if (!(await findStep(clubId, id))) return fail("Bölüm bulunamadı.");
    await prisma.courseStep.update({ where: { id }, data });
    return ok("Bölüm kaydedildi.");
  }
  if (!(await findCourseLesson(clubId, courseLessonId))) return fail("Ders bulunamadı.");
  const all = await prisma.courseStep.findMany({ where: { courseLessonId }, select: { order: true } });
  await prisma.courseStep.create({ data: { ...data, courseLessonId, order: nextOrder(all) } });
  return ok("Bölüm eklendi.");
}

export async function deleteStep(clubId: string, id: string): Promise<Result> {
  if (!(await findStep(clubId, id))) return fail("Bölüm bulunamadı.");
  await deleteStoredFile(AUDIO_KIND, clubId, id);
  await prisma.courseStep.delete({ where: { id } });
  return ok("Bölüm silindi.");
}

export async function moveStep(clubId: string, id: string, dir: -1 | 1) {
  const s = await findStep(clubId, id);
  if (!s) return;
  const rows = await prisma.courseStep.findMany({ where: { courseLessonId: s.courseLessonId }, select: { id: true, order: true }, orderBy: { order: "asc" } });
  await swap(rows, id, dir, (cid, order) => prisma.courseStep.update({ where: { id: cid }, data: { order } }));
}

// Ders programındaki dersi (Lesson) müfredat dersine bağla / bağlantıyı kaldır
export async function linkLesson(clubId: string, lessonId: string, courseLessonId: string | null): Promise<Result> {
  if (courseLessonId && !(await findCourseLesson(clubId, courseLessonId))) return fail("Müfredat dersi bulunamadı.");
  const r = await dbForClub(clubId).lesson.updateMany({ where: { id: lessonId }, data: { courseLessonId } });
  if (!r.count) return fail("Ders bulunamadı.");
  return ok(courseLessonId ? "Müfredat dersi bağlandı." : "Bağlantı kaldırıldı.");
}

// ── 20.2 Anlatım bölümünün ses kaydı (eğitmen) ──
export async function saveStepAudio(clubId: string, stepId: string, file: File, marksJson: string): Promise<Result> {
  const step = await findStep(clubId, stepId);
  if (!step) return fail("Bölüm bulunamadı.");
  if (step.type !== StepType.EXPLAIN) return fail("Ses kaydı sadece anlatım bölümlerine eklenir.");
  const c = await checkAudioUpload(file, marksJson, parseMoves(step.moves).length, 1); // hamlesiz anlatım da olur
  if ("error" in c) return fail(c.error);
  await deleteStoredFile(AUDIO_KIND, clubId, stepId);
  const name = await saveFile(AUDIO_KIND, clubId, stepId, new File([], "kayit" + c.ext), c.data);
  await prisma.courseStep.update({ where: { id: stepId }, data: { audioName: name, audioMarks: JSON.stringify(c.marks) } });
  return ok("Ses kaydı kaydedildi.");
}

export async function deleteStepAudio(clubId: string, stepId: string): Promise<Result> {
  if (!(await findStep(clubId, stepId))) return fail("Bölüm bulunamadı.");
  await deleteStoredFile(AUDIO_KIND, clubId, stepId);
  await prisma.courseStep.update({ where: { id: stepId }, data: { audioName: null, audioMarks: "" } });
  return ok("Ses kaydı silindi; bölüm yine tarayıcı sesiyle anlatılır.");
}

// /dosya/ders-ses route'u için: bölüm bu kulübün ve kaydı var mı
export async function stepHasAudio(clubId: string, stepId: string) {
  return !!(await findStep(clubId, stepId))?.audioName;
}
