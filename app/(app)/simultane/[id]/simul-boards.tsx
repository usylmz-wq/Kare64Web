"use client";
// 17.6 Simultane: eğitmen bütün tahtaları tek sayfada görür ve oynar.
// Her tahta normal bir canlı oyun: aynı Socket.io olayları (game:join, game:move, game:state).
// Sunucu otoritedir; burada sadece hamle gönderilir ve gelen durum gösterilir.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { useLiveSocket } from "@/lib/live/client";
import { GameResult, GameStatus } from "@/lib/constants";

type State = {
  id: string; fen: string; moves: string[]; turn: "w" | "b"; status: string; result: string | null;
  drawOfferBy: string | null; white: { id: string; connected: boolean }; black: { id: string; connected: boolean };
  // 18.3 süreli simultane
  untimed: boolean; running: boolean; clocks: { white: number; black: number }; receivedAt: number;
};
type Board = { id: string; opponent: string };

const RESULT: Record<string, string> = { [GameResult.WHITE_WIN]: "1-0", [GameResult.BLACK_WIN]: "0-1", [GameResult.DRAW]: "½-½" };

function fmt(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export function SimulBoards({ boards, hostColor, canPlay }: { boards: Board[]; hostColor: "w" | "b"; canPlay: boolean }) {
  const { socket, me, error } = useLiveSocket();
  const [states, setStates] = useState<Record<string, State>>({});
  const [fens, setFens] = useState<Record<string, string>>({});
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const [now, setNow] = useState(0);

  // Saatler için 250 ms'de bir yeniden çiz (süreli simultanede)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const ids = new Set(boards.map((b) => b.id));
    socket.on("game:state", (s: State) => {
      if (!ids.has(s.id)) return;
      setStates((x) => ({ ...x, [s.id]: { ...s, receivedAt: Date.now() } }));
      setFens((x) => ({ ...x, [s.id]: s.fen }));
    });
    for (const b of boards) socket.emit("game:join", { gameId: b.id });
    return () => {
      for (const b of boards) socket.emit("game:leave", { gameId: b.id });
      socket.off("game:state");
    };
  }, [socket, boards]);

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>;
  if (!me) return <p className="text-zinc-500">Canlı sunucuya bağlanılıyor…</p>;

  const waiting = boards.filter((b) => states[b.id]?.status === GameStatus.ACTIVE && states[b.id].turn === hostColor);
  const activeCount = boards.filter((b) => states[b.id]?.status === GameStatus.ACTIVE).length;

  function onMove(gameId: string, m: BoardMove) {
    const chess = new Chess(fens[gameId]);
    try {
      chess.move({ from: m.from, to: m.to, promotion: m.promotion });
    } catch {
      return false;
    }
    setFens((x) => ({ ...x, [gameId]: chess.fen() })); // iyimser gösterim, sunucu durumu düzeltir
    socket!.emit("game:move", { gameId, uci: m.from + m.to + (m.promotion ?? "") });
    return true;
  }

  function goNext() {
    const next = waiting[0];
    if (next) refs.current[next.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <>
      <div className="sticky top-0 z-20 -mx-2 mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
        <span className="text-sm">
          {canPlay
            ? <>Sıra sende: <b className="text-brand">{waiting.length}</b> tahta</>
            : <>İzliyorsun · eğitmenin sırası: <b>{waiting.length}</b> tahta</>}
          <span className="text-zinc-500"> · {activeCount}/{boards.length} tahta sürüyor</span>
        </span>
        {canPlay && waiting.length > 0 && (
          <button onClick={goNext} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white transition hover:brightness-110">Sıradaki tahta ↓</button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {boards.map((b, i) => {
          const s = states[b.id];
          const active = s?.status === GameStatus.ACTIVE;
          const myTurn = active && s.turn === hostColor;
          const offer = active && s.drawOfferBy && s.drawOfferBy !== me.userId;
          const student = s ? (hostColor === "w" ? s.black : s.white) : null;
          const studentColor = hostColor === "w" ? "b" : "w";
          // Kalan süre: sunucunun değeri − (şimdi − durumun geldiği an), sadece sırası gelen tarafta
          const clock = (c: "w" | "b") => !s ? 0 : (c === "w" ? s.clocks.white : s.clocks.black) - (active && s.running && s.turn === c && now ? Math.max(0, now - s.receivedAt) : 0);
          const pill = (c: "w" | "b", label: string) => {
            const ms = clock(c);
            const ticking = active && s!.running && s!.turn === c;
            return (
              <span className={`rounded-md px-2 py-0.5 font-mono text-xs tabular-nums ${ticking ? (ms < 30_000 ? "bg-red-600 text-white" : "bg-brand text-white") : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"}`}>
                {label} {fmt(ms)}
              </span>
            );
          };
          return (
            <div
              key={b.id}
              ref={(el) => { refs.current[b.id] = el; }}
              className={`rounded-xl border bg-white p-3 shadow-sm transition dark:bg-zinc-900 ${myTurn ? "border-brand ring-2 ring-brand/40" : "border-zinc-200 dark:border-zinc-800"}`}
            >
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 truncate font-medium">
                  <span className="text-zinc-400">{i + 1}.</span> {b.opponent}
                  {student && !student.connected && active && <span className="ml-1 text-xs text-zinc-400" title="Öğrenci şu an sayfada değil">· çevrimdışı</span>}
                </span>
                <span className={`shrink-0 text-xs font-semibold ${myTurn ? "text-brand" : "text-zinc-500"}`}>
                  {!s ? "…" : !active ? (s.result ? RESULT[s.result] : "bitti") : myTurn ? "Sıra sende" : "Öğrenci düşünüyor"}
                </span>
              </div>
              {s && !s.untimed && (
                <div className="mb-2 flex items-center justify-between">{pill(hostColor, canPlay ? "Sen" : "Eğitmen")}{pill(studentColor, "Öğrenci")}</div>
              )}
              {s && fens[b.id] ? (
                <ChessBoard
                  id={`simul-${b.id}`}
                  fen={fens[b.id]}
                  orientation={hostColor === "w" ? "white" : "black"}
                  onMove={canPlay && myTurn ? (m) => onMove(b.id, m) : undefined}
                  movableColor={canPlay && active ? hostColor : null}
                  lastMove={s.moves.at(-1)}
                  showFlip={false}
                  sizeClass="w-full"
                />
              ) : (
                <div className="aspect-square w-full animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-zinc-500">{s ? `${Math.ceil(s.moves.length / 2)}. hamle` : ""}</span>
                <span className="flex-1" />
                {canPlay && offer && (
                  <>
                    <span className="font-medium text-blue-700 dark:text-blue-400">Beraberlik teklifi</span>
                    <button onClick={() => socket!.emit("game:draw", { gameId: b.id, action: "accept" })} className="rounded-md bg-brand px-2 py-1 text-white">Kabul</button>
                    <button onClick={() => socket!.emit("game:draw", { gameId: b.id, action: "decline" })} className="rounded-md border border-zinc-300 px-2 py-1 dark:border-zinc-700">Ret</button>
                  </>
                )}
                {canPlay && active && !offer && s.moves.length >= 2 && (
                  <button
                    disabled={!!s.drawOfferBy}
                    onClick={() => socket!.emit("game:draw", { gameId: b.id, action: "offer" })}
                    className="rounded-md border border-zinc-300 px-2 py-1 disabled:opacity-50 dark:border-zinc-700"
                  >
                    {s.drawOfferBy ? "Teklif edildi" : "½ Teklif"}
                  </button>
                )}
                {canPlay && active && (
                  <button
                    onClick={() => window.confirm(`${b.opponent} karşısında terk edilsin mi?`) && socket!.emit("game:resign", { gameId: b.id })}
                    className="rounded-md border border-red-300 px-2 py-1 text-red-700 dark:border-red-900 dark:text-red-400"
                  >
                    Terk
                  </button>
                )}
                {s && !active && <Link href={`/oyunlar/${b.id}`} className="underline">İncele</Link>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
