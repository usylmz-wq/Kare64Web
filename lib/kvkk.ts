// lib/kvkk.ts — 11.5 KVKK: veli onayı ve veri silme (anonimleştirme)
//
// Kullanıcı silinmez (kural 3, ilişkiler NoAction); kişisel veriler geri dönüşsüz silinir/değiştirilir.
// Oyun, yoklama ve puan kayıtları istatistik için kalır ama artık kimseyle eşleşmez ("Silinmiş üye").

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma, dbForClub } from "./tenant-db";
import { Role } from "./constants";
import { deleteStoredFile } from "./storage";
import { getMember } from "./members";
import type { Result } from "./members";

const fail = (error: string): Result => ({ ok: false, error });
const ADULT_AGE = 18;

export function isMinor(birthYear: number | null, now = new Date()) {
  return birthYear === null || now.getFullYear() - birthYear < ADULT_AGE; // yaş bilinmiyorsa çocuk say
}

// Veli, bu kulüpte kendisine bağlı öğrenci için onay verir
export async function giveParentConsent(clubId: string, parentId: string, studentId: string): Promise<Result> {
  const link = await dbForClub(clubId).clubMember.findFirst({
    where: { userId: studentId, role: Role.STUDENT, user: { parentLinks: { some: { parentId } } } },
  });
  if (!link) return fail("Bu öğrenci için onay veremezsin.");
  await prisma.user.update({ where: { id: studentId }, data: { parentConsentAt: new Date() } });
  return { ok: true, message: "Onayınız kaydedildi. Teşekkürler." };
}

export async function anonymizeMember(clubId: string, actorUserId: string, memberId: string): Promise<Result> {
  const m = await getMember(clubId, memberId);
  if (!m) return fail("Üye bulunamadı.");
  if (m.user.id === actorUserId) return fail("Kendi hesabını buradan silemezsin.");
  if (m.user.isSuperAdmin) return fail("Bu hesap buradan silinemez.");
  // Başka kulüplere de üyeyse bu kulübün yöneticisi tüm hesabı silemez (platform yöneticisine iletilir)
  const otherClubs = await prisma.clubMember.count({ where: { userId: m.user.id, isActive: true, clubId: { not: clubId } } });
  if (otherClubs > 0) return fail("Bu kullanıcı başka kulüplere de üye. Silme talebini platform yöneticisi yapmalı.");

  const id = m.user.id;
  const submissions = await prisma.submission.findMany({ where: { studentId: id }, select: { id: true, clubId: true } });
  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: {
        name: "Silinmiş üye",
        username: `silinmis-${id}`.slice(0, 50),
        email: null, birthYear: null, ukdRating: null, fideId: null, licenseNo: null, lichessUsername: null,
        parentConsentAt: null, mustChangePassword: false, isActive: false,
        passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10), // kimse giriş yapamaz
      },
    }),
    prisma.clubMember.updateMany({ where: { userId: id }, data: { isActive: false } }),
    prisma.parentLink.deleteMany({ where: { OR: [{ parentId: id }, { studentId: id }] } }),
    prisma.groupMember.deleteMany({ where: { userId: id } }),
    // Ödev teslimlerindeki serbest metin kişisel veri içerebilir
    prisma.submission.updateMany({ where: { studentId: id }, data: { content: null, pgn: null, feedback: null, fileUrl: null } }),
  ]);
  await Promise.all(submissions.map((s) => deleteStoredFile("submissions", s.clubId, s.id)));
  return { ok: true, message: "Kişisel veriler silindi; hesap anonimleştirildi." };
}
