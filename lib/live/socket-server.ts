// lib/live/socket-server.ts
// Faz 8: Socket.io sunucusu (server.ts içinde, Next.js ile aynı süreçte çalışır).
//
// Güvenlik:
// - Bağlantıda cookie'deki JWT doğrulanır; kullanıcı + aktif kulüp üyeliği veritabanından kontrol edilir (8.2)
// - Socket sadece kendi kulübünün odasına katılır: "club:<id>". Başka kulübün oyununu göremez/oynayamaz.
// - Her hamleyi sunucu chess.js ile doğrular, saati sunucu hesaplar, her hamle DB'ye yazılır (kural 7)

import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { prisma, dbForClub } from "../tenant-db";
import { decryptSession, SESSION_COOKIE } from "../session";
import { GameResult, GameStatus, Role, SimulStatus, Termination, parseClubSettings } from "../constants";
import { eloChanges } from "./elo";
import { applyMove, buildPgn, clocksAt, colorOf, isUntimed, movesOf, rebuild, resultScore, timeoutOutcome, type GameRow } from "./engine";
import { onTournamentGameFinished } from "../tournament/service";
import { registerDuel } from "./duel";
import { registerMirror } from "./mirror";

// Test sırasında kısaltılabilir (ör. LIVE_DISCONNECT_GRACE_MS=3000)
const DISCONNECT_GRACE_MS = Number(process.env.LIVE_DISCONNECT_GRACE_MS ?? 60_000);
const ABORT_IF_NO_MOVE_MS = Number(process.env.LIVE_ABORT_MS ?? 60_000);
const CHALLENGE_TTL_MS = 60_000;
const MIN_INITIAL_SEC = process.env.LIVE_TEST_MODE === "1" ? 2 : 60;

type Me = { userId: string; name: string; clubId: string; role: string; rating: number };
type Challenge = { id: string; clubId: string; from: Me; toUserId: string; initialSec: number; incrementSec: number; rated: boolean; color: "w" | "b" | "random"; timer: NodeJS.Timeout };

const challenges = new Map<string, Challenge>();
const flagTimers = new Map<string, NodeJS.Timeout>(); // gameId → süre bitimi kontrolü
const abandonTimers = new Map<string, NodeJS.Timeout>(); // `${gameId}:${userId}` → bağlantı kopması
const abortTimers = new Map<string, NodeJS.Timeout>(); // gameId → ilk hamle yapılmazsa iptal

let io: Server;

function parseCookie(header: string | undefined, name: string) {
  const m = header?.split(/;\s*/).find((c) => c.startsWith(name + "="));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : undefined;
}

// ── 8.2 Kimlik doğrulama ────────────────────────
async function authenticate(socket: Socket): Promise<Me | null> {
  const session = await decryptSession(parseCookie(socket.handshake.headers.cookie, SESSION_COOKIE));
  if (!session?.clubId) return null;
  const [user, m] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.userId }, select: { name: true, isActive: true, mustChangePassword: true } }),
    dbForClub(session.clubId).clubMember.findUnique({
      where: { clubId_userId: { clubId: session.clubId, userId: session.userId } },
      select: { role: true, rating: true, isActive: true, club: { select: { isActive: true, settings: true } } },
    }),
  ]);
  if (!user?.isActive || user.mustChangePassword || !m?.isActive || !m.club.isActive) return null;
  if (parseClubSettings(m.club.settings).liveGames === false) return null; // kulüp canlı oyunu kapattıysa
  return { userId: session.userId, name: user.name, clubId: session.clubId, role: m.role, rating: m.rating };
}

