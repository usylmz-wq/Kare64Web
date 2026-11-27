// lib/tournament/service.ts
// Faz 9 iş mantığı (veritabanı). Round / Pairing / TournamentPlayer'da clubId yok →
// her işlemde önce turnuvanın bu kulübe ait olduğu dbForClub ile doğrulanır (kural 1).

import { prisma, dbForClub } from "../tenant-db";
import { GameStatus, PairingResult, Role, RoundStatus, TournamentFormat, TournamentStatus } from "../constants";
import { eloChanges } from "../live/elo";
import { isDateKey, isTime, zonedToUtc } from "../time";
import type { Viewer } from "../content";
import type { Result } from "../members";
import { points, roundRobinRounds, standings, swissPairing, type Pair, type SwissPlayer } from "./pairing";

const fail = (error: string): Result => ({ ok: false, error });
const ok = (message: string): Result => ({ ok: true, message });
const isStaff = (v: Viewer) => v.role === Role.ADMIN || v.role === Role.COACH;

export async function findTournament(clubId: string, id: string) {
  return dbForClub(clubId).tournament.findFirst({ where: { id } });
}

async function managed(v: Viewer, id: string) {
  if (!isStaff(v)) return null;
  return findTournament(v.clubId, id);
}

// ── 9.1 Oluşturma + kayıt ───────────────────────

export async function createTournament(
  v: Viewer, tz: string,
  input: { name: string; format: string; roundCount: string; initialMin: string; incrementSec: string; isOnline: boolean; isRated: boolean; startDate: string; startTime: string },
): Promise<Result & { id?: string }> {
  if (!isStaff(v)) return fail("Turnuva oluşturma yetkin yok.");
  const name = input.name.trim();
  if (name.length < 2 || name.length > 200) return fail("Turnuva adı 2-200 karakter olmalı.");
  if (input.format !== TournamentFormat.SWISS && input.format !== TournamentFormat.ROUND_ROBIN) return fail("Format seç.");
  const roundCount = Number(input.roundCount || 0);
  if (input.format === TournamentFormat.SWISS && !(Number.isInteger(roundCount) && roundCount >= 1 && roundCount <= 15)) return fail("İsviçre için tur sayısı 1-15 olmalı.");
  const initialSec = Math.round(Number(input.initialMin) * 60);
  const incrementSec = Number(input.incrementSec || 0);
  if (!(initialSec >= 60 && initialSec <= 7200)) return fail("Süre 1-120 dakika olmalı.");
  if (!(Number.isInteger(incrementSec) && incrementSec >= 0 && incrementSec <= 60)) return fail("Artış 0-60 saniye olmalı.");
  let startsAt: Date | null = null;
  if (input.startDate) {
    if (!isDateKey(input.startDate) || (input.startTime && !isTime(input.startTime))) return fail("Başlangıç tarihi geçersiz.");
    startsAt = zonedToUtc(input.startDate, input.startTime || "10:00", tz);
  }
  const t = await dbForClub(v.clubId).tournament.create({
    data: {
      clubId: v.clubId, name, format: input.format, status: TournamentStatus.REGISTRATION,
      roundCount: input.format === TournamentFormat.ROUND_ROBIN ? 0 : roundCount, // RR: başlarken hesaplanır
      initialSec, incrementSec, isOnline: input.isOnline, isRated: input.isRated, startsAt, createdById: v.userId,
    },
  });
  return { ok: true, message: "Turnuva oluşturuldu.", id: t.id };
}

// Kayıt: öğrenci kendini, yönetici/eğitmen herhangi bir aktif öğrenci/eğitmeni ekler
export async function register(v: Viewer, tournamentId: string, userId: string): Promise<Result> {
  const t = await findTournament(v.clubId, tournamentId);
  if (!t) return fail("Turnuva bulunamadı.");
  if (t.status !== TournamentStatus.REGISTRATION) return fail("Kayıtlar kapalı.");
  if (userId !== v.userId && !isStaff(v)) return fail("Sadece kendini kaydedebilirsin.");
  const m = await dbForClub(v.clubId).clubMember.findFirst({ where: { userId, isActive: true, role: { in: [Role.STUDENT, Role.COACH] } } });
  if (!m) return fail("Bu kişi turnuvaya katılamaz.");
  await prisma.tournamentPlayer.upsert({
    where: { tournamentId_userId: { tournamentId, userId } },
    update: { withdrawn: false },
    create: { tournamentId, userId },
  });
  return ok("Kayıt yapıldı.");
}

