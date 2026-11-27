// lib/live/duel.ts — 12.3 Bulmaca Düellosu (Socket.io)
// İki kulüp üyesi aynı bulmaca dizisini aynı anda çözer. Sunucu her cevabı chess.js ile doğrular,
// skoru iki tarafa yayınlar; süre bitince ya da ikisi de elenince (3 hata) kazananı belirler.
// Düellolar kısa olduğu için durum bellekte; sonuç PuzzleRun tablosuna yazılır.

import type { Server, Socket } from "socket.io";
import { prisma, dbForClub } from "../tenant-db";
import { PuzzleRunMode } from "../constants";
import { verifySolution } from "../puzzle-logic";
import { MAX_MISTAKES, pickSequence, type PublicPuzzle } from "../rush";

type Me = { userId: string; name: string; clubId: string };
type PlayerState = { userId: string; name: string; runId: string; index: number; score: number; mistakes: number; out: boolean };
type Duel = { id: string; clubId: string; puzzles: PublicPuzzle[]; startsAt: number; endsAt: number; players: Map<string, PlayerState>; timer: NodeJS.Timeout };
type Invite = { id: string; clubId: string; from: Me; toUserId: string; seconds: number; timer: NodeJS.Timeout };

const START_DELAY_MS = 3000; // 3-2-1 geri sayım
const GRACE_MS = 2000;
const SEQUENCE = 40;
const invites = new Map<string, Invite>();
const duels = new Map<string, Duel>();

type Ack = (r: { ok: boolean; error?: string; id?: string }) => void;
const safeAck = (a: unknown): Ack => (typeof a === "function" ? (a as Ack) : () => {});

const publicScores = (d: Duel) =>
  [...d.players.values()].map(({ userId, name, score, mistakes, index, out }) => ({ userId, name, score, mistakes, index, out }));

async function endDuel(io: Server, d: Duel) {
  if (!duels.delete(d.id)) return;
  clearTimeout(d.timer);
  const [a, b] = [...d.players.values()];
  const cmp = a.score - b.score || b.mistakes - a.mistakes; // önce skor, eşitse az hata
  const result = (p: PlayerState) => (cmp === 0 ? null : (p === a) === cmp > 0);
  const now = new Date();
  await prisma.$transaction(
    [a, b].map((p) => prisma.puzzleRun.update({
      where: { id: p.runId },
      data: { score: p.score, mistakes: p.mistakes, won: result(p), current: null, endedAt: now },
    })),
  );
  io.to(`duel:${d.id}`).emit("duel:end", {
    duelId: d.id,
    scores: publicScores(d),
    winnerId: cmp === 0 ? null : cmp > 0 ? a.userId : b.userId,
  });
  io.in(`duel:${d.id}`).socketsLeave(`duel:${d.id}`);
}