// ── Çevrimiçi üyeler (8.3) ───────────────────────
function onlineUsers(clubId: string) {
  const seen = new Map<string, { userId: string; name: string; rating: number; role: string }>();
  for (const s of io.sockets.adapter.rooms.get(`club:${clubId}`) ?? []) {
    const me = io.sockets.sockets.get(s)?.data.me as Me | undefined;
    if (me) seen.set(me.userId, { userId: me.userId, name: me.name, rating: me.rating, role: me.role });
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

async function activeGames(clubId: string) {
  const games = await dbForClub(clubId).game.findMany({
    where: { status: GameStatus.ACTIVE },
    select: { id: true, initialSec: true, incrementSec: true, simulId: true, white: { select: { id: true, name: true } }, black: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return games;
}

async function broadcastLobby(clubId: string) {
  io.to(`club:${clubId}`).emit("lobby", { online: onlineUsers(clubId), games: await activeGames(clubId) });
}

// ── Oyun durumu ─────────────────────────────────
async function loadGame(clubId: string, gameId: string) {
  return dbForClub(clubId).game.findFirst({
    where: { id: gameId },
    include: { white: { select: { name: true } }, black: { select: { name: true } } },
  });
}

function connectedPlayers(gameId: string) {
  const ids = new Set<string>();
  for (const s of io.sockets.adapter.rooms.get(`game:${gameId}`) ?? []) {
    const me = io.sockets.sockets.get(s)?.data.me as Me | undefined;
    if (me) ids.add(me.userId);
  }
  return ids;
}

type LoadedGame = NonNullable<Awaited<ReturnType<typeof loadGame>>>;

async function gameState(g: LoadedGame) {
  const now = Date.now();
  const [wm, bm] = await Promise.all([
    dbForClub(g.clubId).clubMember.findFirst({ where: { userId: g.whiteId }, select: { rating: true } }),
    dbForClub(g.clubId).clubMember.findFirst({ where: { userId: g.blackId }, select: { rating: true } }),
  ]);
  const clocks = clocksAt(g, now);
  const chess = rebuild(g);
  const connected = connectedPlayers(g.id);
  return {
    id: g.id,
    white: { id: g.whiteId, name: g.white.name, rating: wm?.rating ?? null, connected: connected.has(g.whiteId) },
    black: { id: g.blackId, name: g.black.name, rating: bm?.rating ?? null, connected: connected.has(g.blackId) },
    fen: g.fen,
    moves: movesOf(g),
    san: chess.history(),
    turn: chess.turn(),
    clocks,
    running: g.status === GameStatus.ACTIVE && !!g.lastMoveAt,
    serverNow: now,
    initialSec: g.initialSec,
    untimed: isUntimed(g),
    simulId: g.simulId,
    incrementSec: g.incrementSec,
    rated: g.rated,
    status: g.status,
    result: g.result,
    termination: g.termination,
    drawOfferBy: g.drawOfferBy,
    ratingChanges: { white: g.whiteRatingChange, black: g.blackRatingChange },
    disconnectGraceMs: DISCONNECT_GRACE_MS,
  };
}

async function pushState(clubId: string, gameId: string) {
  const g = await loadGame(clubId, gameId);
  if (g) io.to(`game:${gameId}`).emit("game:state", await gameState(g));
}

// ── Oyun bitişi + 8.8 ELO ───────────────────────
async function finishGame(clubId: string, gameId: string, result: string, termination: string) {
  clearGameTimers(gameId);
  const db = dbForClub(clubId);
  const g = await loadGame(clubId, gameId);
  if (!g || g.status !== GameStatus.ACTIVE) return;

  let changes: { white: number; black: number } | null = null;
  const ratedGame = g.rated; // terk / bağlantı kopması da puanlı sonuçtur; iptal (ABORTED) buraya gelmez
  const [wm, bm] = await Promise.all([
    db.clubMember.findFirst({ where: { userId: g.whiteId } }),
    db.clubMember.findFirst({ where: { userId: g.blackId } }),
  ]);
  if (ratedGame && wm && bm) changes = eloChanges(wm.rating, bm.rating, resultScore(result));

  const pgn = buildPgn(g, { white: g.white.name, black: g.black.name }, result);
  await prisma.$transaction(async (tx) => {
    // Durum koşullu güncelleme: aynı anda iki bitiş olayı gelirse sadece biri işlenir
    const upd = await tx.game.updateMany({
      where: { id: gameId, clubId, status: GameStatus.ACTIVE },
      data: {
        status: GameStatus.FINISHED, result, termination, endedAt: new Date(), pgn, drawOfferBy: null,
        whiteRatingChange: changes?.white ?? null, blackRatingChange: changes?.black ?? null,
        ...(g.lastMoveAt ? clocksPatch(g) : {}),
      },
    });
    if (upd.count === 0 || !changes || !wm || !bm) return;
    await tx.clubMember.update({ where: { id: wm.id }, data: { rating: wm.rating + changes.white } });
    await tx.clubMember.update({ where: { id: bm.id }, data: { rating: bm.rating + changes.black } });
    await tx.ratingHistory.createMany({
      data: [
        { clubId, userId: g.whiteId, rating: wm.rating + changes.white, change: changes.white, gameId },
        { clubId, userId: g.blackId, rating: bm.rating + changes.black, change: changes.black, gameId },
      ],
    });
  });
  // 9.4 Turnuva oyunuysa eşleşmenin sonucunu yaz ve puan tablosunu güncelle
  if (g.pairingId) await onTournamentGameFinished(g.pairingId, result);
  // 17.6 Simultanenin son tahtası da bittiyse simultane biter
  if (g.simulId) await finishSimulIfDone(clubId, g.simulId);
  await pushState(clubId, gameId);
  await broadcastLobby(clubId);
}

async function finishSimulIfDone(clubId: string, simulId: string) {
  const db = dbForClub(clubId);
  const left = await db.game.count({ where: { simulId, status: GameStatus.ACTIVE } });
  if (left === 0) await db.simul.updateMany({ where: { id: simulId, status: SimulStatus.ACTIVE }, data: { status: SimulStatus.FINISHED, endedAt: new Date() } });
}

// Bitişte saatleri o anki değere sabitle
function clocksPatch(g: GameRow) {
  const c = clocksAt(g, Date.now());
  return { whiteTimeMs: Math.round(c.white), blackTimeMs: Math.round(c.black) };
}

async function abortGame(clubId: string, gameId: string) {
  clearGameTimers(gameId);
  await dbForClub(clubId).game.updateMany({
    where: { id: gameId, status: GameStatus.ACTIVE },
    data: { status: GameStatus.ABORTED, endedAt: new Date(), drawOfferBy: null },
  });
  await pushState(clubId, gameId);
  await broadcastLobby(clubId);
}

function clearGameTimers(gameId: string) {
  for (const map of [flagTimers, abortTimers]) {
    clearTimeout(map.get(gameId));
    map.delete(gameId);
  }
  for (const [k, t] of abandonTimers) if (k.startsWith(gameId + ":")) { clearTimeout(t); abandonTimers.delete(k); }
}

// ── 8.5 Saat: sırası gelen oyuncunun süresi bitince oyunu bitir ──
function scheduleFlag(clubId: string, g: GameRow) {
  clearTimeout(flagTimers.get(g.id));
  if (g.status !== GameStatus.ACTIVE || !g.lastMoveAt || isUntimed(g)) return; // saatsiz (simultane) → süre bitimi yok
  const c = clocksAt(g, Date.now());
  const turn = movesOf(g).length % 2 === 0 ? "w" : "b";
  const left = turn === "w" ? c.white : c.black;
  flagTimers.set(g.id, setTimeout(() => void checkFlag(clubId, g.id), Math.max(0, left) + 50));
}

async function checkFlag(clubId: string, gameId: string) {
  const g = await loadGame(clubId, gameId);
  if (!g || g.status !== GameStatus.ACTIVE || !g.lastMoveAt) return;
  const c = clocksAt(g, Date.now());
  const turn = movesOf(g).length % 2 === 0 ? "w" : "b";
  if ((turn === "w" ? c.white : c.black) > 0) return scheduleFlag(clubId, g);
  const o = timeoutOutcome(rebuild(g), turn);
  await finishGame(clubId, gameId, o.result, o.termination);
}

// İlk hamleler yapılmazsa oyun iptal (puan değişmez)
function scheduleAbort(clubId: string, g: GameRow & { pairingId?: string | null; simulId?: string | null }) {
  clearTimeout(abortTimers.get(g.id));
  // Turnuva oyunları iptal olmaz (gelmeyen oyuncu bağlantı kuralıyla hükmen kaybeder); simultane de iptal olmaz
  if (g.pairingId || g.simulId || movesOf(g).length >= 2 || g.status !== GameStatus.ACTIVE) return;
  abortTimers.set(g.id, setTimeout(() => void abortGame(clubId, g.id), ABORT_IF_NO_MOVE_MS));
}

// ── 8.7 Bağlantı kopması ────────────────────────
function scheduleAbandon(clubId: string, gameId: string, userId: string) {
  const key = `${gameId}:${userId}`;
  if (abandonTimers.has(key)) return;
  abandonTimers.set(
    key,
    setTimeout(async () => {
      abandonTimers.delete(key);
      if (connectedPlayers(gameId).has(userId)) return;
      const g = await loadGame(clubId, gameId);
      if (!g || g.status !== GameStatus.ACTIVE || g.simulId) return; // simultanede bağlantı kopması kuralı yok
      if (movesOf(g).length < 2 && !g.pairingId) return abortGame(clubId, gameId); // serbest oyun başlamadan kopma → iptal
      const loser = colorOf(g, userId);
      await finishGame(clubId, gameId, loser === "w" ? GameResult.BLACK_WIN : GameResult.WHITE_WIN, Termination.ABANDONED);
    }, DISCONNECT_GRACE_MS),
  );
}

function cancelAbandon(gameId: string, userId: string) {
  const key = `${gameId}:${userId}`;
  clearTimeout(abandonTimers.get(key));
  abandonTimers.delete(key);
}

// Sunucu yeniden başladığında devam eden oyunların saatlerini/sayaçlarını kur (kural 7)
async function restoreTimers() {
  const games = await prisma.game.findMany({ where: { status: GameStatus.ACTIVE } });
  for (const g of games) {
    scheduleFlag(g.clubId, g);
    scheduleAbort(g.clubId, g);
    // Oyuncular yeniden bağlanmazsa bağlantı kopması kuralı işler (simultanede yok: eğitmen tahtaları tek sayfadan oynar)
    if (g.simulId) continue;
    scheduleAbandon(g.clubId, g.id, g.whiteId);
    scheduleAbandon(g.clubId, g.id, g.blackId);
  }
  if (games.length) console.log(`> ${games.length} devam eden canlı oyun geri yüklendi`);
}

// ── Bağlantı ───────────────────────────────────
type Ack = (r: { ok: boolean; error?: string; gameId?: string; challengeId?: string }) => void;
const safeAck = (ack: unknown): Ack => (typeof ack === "function" ? (ack as Ack) : () => {});

export function attachLiveServer(httpServer: HttpServer) {
  io = new Server(httpServer, { path: "/socket.io", serveClient: false });
  // 10.5: Next.js tarafındaki Server Action'lar bildirim gönderebilsin (lib/notifications.ts)
  (globalThis as { __kare64io?: Server }).__kare64io = io;

  io.on("connection", async (socket) => {
    const auth = await authenticate(socket);
    if (!auth) {
      socket.emit("auth:error", "Oturum geçersiz veya canlı oyun kapalı.");
      socket.disconnect(true);
      return;
    }
    const me: Me = auth;
    socket.data.me = me;
    await socket.join([`club:${me.clubId}`, `user:${me.userId}`]);
    await broadcastLobby(me.clubId);

    // Oyuncunun devam eden oyunu varsa haber ver (yeniden bağlanma 8.7)
    const ongoing = await dbForClub(me.clubId).game.findFirst({
      where: { status: GameStatus.ACTIVE, OR: [{ whiteId: me.userId }, { blackId: me.userId }] },
      select: { id: true },
    });
    if (ongoing) socket.emit("game:ongoing", { gameId: ongoing.id });

    // 8.3 Meydan okuma
    socket.on("challenge:send", async (p, ack) => {
      const reply = safeAck(ack);
      const initialSec = Number(p?.initialSec), incrementSec = Number(p?.incrementSec);
      if (!(Number.isInteger(initialSec) && initialSec >= MIN_INITIAL_SEC && initialSec <= 3600)) return reply({ ok: false, error: "Geçersiz süre." });
      if (!(Number.isInteger(incrementSec) && incrementSec >= 0 && incrementSec <= 60)) return reply({ ok: false, error: "Geçersiz artış." });
      const toUserId = String(p?.toUserId ?? "");
      if (toUserId === me.userId) return reply({ ok: false, error: "Kendine meydan okuyamazsın." });
      if (!onlineUsers(me.clubId).some((u) => u.userId === toUserId)) return reply({ ok: false, error: "Rakip çevrimiçi değil." });
      const busy = await dbForClub(me.clubId).game.count({
        where: { status: GameStatus.ACTIVE, OR: [{ whiteId: { in: [me.userId, toUserId] } }, { blackId: { in: [me.userId, toUserId] } }] },
      });
      if (busy) return reply({ ok: false, error: "Oyunculardan biri şu an oyunda." });

      const id = crypto.randomUUID();
      const color = p?.color === "w" || p?.color === "b" ? p.color : "random";
      const timer = setTimeout(() => {
        challenges.delete(id);
        io.to(`user:${me.userId}`).to(`user:${toUserId}`).emit("challenge:gone", { id, reason: "Süre doldu" });
      }, CHALLENGE_TTL_MS);
      challenges.set(id, { id, clubId: me.clubId, from: me, toUserId, initialSec, incrementSec, rated: p?.rated !== false, color, timer });
      io.to(`user:${toUserId}`).emit("challenge:incoming", {
        id, from: { userId: me.userId, name: me.name, rating: me.rating }, initialSec, incrementSec, rated: p?.rated !== false,
      });
      reply({ ok: true, challengeId: id });
    });

    socket.on("challenge:decline", (p) => {
      const c = challenges.get(String(p?.id));
      if (!c || (c.toUserId !== me.userId && c.from.userId !== me.userId)) return;
      clearTimeout(c.timer);
      challenges.delete(c.id);
      io.to(`user:${c.from.userId}`).to(`user:${c.toUserId}`).emit("challenge:gone", { id: c.id, reason: c.toUserId === me.userId ? "Reddedildi" : "İptal edildi" });
    });

    socket.on("challenge:accept", async (p, ack) => {
      const reply = safeAck(ack);
      const c = challenges.get(String(p?.id));
      if (!c || c.toUserId !== me.userId || c.clubId !== me.clubId) return reply({ ok: false, error: "Meydan okuma geçersiz." });
      clearTimeout(c.timer);
      challenges.delete(c.id);
      const fromWhite = c.color === "w" || (c.color === "random" && Math.random() < 0.5);
      const g = await dbForClub(me.clubId).game.create({
        data: {
          clubId: me.clubId,
          whiteId: fromWhite ? c.from.userId : me.userId,
          blackId: fromWhite ? me.userId : c.from.userId,
          initialSec: c.initialSec, incrementSec: c.incrementSec, rated: c.rated,
          status: GameStatus.ACTIVE,
          whiteTimeMs: c.initialSec * 1000, blackTimeMs: c.initialSec * 1000,
        },
      });
      scheduleAbort(me.clubId, g);
      io.to(`user:${c.from.userId}`).to(`user:${me.userId}`).emit("game:start", { gameId: g.id });
      reply({ ok: true, gameId: g.id });
      await broadcastLobby(me.clubId);
    });

    // 8.4 Oyun odası (oyuncu veya izleyici). İzleme (8.10): yönetici/eğitmen herkesinkini,
    // diğerleri sadece kendi oyununu açabilir.
    socket.on("game:join", async (p, ack) => {
      const reply = safeAck(ack);
      const g = await loadGame(me.clubId, String(p?.gameId)); // dbForClub → başka kulübün oyunu bulunmaz
      if (!g) return reply({ ok: false, error: "Oyun bulunamadı." });
      const isPlayer = !!colorOf(g, me.userId);
      if (!isPlayer && me.role !== Role.ADMIN && me.role !== Role.COACH) return reply({ ok: false, error: "Bu oyunu izleme yetkin yok." });
      await socket.join(`game:${g.id}`);
      if (isPlayer) cancelAbandon(g.id, me.userId);
      reply({ ok: true });
      await pushState(me.clubId, g.id);
    });

    socket.on("game:leave", async (p) => {
      const gameId = String(p?.gameId);
      await socket.leave(`game:${gameId}`);
      onPlayerGone(gameId);
    });

    socket.on("game:move", async (p, ack) => {
      const reply = safeAck(ack);
      const g = await loadGame(me.clubId, String(p?.gameId));
      if (!g) return reply({ ok: false, error: "Oyun bulunamadı." });
      const r = applyMove(g, me.userId, String(p?.uci ?? ""), Date.now());
      if (!r.ok) {
        reply({ ok: false, error: r.error });
        return pushState(me.clubId, g.id); // istemci tahtayı düzeltsin
      }
      // Eşzamanlılık: aynı anda iki hamle gelirse sadece hamle sayısı değişmemişse yaz
      const upd = await prisma.game.updateMany({ where: { id: g.id, clubId: me.clubId, moves: g.moves, status: GameStatus.ACTIVE }, data: r.update });
      if (upd.count === 0) {
        reply({ ok: false, error: "Hamle çakıştı, tekrar dene." });
        return pushState(me.clubId, g.id);
      }
      reply({ ok: true });
      if (r.outcome) return finishGame(me.clubId, g.id, r.outcome.result, r.outcome.termination);
      const updated = { ...g, ...r.update };
      scheduleFlag(me.clubId, updated);
      scheduleAbort(me.clubId, updated);
      if (movesOf(updated).length >= 2) { clearTimeout(abortTimers.get(g.id)); abortTimers.delete(g.id); }
      await pushState(me.clubId, g.id);
    });

    // 8.6 Terk, beraberlik teklifi, iptal
    socket.on("game:resign", async (p) => {
      const g = await loadGame(me.clubId, String(p?.gameId));
      const color = g && colorOf(g, me.userId);
      if (!g || !color || g.status !== GameStatus.ACTIVE) return;
      if (movesOf(g).length < 2 && !g.pairingId && !g.simulId) return abortGame(me.clubId, g.id);
      await finishGame(me.clubId, g.id, color === "w" ? GameResult.BLACK_WIN : GameResult.WHITE_WIN, Termination.RESIGNATION);
    });

    socket.on("game:abort", async (p) => {
      const g = await loadGame(me.clubId, String(p?.gameId));
      if (g && !g.pairingId && !g.simulId && colorOf(g, me.userId) && g.status === GameStatus.ACTIVE && movesOf(g).length < 2) await abortGame(me.clubId, g.id);
    });

    socket.on("game:draw", async (p) => {
      const g = await loadGame(me.clubId, String(p?.gameId));
      if (!g || !colorOf(g, me.userId) || g.status !== GameStatus.ACTIVE || movesOf(g).length < 2) return;
      const action = String(p?.action);
      if (action === "offer" && !g.drawOfferBy) {
        await prisma.game.update({ where: { id: g.id }, data: { drawOfferBy: me.userId } });
      } else if (action === "accept" && g.drawOfferBy && g.drawOfferBy !== me.userId) {
        return finishGame(me.clubId, g.id, GameResult.DRAW, Termination.DRAW_AGREEMENT);
      } else if (action === "decline" && g.drawOfferBy && g.drawOfferBy !== me.userId) {
        await prisma.game.update({ where: { id: g.id }, data: { drawOfferBy: null } });
      }
      await pushState(me.clubId, g.id);
    });

    socket.on("lobby:refresh", () => void broadcastLobby(me.clubId));

    // 12.3 Bulmaca Düellosu (aynı kulübün çevrimiçi üyeleri arasında)
    registerDuel(io, socket, me, (userId) => onlineUsers(me.clubId).some((u) => u.userId === userId));
    registerMirror(io, socket, me); // 23.9 canlı derse yansıt

    socket.on("disconnecting", () => {
      for (const room of socket.rooms) if (room.startsWith("game:")) setTimeout(() => onPlayerGone(room.slice(5)), 0);
    });
    socket.on("disconnect", () => {
      setTimeout(() => void broadcastLobby(me.clubId), 0);
    });

    // Tüm dinleyiciler kaydedildi: istemci artık olay gönderebilir
    socket.emit("ready", { userId: me.userId, name: me.name, role: me.role, ongoingGameId: ongoing?.id ?? null });

    // Oyuncunun bu oyundaki son bağlantısı da kapandıysa 60 sn bekle (8.7)
    function onPlayerGone(gameId: string) {
      if (connectedPlayers(gameId).has(me.userId)) return;
      void (async () => {
        const g = await loadGame(me.clubId, gameId);
        if (g && g.status === GameStatus.ACTIVE && !g.simulId && colorOf(g, me.userId)) {
          scheduleAbandon(me.clubId, gameId, me.userId);
          await pushState(me.clubId, gameId);
        }
      })();
    }
  });

  void restoreTimers();
  return io;
}
