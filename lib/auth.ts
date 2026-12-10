// lib/auth.ts
// Sunucu tarafı oturum yardımcıları (Server Component, Server Action, Route Handler içinde kullan).
//
// Not (Cache Components açık): cookie okuyan bir bileşen sayfada <Suspense> içinde olmalı,
// yoksa build hata verir. Örnek: app/page.tsx

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma, dbForClub } from "./tenant-db";
import type { Role } from "./constants";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SEC,
  decryptSession,
  encryptSession,
  type SessionPayload,
} from "./session";

// Oturum varsa içeriğini, yoksa null döner
export async function getSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return decryptSession(token);
}

// Oturum yoksa giriş sayfasına yönlendirir
export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/giris");
  return session;
}

// cache(): aynı istek içinde (layout + sayfa) birden çok çağrılırsa veritabanına tek kez gider.
// Giriş yapmış kullanıcının sayfada gösterilecek bilgileri (şifre hash'i ASLA dönmez)
export const getCurrentUser = cache(async () => {
  const session = await requireSession();
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      username: true,
      name: true,
      isSuperAdmin: true,
      isActive: true,
      mustChangePassword: true,
    },
  });
  // Kullanıcı silinmiş/pasif yapılmışsa eski oturum geçersiz sayılır
  if (!user || !user.isActive) redirect("/giris");
  return user;
});

export type ActiveClub = {
  clubId: string;
  name: string;
  logoUrl: string | null;
  primaryColor: string;
  timezone: string;
  role: Role;
};

// Oturumdaki aktif kulüp + kullanıcının oradaki güncel rolü (veritabanından tekrar kontrol edilir).
// Kulüp seçilmemişse, üyelik kaldırılmışsa veya kulüp pasifse null.
export const getActiveClub = cache(async (): Promise<ActiveClub | null> => {
  const session = await requireSession();
  if (!session.clubId) return null;
  const membership = await dbForClub(session.clubId).clubMember.findUnique({
    where: { clubId_userId: { clubId: session.clubId, userId: session.userId } },
    select: {
      role: true,
      isActive: true,
      club: { select: { name: true, isActive: true, logoUrl: true, primaryColor: true, timezone: true } },
    },
  });
  if (!membership || !membership.isActive || !membership.club.isActive) return null;
  return {
    clubId: session.clubId,
    name: membership.club.name,
    logoUrl: membership.club.logoUrl,
    primaryColor: membership.club.primaryColor,
    timezone: membership.club.timezone,
    role: membership.role as Role,
  };
});

// ─────────────────────────────────────────────
// YETKİ KONTROLÜ (1.4) — her korumalı sayfanın / Server Action'ın EN BAŞINDA çağır.
// Buton gizlemek yetki kontrolü değildir (CLAUDE.md kural 6).
// ─────────────────────────────────────────────

// Geçici şifreyle giren kullanıcı önce şifresini değiştirmeli (3.4)
export async function requirePasswordChanged() {
  const user = await getCurrentUser();
  if (user.mustChangePassword) redirect("/sifre-degistir");
  return user;
}

// Aktif kulüp şart: seçilmemişse kulüp seçim ekranına gönderir
export async function requireActiveClub() {
  await requirePasswordChanged();
  const club = await getActiveClub();
  if (!club) redirect("/kulup-sec");
  return club;
}

// Kullanıcının AKTİF KULÜPTEKİ rolü listede değilse /yetkisiz'e gönderir.
// Rol JWT'den değil veritabanından okunur (rol sonradan değişmiş olabilir).
// Örnek: const { clubId, role } = await requireRole([Role.ADMIN, Role.COACH]);
export async function requireRole(allowed: readonly Role[]) {
  const club = await requireActiveClub();
  if (!allowed.includes(club.role)) redirect("/yetkisiz");
  return club;
}

// Sadece süper admin (platform sahibi)
export async function requireSuperAdmin() {
  const user = await requirePasswordChanged();
  if (!user.isSuperAdmin) redirect("/yetkisiz");
  return user;
}

// Kulüp içi işlemler için "kim, hangi kulüpte, hangi rolde" (rol veritabanından)
export async function getViewer(allowed?: readonly Role[]) {
  const club = allowed ? await requireRole(allowed) : await requireActiveClub();
  const user = await getCurrentUser();
  return { clubId: club.clubId, userId: user.id, role: club.role, tz: club.timezone, name: user.name };
}

// Oturumdaki kulübe kilitli veritabanı erişimi: bütün sorgulara otomatik WHERE clubId = ... eklenir.
// Örnek: const db = await getClubDb(); const groups = await db.group.findMany();
export async function getClubDb() {
  const { clubId } = await requireActiveClub();
  return dbForClub(clubId);
}

// Sadece Server Action / Route Handler içinden çağrılabilir (cookie yazmak)
export async function createSession(payload: SessionPayload) {
  const token = await encryptSession(payload);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // JavaScript okuyamaz → XSS ile çalınamaz
    // Canlıda sadece HTTPS. İstisna: ALLOW_HTTP=1 → yerel ağ denemesi (HTTPS yok). İnternete açık sunucuda KULLANMA:
    // şifresiz HTTP'de oturum anahtarı aynı ağdaki biri tarafından okunabilir.
    secure: process.env.NODE_ENV === "production" && process.env.ALLOW_HTTP !== "1",
    sameSite: "lax", // başka sitelerden gelen form gönderimlerinde cookie gitmez
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