export async function unregister(v: Viewer, tournamentId: string, userId: string): Promise<Result> {
  const t = await findTournament(v.clubId, tournamentId);
  if (!t) return fail("Turnuva bulunamadı.");
  if (userId !== v.userId && !isStaff(v)) return fail("Yetkin yok.");
  if (t.status === TournamentStatus.REGISTRATION) {
    await prisma.tournamentPlayer.deleteMany({ where: { tournamentId, userId } });
  } else {
    // Başladıysa silinmez, çekilmiş sayılır (sonraki turlarda eşlenmez)
    await prisma.tournamentPlayer.updateMany({ where: { tournamentId, userId }, data: { withdrawn: true } });
  }
  return ok("Kayıt kaldırıldı.");
}

// ── 9.2 / 9.3 / 9.4 Turu başlat ─────────────────

async function players(tournamentId: string) {
  return prisma.tournamentPlayer.findMany({
    where: { tournamentId },
    include: { user: { select: { name: true } } },
    orderBy: [{ seed: "asc" }],
  });
}

// Eşlendirme gücü: kulüp üyesi → kulüp puanı; misafir (Faz 15) → UKD puanı, yoksa 1000
async function playerRatings(clubId: string, userIds: string[]) {
  const [members, users] = await Promise.all([
    dbForClub(clubId).clubMember.findMany({ where: { userId: { in: userIds } }, select: { userId: true, rating: true } }),
    prisma.user.findMany({ where: { id: { in: userIds }, isGuest: true }, select: { id: true, ukdRating: true } }),
  ]);
  const map = new Map<string, number>(users.map((u) => [u.id, u.ukdRating ?? 1000]));
  for (const m of members) map.set(m.userId, m.rating);
  return map;
}

async function allPairings(tournamentId: string) {
  return prisma.pairing.findMany({ where: { round: { tournamentId } }, include: { round: { select: { number: true } } } });
}

