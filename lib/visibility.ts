// lib/visibility.ts
// Bir kullanıcının aktif kulüpte "kendi" saydığı sınıflar (ders programı, rapor vb. için).
// Yönetici: hepsi · Eğitmen: eğitmeni olduğu · Öğrenci: üyesi olduğu · Veli: çocuklarının sınıfları

import { dbForClub } from "./tenant-db";
import { Role } from "./constants";

export async function visibleGroupIds(clubId: string, userId: string, role: string): Promise<string[]> {
  const db = dbForClub(clubId);
  const where =
    role === Role.ADMIN
      ? {}
      : role === Role.COACH
        ? { coachId: userId }
        : role === Role.STUDENT
          ? { members: { some: { userId } } }
          : { members: { some: { user: { parentLinks: { some: { parentId: userId } } } } } };
  const groups = await db.group.findMany({ where, select: { id: true } });
  return groups.map((g) => g.id);
}
