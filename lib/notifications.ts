// lib/notifications.ts — 10.5 Bildirimler
// Ayrı tablo yok: son 14 günün ödev/turnuva/duyuru/yıldız kayıtlarından hesaplanır.
// "Okundu" bilgisi cookie'de (bildirim_okundu = zaman damgası) tutulur.

import { dbForClub, prisma } from "./tenant-db";
import { activeMirrors } from "./mirror";
import { AssignmentType, GameStatus, Role, StarReason, StarReasonLabel, TournamentStatus } from "./constants";
import { assignmentWhere } from "./assignments";
import { contentWhere, type Viewer } from "./content";
import { daysAgo } from "./time";

export const SEEN_COOKIE = "bildirim_okundu";
export type Notification = { id: string; text: string; href: string; at: number; urgent?: boolean };

export async function getNotifications(v: Viewer): Promise<Notification[]> {
  const db = dbForClub(v.clubId);
  const since = daysAgo(14);
  const [assignments, tournaments, announcements, tourGame, stars] = await Promise.all([
    db.assignment.findMany({
      where: { AND: [await assignmentWhere(v), { createdAt: { gte: since } }, v.role === Role.STUDENT ? { submissions: { none: { studentId: v.userId } } } : { createdById: { not: v.userId } }] },
      select: { id: true, title: true, type: true, createdAt: true },
      take: 10,
    }),
    db.tournament.findMany({
      where: { status: TournamentStatus.REGISTRATION, createdAt: { gte: since } },
      select: { id: true, name: true, createdAt: true },
      take: 5,
    }),
    db.announcement.findMany({
      where: { AND: [await contentWhere(v), { createdAt: { gte: since } }, { authorId: { not: v.userId } }] },
      select: { id: true, title: true, createdAt: true },
      take: 10,
    }),
    // Başlamış turnuva veya simultane (17.6) oyunu (her zaman en üstte)
    db.game.findFirst({
      where: { status: GameStatus.ACTIVE, OR: [{ pairingId: { not: null } }, { simulId: { not: null } }], AND: { OR: [{ whiteId: v.userId }, { blackId: v.userId }] } },
      select: { id: true, createdAt: true, simulId: true },
    }),
    // 16.3: öğrencinin kazandığı yıldızlar
    v.role === Role.STUDENT
      ? db.starAward.findMany({ where: { studentId: v.userId, createdAt: { gte: since } }, select: { id: true, reason: true, createdAt: true }, take: 10 })
      : [],
  ]);
  const items: Notification[] = [
    ...assignments.map((a) => ({ id: `a:${a.id}`, text: `${a.type === AssignmentType.PUZZLES ? "Yeni bulmaca ödevi" : a.type === AssignmentType.EXAM ? "Yeni sınav" : "Yeni ödev"}: ${a.title}`, href: `/odevler/${a.id}`, at: a.createdAt.getTime() })),
    ...tournaments.map((t) => ({ id: `t:${t.id}`, text: `Turnuva kaydı açık: ${t.name}`, href: `/turnuvalar/${t.id}`, at: t.createdAt.getTime() })),
    ...announcements.map((a) => ({ id: `d:${a.id}`, text: `Duyuru: ${a.title}`, href: "/duyurular", at: a.createdAt.getTime() })),
    ...stars.map((s) => ({ id: `s:${s.id}`, text: `⭐ Yıldız kazandın: ${StarReasonLabel[s.reason as StarReason] ?? s.reason}`, href: "/yildizlar", at: s.createdAt.getTime() })),
  ].sort((x, y) => y.at - x.at);
  if (tourGame) items.unshift({ id: `g:${tourGame.id}`, text: tourGame.simulId ? "Simultane başladı — tahtana git" : "Turnuva oyunun başladı — oynamaya git", href: tourGame.simulId ? `/simultane/${tourGame.simulId}` : `/oyna/${tourGame.id}`, at: tourGame.createdAt.getTime(), urgent: true });
  // 23.9 Öğrencinin sınıfında şu an yansıtılan ders (en üstte)
  if (v.role === Role.STUDENT) {
    const groups = await prisma.groupMember.findMany({ where: { userId: v.userId, group: { clubId: v.clubId, isActive: true } }, select: { groupId: true } });
    for (const m of activeMirrors(v.clubId, groups.map((x) => x.groupId))) {
      items.unshift({ id: `m:${m.lessonId}`, text: `📡 Canlı ders: ${m.groupName} — izlemek için tıkla`, href: `/canli/${m.lessonId}`, at: m.startedAt, urgent: true });
    }
  }
  return items.slice(0, 15);
}

// Canlı bildirim: Socket.io sunucusu (server.ts) aynı süreçte globalThis'e kendini koyar.
// Next.js derlemesi ayrı modül kopyası kullandığı için doğrudan import yerine globalThis kullanılır.
type Emitter = { to: (room: string) => { emit: (ev: string, data: unknown) => void } };
export function notifyClub(clubId: string, text: string) {
  const io = (globalThis as { __kare64io?: Emitter }).__kare64io;
  io?.to(`club:${clubId}`).emit("notify", { text });
}