export async function startNextRound(v: Viewer, tournamentId: string): Promise<Result> {
  const t = await managed(v, tournamentId);
  if (!t) return fail("Bu turnuvayı yönetme yetkin yok.");
  if (t.status !== TournamentStatus.REGISTRATION && t.status !== TournamentStatus.RUNNING) return fail("Turnuva devam etmiyor.");

  const rounds = await prisma.round.findMany({ where: { tournamentId }, orderBy: { number: "asc" }, include: { pairings: true } });
  const last = rounds.at(-1);
  if (last && last.pairings.some((p) => !p.result)) return fail("Önceki turda sonucu girilmemiş eşleşme var.");

  let tps = await players(tournamentId);
  const db = dbForClub(v.clubId);

  // İlk tur: sıralama (seed) kulüp puanına göre, round robin için tur sayısı belirlenir
  let roundCount = t.roundCount;
  if (!last) {
    if (tps.length < 2) return fail("En az 2 oyuncu gerekli.");
    const r = await playerRatings(v.clubId, tps.map((p) => p.userId));
    const seeded = [...tps].sort((a, b) => (r.get(b.userId) ?? 0) - (r.get(a.userId) ?? 0));
    await prisma.$transaction(seeded.map((p, i) => prisma.tournamentPlayer.update({ where: { tournamentId_userId: { tournamentId, userId: p.userId } }, data: { seed: i + 1 } })));
    tps = await players(tournamentId);
    if (t.format === TournamentFormat.ROUND_ROBIN) roundCount = tps.length % 2 === 0 ? tps.length - 1 : tps.length;
  }
  const number = (last?.number ?? 0) + 1;
  if (number > roundCount) return fail("Tüm turlar oynandı. Turnuvayı bitirebilirsin.");

  const active = tps.filter((p) => !p.withdrawn);
  let pairs: Pair[];
  if (t.format === TournamentFormat.ROUND_ROBIN) {
    // RR çekilen oyuncuyu da listede tutar (tablo bozulmasın); çekilenin maçı hükmen kaybedilir
    pairs = roundRobinRounds(tps.map((p) => p.userId))[number - 1];
  } else {
    const history = await allPairings(tournamentId);
    const rmap = await playerRatings(v.clubId, active.map((p) => p.userId));
    const table = new Map(standings(tps.map((p) => p.userId), history.map((h) => ({ whiteId: h.whiteId, blackId: h.blackId, result: h.result }))).map((s) => [s.id, s.score]));
    const sp: SwissPlayer[] = active.map((p) => {
      const mine = history.filter((h) => h.whiteId === p.userId || h.blackId === p.userId).sort((a, b) => a.round.number - b.round.number);
      const played = mine.filter((h) => h.blackId);
      const lastGame = played.at(-1);
      return {
        id: p.userId, score: table.get(p.userId) ?? 0, rating: rmap.get(p.userId) ?? 0,
        opponents: new Set(played.map((h) => (h.whiteId === p.userId ? h.blackId! : h.whiteId))),
        colorDiff: played.filter((h) => h.whiteId === p.userId).length - played.filter((h) => h.blackId === p.userId).length,
        lastColor: lastGame ? (lastGame.whiteId === p.userId ? "w" : "b") : null,
        hadBye: mine.some((h) => !h.blackId),
      };
    });
    pairs = swissPairing(sp);
  }

  const withdrawn = new Set(tps.filter((p) => p.withdrawn).map((p) => p.userId));
  const round = await prisma.round.create({ data: { tournamentId, number, status: RoundStatus.ACTIVE } });
  if (!last) await db.tournament.update({ where: { id: tournamentId }, data: { status: TournamentStatus.RUNNING, roundCount } });

  for (const [i, p] of pairs.entries()) {
    // Bay, veya çekilmiş oyuncu: sonuç hemen yazılır
    const result = !p.black ? PairingResult.BYE
      : withdrawn.has(p.white) && withdrawn.has(p.black) ? PairingResult.DRAW
      : withdrawn.has(p.white) ? PairingResult.WHITE_FORFEIT
      : withdrawn.has(p.black) ? PairingResult.BLACK_FORFEIT : null;
    const pairing = await prisma.pairing.create({ data: { roundId: round.id, board: i + 1, whiteId: p.white, blackId: p.black, result } });
    // 9.4 Online turnuva: oyunlar otomatik açılır (oyuncular lobiye girince yönlendirilir)
    if (t.isOnline && !result && p.black) {
      await db.game.create({
        data: {
          clubId: v.clubId, whiteId: p.white, blackId: p.black, pairingId: pairing.id,
          initialSec: t.initialSec, incrementSec: t.incrementSec, rated: t.isRated, status: GameStatus.ACTIVE,
          whiteTimeMs: t.initialSec * 1000, blackTimeMs: t.initialSec * 1000,
        },
      });
    }
  }
  await recompute(tournamentId);
  return ok(`${number}. tur başladı (${pairs.length} masa).`);
}

// ── 9.5 Elle sonuç girişi (yüz yüze turnuva; online'da oyun bitmediyse yönetici düzeltmesi) ──

const RESULTS = [PairingResult.WHITE_WIN, PairingResult.BLACK_WIN, PairingResult.DRAW, PairingResult.WHITE_FORFEIT, PairingResult.BLACK_FORFEIT] as string[];

export async function setPairingResult(v: Viewer, pairingId: string, result: string): Promise<Result> {
  if (!RESULTS.includes(result)) return fail("Geçersiz sonuç.");
  const p = await prisma.pairing.findUnique({ where: { id: pairingId }, include: { round: true, games: { select: { id: true, status: true, moves: true } } } });
  if (!p || !p.blackId) return fail("Eşleşme bulunamadı.");
  const t = await managed(v, p.round.tournamentId); // turnuva bu kulübün mü + yetki
  if (!t || t.status !== TournamentStatus.RUNNING) return fail("Bu turnuvayı yönetme yetkin yok.");
  const live = p.games.filter((g) => g.status === GameStatus.ACTIVE);
  // Oynanmakta olan oyun (en az 2 hamle) elle bitirilemez; hiç başlamamışsa (oyuncu gelmedi) iptal edilip sonuç yazılır
  if (live.some((g) => g.moves.split(" ").filter(Boolean).length >= 2)) return fail("Online oyun hâlâ devam ediyor.");
  if (live.length) {
    await prisma.game.updateMany({ where: { id: { in: live.map((g) => g.id) } }, data: { status: GameStatus.ABORTED, endedAt: new Date() } });
  }
  await prisma.pairing.update({ where: { id: pairingId }, data: { result } });
  await recompute(t.id);
  return ok("Sonuç kaydedildi.");
}