export function registerDuel(io: Server, socket: Socket, me: Me, isOnline: (userId: string) => boolean) {
  socket.on("duel:challenge", (p, ack) => {
    const reply = safeAck(ack);
    const toUserId = String(p?.toUserId ?? "");
    const seconds = [120, 180, 300].includes(Number(p?.seconds)) ? Number(p.seconds) : 180;
    if (toUserId === me.userId) return reply({ ok: false, error: "Kendinle düello yapamazsın." });
    if (!isOnline(toUserId)) return reply({ ok: false, error: "Rakip çevrimiçi değil." });
    const busy = [...duels.values()].some((d) => d.players.has(me.userId) || d.players.has(toUserId));
    if (busy) return reply({ ok: false, error: "Oyunculardan biri şu an düelloda." });
    const id = crypto.randomUUID();
    const timer = setTimeout(() => {
      invites.delete(id);
      io.to(`user:${me.userId}`).to(`user:${toUserId}`).emit("duel:gone", { id, reason: "Süre doldu" });
    }, 60_000);
    invites.set(id, { id, clubId: me.clubId, from: me, toUserId, seconds, timer });
    io.to(`user:${toUserId}`).emit("duel:incoming", { id, from: { userId: me.userId, name: me.name }, seconds });
    reply({ ok: true, id });
  });

  socket.on("duel:decline", (p) => {
    const inv = invites.get(String(p?.id));
    if (!inv || (inv.toUserId !== me.userId && inv.from.userId !== me.userId)) return;
    clearTimeout(inv.timer);
    invites.delete(inv.id);
    io.to(`user:${inv.from.userId}`).to(`user:${inv.toUserId}`).emit("duel:gone", { id: inv.id, reason: inv.toUserId === me.userId ? "Reddedildi" : "İptal edildi" });
  });

  socket.on("duel:accept", async (p, ack) => {
    const reply = safeAck(ack);
    const inv = invites.get(String(p?.id));
    if (!inv || inv.toUserId !== me.userId || inv.clubId !== me.clubId) return reply({ ok: false, error: "Davet geçersiz." });
    clearTimeout(inv.timer);
    invites.delete(inv.id);

    const puzzles = await pickSequence(me.clubId, SEQUENCE);
    if (puzzles.length < 5) return reply({ ok: false, error: "Bulmaca havuzu yetersiz." });
    const id = crypto.randomUUID();
    const startsAt = Date.now() + START_DELAY_MS;
    const endsAt = startsAt + inv.seconds * 1000;
    const db = dbForClub(me.clubId);
    const pair = [inv.from, me];
    const runs = await Promise.all(pair.map((u, i) => db.puzzleRun.create({
      data: { clubId: me.clubId, userId: u.userId, mode: PuzzleRunMode.DUEL, duelId: id, opponentId: pair[1 - i].userId, endsAt: new Date(endsAt), current: puzzles[0].id },
    })));
    const d: Duel = {
      id, clubId: me.clubId, puzzles, startsAt, endsAt,
      players: new Map(pair.map((u, i) => [u.userId, { userId: u.userId, name: u.name, runId: runs[i].id, index: 0, score: 0, mistakes: 0, out: false }])),
      timer: setTimeout(() => void endDuel(io, d), endsAt - Date.now() + GRACE_MS),
    };
    duels.set(id, d);
    for (const u of pair) io.in(`user:${u.userId}`).socketsJoin(`duel:${id}`);
    io.to(`duel:${id}`).emit("duel:start", { duelId: id, puzzles, startsAt, endsAt, serverNow: Date.now(), scores: publicScores(d) });
    reply({ ok: true, id });
  });

  socket.on("duel:answer", async (p, ack) => {
    const reply = safeAck(ack);
    const d = duels.get(String(p?.duelId));
    const ps = d?.players.get(me.userId);
    if (!d || !ps) return reply({ ok: false, error: "Düello bulunamadı." });
    const now = Date.now();
    // Elendiyse, geri sayım bitmeden ya da süre dolduktan sonra cevap kabul edilmez
    if (ps.out || now < d.startsAt - 500 || now > d.endsAt + GRACE_MS) return reply({ ok: false, error: "Şu an cevap verilemez." });
    if (Number(p?.index) !== ps.index) return reply({ ok: false, error: "Sıra dışı cevap." });
    const puzzle = d.puzzles[ps.index];
    const played = Array.isArray(p?.played) ? p.played.slice(0, 30).map(String) : [];
    const correct = verifySolution(puzzle, played);
    ps.index++;
    if (correct) ps.score++;
    else ps.mistakes++;
    if (ps.mistakes >= MAX_MISTAKES || ps.index >= d.puzzles.length) ps.out = true;
    reply({ ok: true });
    io.to(`duel:${d.id}`).emit("duel:score", { duelId: d.id, scores: publicScores(d), last: { userId: me.userId, correct } });
    if ([...d.players.values()].every((x) => x.out)) await endDuel(io, d);
  });
}
