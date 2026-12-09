// lib/content.ts
// Faz 5: duyurular ve materyaller. Kulüp geneli (groupId = null) veya bir sınıfa ait.
// Görünürlük: herkes kulüp genelini + kendi sınıflarınınkini görür; yönetici hepsini.
// Yazma: yönetici her yere; eğitmen sadece kendi sınıflarına.

import { dbForClub } from "./tenant-db";
import { Role } from "./constants";
import { visibleGroupIds } from "./visibility";
import { deleteStoredFile, saveFile, validateUpload } from "./storage";
import type { Result } from "./members";

const fail = (error: string): Result => ({ ok: false, error });

export type Viewer = { clubId: string; userId: string; role: string };

export async function contentWhere(v: Viewer) {
  if (v.role === Role.ADMIN) return {};
  const groupIds = await visibleGroupIds(v.clubId, v.userId, v.role);
  return { OR: [{ groupId: null }, { groupId: { in: groupIds } }] };
}

// Bu kişi bu hedefe (null = kulüp geneli) içerik yazabilir mi?
async function canPostTo(v: Viewer, groupId: string | null) {
  if (v.role === Role.ADMIN) {
    return !groupId || !!(await dbForClub(v.clubId).group.findFirst({ where: { id: groupId } }));
  }
  if (v.role === Role.COACH && groupId) {
    return !!(await dbForClub(v.clubId).group.findFirst({ where: { id: groupId, coachId: v.userId } }));
  }
  return false;
}

const canEdit = (v: Viewer, authorId: string) => v.role === Role.ADMIN || authorId === v.userId;

// ── 5.1 Duyurular ───────────────────────────────

export async function createAnnouncement(
  v: Viewer,
  input: { title: string; body: string; groupId: string; pinned: boolean },
): Promise<Result> {
  const title = input.title.trim();
  const body = input.body.trim();
  const groupId = input.groupId || null;
  if (title.length < 2 || title.length > 300) return fail("Başlık 2-300 karakter olmalı.");
  if (body.length < 2) return fail("Duyuru metni boş olamaz.");
  if (!(await canPostTo(v, groupId))) {
    return fail(v.role === Role.COACH ? "Eğitmenler sadece kendi sınıflarına duyuru yapabilir." : "Bu hedefe duyuru yapamazsın.");
  }
  await dbForClub(v.clubId).announcement.create({
    data: {
      clubId: v.clubId,
      title,
      body,
      groupId,
      authorId: v.userId,
      pinned: v.role === Role.ADMIN && input.pinned, // sabitleme sadece yönetici
    },
  });
  return { ok: true, message: "Duyuru yayınlandı." };
}

export async function setAnnouncementPinned(v: Viewer, id: string, pinned: boolean): Promise<Result> {
  if (v.role !== Role.ADMIN) return fail("Sadece yönetici sabitleyebilir.");
  const a = await dbForClub(v.clubId).announcement.findFirst({ where: { id } });
  if (!a) return fail("Duyuru bulunamadı.");
  await dbForClub(v.clubId).announcement.update({ where: { id }, data: { pinned } });
  return { ok: true, message: pinned ? "Sabitlendi." : "Sabitleme kaldırıldı." };
}

export async function deleteAnnouncement(v: Viewer, id: string): Promise<Result> {
  const a = await dbForClub(v.clubId).announcement.findFirst({ where: { id } });
  if (!a) return fail("Duyuru bulunamadı.");
  if (!canEdit(v, a.authorId)) return fail("Bu duyuruyu silemezsin.");
  await dbForClub(v.clubId).announcement.delete({ where: { id } });
  return { ok: true, message: "Duyuru silindi." };
}

// ── 5.2 Materyaller ─────────────────────────────

export async function createMaterial(
  v: Viewer,
  input: { title: string; description: string; groupId: string; kind: string; url: string; pgn: string; file: File | null },
): Promise<Result> {
  const title = input.title.trim();
  const groupId = input.groupId || null;
  if (title.length < 2 || title.length > 300) return fail("Başlık 2-300 karakter olmalı.");
  if (!(await canPostTo(v, groupId))) return fail("Bu hedefe materyal ekleyemezsin.");

  let url: string | null = null;
  let pgn: string | null = null;
  if (input.kind === "link") {
    if (!/^https?:\/\/\S+$/i.test(input.url.trim())) return fail("Bağlantı http:// veya https:// ile başlamalı.");
    url = input.url.trim();
  } else if (input.kind === "pgn") {
    pgn = input.pgn.trim();
    if (pgn.length < 2) return fail("PGN boş olamaz.");
    if (pgn.length > 200_000) return fail("PGN çok uzun.");
  } else if (input.kind === "file") {
    if (!input.file) return fail("Dosya seç.");
    const err = validateUpload(input.file);
    if (err) return fail(err);
  } else {
    return fail("Materyal türü seç.");
  }

  const db = dbForClub(v.clubId);
  const m = await db.material.create({
    data: { clubId: v.clubId, title, description: input.description.trim() || null, groupId, url, pgn, createdById: v.userId },
  });
  if (input.kind === "file" && input.file) {
    try {
      await saveFile("materials", v.clubId, m.id, input.file);
      await db.material.update({ where: { id: m.id }, data: { url: `/dosya/materyal/${m.id}` } });
    } catch (e) {
      await db.material.delete({ where: { id: m.id } });
      throw e;
    }
  }
  return { ok: true, message: "Materyal eklendi." };
}

export async function deleteMaterial(v: Viewer, id: string): Promise<Result> {
  const m = await dbForClub(v.clubId).material.findFirst({ where: { id } });
  if (!m) return fail("Materyal bulunamadı.");
  if (!canEdit(v, m.createdById)) return fail("Bu materyali silemezsin.");
  await dbForClub(v.clubId).material.delete({ where: { id } });
  await deleteStoredFile("materials", v.clubId, id);
  return { ok: true, message: "Materyal silindi." };
}
