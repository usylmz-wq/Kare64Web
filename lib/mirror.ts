// lib/mirror.ts — 23.9 Canlı derse yansıt: ortak parçalar (Socket.io sunucusu + Next.js sayfaları)
// - Yansıtma oturumları bellekte tutulur (kalıcı veri değil; sunucu yeniden başlarsa öğretmen tekrar başlatır).
//   Next.js derlemesi modüllerin ayrı kopyasını kullandığı için kayıt defteri globalThis üzerinde (notifications.ts gibi).
// - Yetki: yansıtmayı sınıfı yönetebilen (yönetici / sınıfın eğitmeni) başlatır;
//   izlemeyi o sınıftaki öğrenciler ve kulüp personeli yapabilir. Ders bu kulübe ait olmalı (kural 1).

import { Role } from "./constants";
import { canManage, findLesson } from "./groups";
import { prisma } from "./tenant-db";

export type MirrorState = {
  fen: string;
  lastMove: string | null;
  orientation: "white" | "black";
  title: string | null; // bölüm başlığı (ör. "Vezirin hareketi")
  text: string | null; // bölüm açıklaması
  caption: string | null; // ör. "Konu: Vezirin hareketi" ya da "Bota karşı oyun"
  arrows: string[];
};
export type MirrorSession = { lessonId: string; clubId: string; groupId: string; groupName: string; hostUserId: string; startedAt: number; state: MirrorState | null };

const g = globalThis as { __kare64mirror?: Map<string, MirrorSession> };
export const mirrors = (g.__kare64mirror ??= new Map<string, MirrorSession>());

// Bu sınıfların şu an yansıtılan dersleri (bildirim zili için)
export function activeMirrors(clubId: string, groupIds: string[]) {
  return [...mirrors.values()].filter((m) => m.clubId === clubId && groupIds.includes(m.groupId));
}

export async function mirrorAccess(actor: { clubId: string; userId: string; role: string }, lessonId: string) {
  const lesson = await findLesson(actor.clubId, lessonId); // dbForClub → başka kulübün dersi bulunmaz
  if (!lesson) return null;
  const staff = actor.role === Role.ADMIN || actor.role === Role.COACH;
  // GroupMember'da clubId yok → üst kayıt (ders/sınıf) yukarıda bu kulübe ait diye doğrulandı
  const member = !staff && actor.role === Role.STUDENT
    ? !!(await prisma.groupMember.findUnique({ where: { groupId_userId: { groupId: lesson.groupId, userId: actor.userId } }, select: { userId: true } }))
    : false;
  return {
    lesson,
    canHost: canManage({ userId: actor.userId, role: actor.role }, lesson.group),
    canWatch: staff || member,
  };
}

// İstemciden gelen durumu süz (uzunluklar, biçim). Geçersizse null.
const FEN = /^[pnbrqkPNBRQK1-8/]{15,90} [wb] [KQkq-]{1,4} [a-h1-8-]{1,2} \d{1,4} \d{1,4}$/;
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
export function cleanMirrorState(x: unknown): MirrorState | null {
  if (!x || typeof x !== "object") return null;
  const s = x as Record<string, unknown>;
  if (typeof s.fen !== "string" || !FEN.test(s.fen)) return null;
  const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.slice(0, max) : null);
  return {
    fen: s.fen,
    lastMove: typeof s.lastMove === "string" && UCI.test(s.lastMove) ? s.lastMove : null,
    orientation: s.orientation === "black" ? "black" : "white",
    title: str(s.title, 200),
    text: str(s.text, 4000),
    caption: str(s.caption, 200),
    arrows: Array.isArray(s.arrows) ? s.arrows.filter((a): a is string => typeof a === "string" && UCI.test(a)).slice(0, 4) : [],
  };
}
