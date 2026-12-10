// lib/simuls.ts
// 17.6 Simultane: eğitmen (veya yönetici) aynı anda birden çok öğrenciyle oynar.
// - Her tahta ayrı bir Game kaydıdır (simulId ile bağlı) → hamle doğrulama, kayıt, PGN canlı oyunla aynı.
// - Saatsiz (initialSec = 0) ve puansız. İptal ve bağlantı kopması kuralları uygulanmaz (lib/live/socket-server.ts).
// - Öğrenci kendi tahtasını normal oyun odasında (/oyna/<id>) oynar; eğitmen hepsini /simultane/<id> sayfasından.

import { dbForClub, prisma } from "./tenant-db";
import { GameResult, GameStatus, Role, parseClubSettings } from "./constants";
import type { Viewer } from "./content";
import type { Result } from "./members";

const fail = (error: string): Result => ({ ok: false, error });
export const MAX_BOARDS = 30;

// Eğitmen sadece kendi sınıflarının öğrencileriyle, yönetici herkesle simultane açar
export async function createSimul(
  v: Viewer,
  input: { name: string; hostColor: string; studentIds: string[] },
): Promise<Result & { id?: string }> {
  if (v.role !== Role.ADMIN && v.role !== Role.COACH) return fail("Yetkin yok.");
  if (!(await liveGamesOn(v.clubId))) return fail("Canlı oyun bu kulüpte kapalı. Kulüp ayarlarından açılabilir.");
  const name = input.name.trim().slice(0, 200) || "Simultane";
  const hostColor = input.hostColor === "b" ? "b" : "w";
  const ids = [...new Set(input.studentIds)].filter((id) => id && id !== v.userId);
  if (ids.length === 0) return fail("En az bir öğrenci seç.");
  if (ids.length > MAX_BOARDS) return fail(`En fazla ${MAX_BOARDS} tahta olabilir.`);

  const db = dbForClub(v.clubId);
  const students = await db.clubMember.findMany({
    where: {
      userId: { in: ids }, role: Role.STUDENT, isActive: true,
      ...(v.role === Role.COACH ? { user: { memberships: { some: { group: { coachId: v.userId } } } } } : {}),
    },
    select: { userId: true },
  });
  if (students.length !== ids.length) return fail("Seçilen öğrencilerden bazıları senin sınıflarında değil.");

  // Başka bir canlı oyunda olan öğrenci simultaneye alınmaz (lobide meydan okuma kuralıyla aynı)
  const busy = await db.game.findMany({
    where: { status: GameStatus.ACTIVE, OR: [{ whiteId: { in: ids } }, { blackId: { in: ids } }] },
    select: { white: { select: { id: true, name: true } }, black: { select: { id: true, name: true } } },
  });
  if (busy.length) {
    const names = new Set(busy.flatMap((g) => [g.white, g.black]).filter((u) => ids.includes(u.id)).map((u) => u.name));
    return fail(`Şu an başka bir oyunda: ${[...names].join(", ")}`);
  }

  const now = new Date();
  const simul = await prisma.$transaction(async (tx) => {
    const s = await tx.simul.create({ data: { clubId: v.clubId, name, hostId: v.userId, hostColor } });
    await tx.game.createMany({
      data: ids.map((id) => ({
        clubId: v.clubId,
        simulId: s.id,
        whiteId: hostColor === "w" ? v.userId : id,
        blackId: hostColor === "w" ? id : v.userId,
        initialSec: 0, incrementSec: 0, rated: false, // saatsiz, puansız
        status: GameStatus.ACTIVE,
        whiteTimeMs: 0, blackTimeMs: 0,
        startedAt: now,
      })),
    });
    return s;
  });
  return { ok: true, message: "Simultane başladı.", id: simul.id };
}

// Simultane canlı oyun altyapısını kullanır: kulüp canlı oyunu kapattıysa açılamaz
export async function liveGamesOn(clubId: string) {
  const club = await prisma.club.findUnique({ where: { id: clubId }, select: { settings: true } });
  return parseClubSettings(club?.settings).liveGames !== false;
}

export async function findSimul(clubId: string, id: string) {
  return dbForClub(clubId).simul.findFirst({
    where: { id },
    include: {
      host: { select: { name: true } },
      games: {
        select: { id: true, status: true, result: true, whiteId: true, blackId: true, white: { select: { name: true } }, black: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

// Simultane sonucu (eğitmen açısından): kazandı / berabere / kaybetti / sürüyor
export function simulScore(s: { hostColor: string; games: { status: string; result: string | null }[] }) {
  let win = 0, draw = 0, loss = 0, active = 0;
  for (const g of s.games) {
    if (g.status === GameStatus.ACTIVE) active++;
    else if (g.result === GameResult.DRAW) draw++;
    else if (g.result === (s.hostColor === "w" ? GameResult.WHITE_WIN : GameResult.BLACK_WIN)) win++;
    else if (g.result) loss++;
  }
  return { win, draw, loss, active };
}
