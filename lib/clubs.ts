// lib/clubs.ts
// Kullanıcının üye olduğu kulüpler.
//
// İSTİSNA (CLAUDE.md kural 1): Burada tek bir clubId yok, kullanıcının TÜM kulüplerini
// listelemek gerekiyor (kulüp seçimi için). Bu yüzden düz prisma kullanılıyor, ama sorgu
// her zaman userId ile sınırlı: kullanıcı sadece kendi üyeliklerini görür.

import { cache } from "react";
import { prisma } from "./tenant-db";
import type { Role } from "./constants";

export type UserClub = { clubId: string; name: string; city: string | null; role: Role };

// cache(): aynı istekte layout ve sayfa ayrı ayrı çağırsa da tek sorgu
export const getUserClubs = cache(async (userId: string): Promise<UserClub[]> => {
  const memberships = await prisma.clubMember.findMany({
    where: { userId, isActive: true, club: { isActive: true } },
    select: { role: true, club: { select: { id: true, name: true, city: true } } },
    orderBy: { club: { name: "asc" } },
  });
  return memberships.map((m) => ({
    clubId: m.club.id,
    name: m.club.name,
    city: m.club.city,
    role: m.role as Role,
  }));
});
