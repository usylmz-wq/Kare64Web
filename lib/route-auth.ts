// lib/route-auth.ts
// Route Handler'larda (yönlendirme yerine HTTP durum kodu dönmek için) oturumdan aktif kulübü çözer.

import { prisma, dbForClub } from "./tenant-db";
import type { SessionPayload } from "./session";

export async function getActiveClubForRoute(session: SessionPayload) {
  if (!session.clubId) return null;
  const [user, m] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.userId }, select: { isActive: true, mustChangePassword: true } }),
    dbForClub(session.clubId).clubMember.findUnique({
      where: { clubId_userId: { clubId: session.clubId, userId: session.userId } },
      select: { role: true, isActive: true, club: { select: { isActive: true } } },
    }),
  ]);
  if (!user?.isActive || user.mustChangePassword || !m?.isActive || !m.club.isActive) return null;
  return { clubId: session.clubId, userId: session.userId, role: m.role };
}