// Online oyun bitince Socket.io sunucusu çağırır (lib/live/socket-server.ts)
export async function onTournamentGameFinished(pairingId: string, gameResult: string | null) {
  const map: Record<string, string> = { WHITE_WIN: PairingResult.WHITE_WIN, BLACK_WIN: PairingResult.BLACK_WIN, DRAW: PairingResult.DRAW };
  const result = gameResult ? map[gameResult] : null;
  if (!result) return;
  const p = await prisma.pairing.update({ where: { id: pairingId }, data: { result }, include: { round: true } });
  await recompute(p.round.tournamentId);
}

// Puan tablosunu TournamentPlayer'a yaz, biten turları kapat
export async function recompute(tournamentId: string) {
  const [tps, recs, rounds] = await Promise.all([
    prisma.tournamentPlayer.findMany({ where: { tournamentId }, select: { userId: true } }),
    allPairings(tournamentId),
    prisma.round.findMany({ where: { tournamentId }, include: { pairings: { select: { result: true } } } }),
  ]);
  const table = standings(tps.map((p) => p.userId), recs.map((r) => ({ whiteId: r.whiteId, blackId: r.blackId, result: r.result })));
  await prisma.$transaction([
    ...table.map((s) => prisma.tournamentPlayer.update({
      where: { tournamentId_userId: { tournamentId, userId: s.id } },
      data: { score: s.score, tiebreak1: s.buchholz, tiebreak2: s.sb },
    })),
    ...rounds.filter((r) => r.status !== RoundStatus.FINISHED && r.pairings.every((p) => p.result))
      .map((r) => prisma.round.update({ where: { id: r.id }, data: { status: RoundStatus.FINISHED } })),
  ]);
}

// ── 9.6 Turnuvayı bitir (+ yüz yüze puanlı turnuvada ELO) ──
export async function finishTournament(v: Viewer, tournamentId: string): Promise<Result> {
  const t = await managed(v, tournamentId);
  if (!t || t.status !== TournamentStatus.RUNNING) return fail("Turnuva devam etmiyor.");
  const recs = await prisma.pairing.findMany({ where: { round: { tournamentId } }, include: { round: true }, orderBy: [{ round: { number: "asc" } }, { board: "asc" }] });
  if (recs.some((r) => !r.result)) return fail("Sonucu girilmemiş eşleşme var.");
  await recompute(tournamentId);

  // Online oyunların puanı her oyunda zaten güncellendi. Yüz yüze puanlı turnuvada tur tur hesaplanır.
  if (t.isRated && !t.isOnline) {
    const db = dbForClub(v.clubId);
    for (const r of recs) {
      if (!r.blackId || r.result === PairingResult.BYE || r.result === PairingResult.WHITE_FORFEIT || r.result === PairingResult.BLACK_FORFEIT) continue;
      const pts = points(r.result)!;
      const [w, b] = await Promise.all([db.clubMember.findFirst({ where: { userId: r.whiteId } }), db.clubMember.findFirst({ where: { userId: r.blackId } })]);
      if (!w || !b) continue;
      const ch = eloChanges(w.rating, b.rating, pts[0] as 1 | 0.5 | 0);
      await prisma.$transaction([
        prisma.clubMember.update({ where: { id: w.id }, data: { rating: w.rating + ch.white } }),
        prisma.clubMember.update({ where: { id: b.id }, data: { rating: b.rating + ch.black } }),
        prisma.ratingHistory.createMany({ data: [
          { clubId: v.clubId, userId: r.whiteId, rating: w.rating + ch.white, change: ch.white },
          { clubId: v.clubId, userId: r.blackId, rating: b.rating + ch.black, change: ch.black },
        ] }),
      ]);
    }
  }
  await dbForClub(v.clubId).tournament.update({ where: { id: tournamentId }, data: { status: TournamentStatus.FINISHED } });
  return ok("Turnuva bitti.");
}
