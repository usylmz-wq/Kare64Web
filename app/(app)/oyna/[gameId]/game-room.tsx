"use client";
// 8.4–8.7, 8.10 Oyun odası: hamle gönder → sunucu doğrular → iki tarafa yayınlar.
// Saat ekranda yerel olarak akar ama her durum mesajında sunucunun değeriyle düzeltilir.

import { useEffect, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { useLiveSocket } from "@/lib/live/client";

type Player = { id: string; name: string; rating: number | null; connected: boolean };
type State = {
  id: string; white: Player; black: Player; fen: string; moves: string[]; san: string[]; turn: "w" | "b";
  clocks: { white: number; black: number }; running: boolean; serverNow: number; initialSec: number; incrementSec: number;
  rated: boolean; status: string; result: string | null; termination: string | null; drawOfferBy: string | null;
  ratingChanges: { white: number | null; black: number | null }; disconnectGraceMs: number;
  untimed: boolean; simulId: string | null; // 17.6 simultane: saatsiz, iptal/kopma kuralı yok
};

const TERMINATION: Record<string, string> = {
  CHECKMATE: "Mat", RESIGNATION: "Terk", TIMEOUT: "Süre bitti", STALEMATE: "Pat", DRAW_AGREEMENT: "Anlaşmalı beraberlik",
  THREEFOLD_REPETITION: "Üçlü tekrar", FIFTY_MOVE_RULE: "50 hamle kuralı", INSUFFICIENT_MATERIAL: "Yetersiz materyal", ABANDONED: "Oyunu terk etti (bağlantı)",
};

function fmt(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function Clock({ player, ms, ticking, flagLow, warn, untimed }: { player: Player & { symbol: string }; ms: number; ticking: boolean; flagLow: boolean; warn: boolean; untimed: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium">
        {player.symbol} {player.name} {player.rating !== null && <span className="text-zinc-500">({player.rating})</span>}
        {warn && <span className="ml-2 text-xs text-red-600 dark:text-red-400">bağlantı koptu</span>}
      </span>
      {untimed ? (
        // Saatsiz oyun: saat yerine sıranın kimde olduğunu göster
        <span className={`rounded-lg px-3 py-1.5 text-sm font-medium ${ticking ? "bg-brand text-white" : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800"}`}>{ticking ? "Sırada" : "Bekliyor"}</span>
      ) : (
        <span className={`rounded-lg px-3 py-1.5 font-mono text-xl tabular-nums ${ticking ? (flagLow ? "bg-red-600 text-white" : "bg-brand text-white") : "bg-zinc-100 dark:bg-zinc-800"}`}>
          {fmt(ms)}
        </span>
      )}
    </div>
  );
}

export function GameRoom({ gameId }: { gameId: string }) {
  const { socket, me, error } = useLiveSocket();
  // receivedAt: durumun geldiği an (yerel saat). Saat = sunucu değeri − (şimdi − receivedAt)
  const [state, setState] = useState<(State & { receivedAt: number }) | null>(null);
  const [fen, setFen] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!socket) return;
    socket.on("game:state", (s: State) => {
      if (s.id !== gameId) return;
      setState({ ...s, receivedAt: Date.now() });
      setFen(s.fen);
    });
    socket.emit("game:join", { gameId }, (r: { ok: boolean; error?: string }) => !r.ok && setJoinError(r.error ?? "Oyuna katılınamadı."));
    return () => {
      socket.emit("game:leave", { gameId });
      socket.off("game:state");
    };
  }, [socket, gameId]);

  // Saatler için 200 ms'de bir yeniden çiz
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, []);

  if (error || joinError) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error ?? joinError}</p>;
  if (!state || !me || !fen) return <p className="text-zinc-500">Oyuna bağlanılıyor…</p>;

  const myColor = state.white.id === me.userId ? "w" : state.black.id === me.userId ? "b" : null;
  const active = state.status === "ACTIVE";
  const elapsed = state.running && now ? Math.max(0, now - state.receivedAt) : 0;
  const clock = (c: "w" | "b") => (c === "w" ? state.clocks.white : state.clocks.black) - (state.turn === c ? elapsed : 0);
  const opponent = myColor === "b" ? state.white : state.black;
  const bottom = myColor === "b" ? "b" : "w";
  const top = bottom === "w" ? "b" : "w";
  const playerOf = (c: "w" | "b") => (c === "w" ? state.white : state.black);
  const canAbort = active && myColor && state.moves.length < 2 && !state.simulId;
  const offeredByOpponent = state.drawOfferBy && state.drawOfferBy !== me.userId;

  function onMove(m: BoardMove) {
    // İyimser gösterim: hamleyi hemen tahtada göster, sunucu yanıtı durumu düzeltir
    const chess = new Chess(fen!);
    try {
      chess.move({ from: m.from, to: m.to, promotion: m.promotion });
    } catch {
      return false;
    }
    setFen(chess.fen());
    socket!.emit("game:move", { gameId, uci: m.from + m.to + (m.promotion ?? "") });
    return true;
  }

  const clockProps = (c: "w" | "b") => {
    const p = playerOf(c);
    const ms = clock(c);
    return {
      player: { ...p, symbol: c === "w" ? "♔" : "♚" },
      ms,
      ticking: active && (state.running || state.untimed) && state.turn === c,
      flagLow: ms < 20_000,
      warn: !!(active && myColor && p.id !== me.userId && !p.connected && !state.simulId),
      untimed: state.untimed,
    };
  };

  const resultText = state.status === "ABORTED"
    ? "Oyun iptal edildi"
    : state.result === "DRAW" ? "Berabere" : state.result === "WHITE_WIN" ? "Beyaz kazandı" : state.result === "BLACK_WIN" ? "Siyah kazandı" : null;

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="flex flex-col gap-3">
        <Clock {...clockProps(top)} />
        <ChessBoard
          fen={fen}
          orientation={bottom === "w" ? "white" : "black"}
          onMove={active && myColor ? onMove : undefined}
          movableColor={myColor}
          lastMove={state.moves.at(-1)}
          showFlip={!myColor}
        />
        <Clock {...clockProps(bottom)} />
      </div>

      <div className="flex flex-1 flex-col gap-3 lg:max-w-xs">
        <p className="text-sm text-zinc-500">
          {state.simulId ? "Simultane · " : ""}{state.untimed ? "saatsiz" : `${state.initialSec / 60}+${state.incrementSec}`} · {state.rated ? "puanlı" : "puansız"}{!myColor && " · izleyici"}
        </p>
        {state.simulId && active && myColor && (
          <p className="rounded-lg bg-brand/10 p-3 text-sm text-brand">
            Eğitmenin aynı anda birçok tahtada oynuyor. Sıra ona geçince biraz beklemen gerekebilir; acele etme, iyi düşün.
          </p>
        )}

        {resultText && (
          <div className="rounded-xl border border-zinc-300 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-lg font-semibold">{resultText}</p>
            {state.termination && <p className="text-sm text-zinc-500">{TERMINATION[state.termination] ?? state.termination}</p>}
            {state.ratingChanges.white !== null && (
              <p className="mt-2 text-sm">
                {state.white.name}: {state.ratingChanges.white! > 0 ? "+" : ""}{state.ratingChanges.white} · {state.black.name}: {state.ratingChanges.black! > 0 ? "+" : ""}{state.ratingChanges.black}
              </p>
            )}
            <div className="mt-3 flex gap-3 text-sm">
              <Link href="/oyna" className="underline">Lobiye dön</Link>
              {state.status === "FINISHED" && <Link href={`/oyunlar/${state.id}`} className="underline">Oyunu incele</Link>}
            </div>
          </div>
        )}

        {active && myColor && (
          <>
            {active && !opponent.connected && !state.simulId && (
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                Rakibin bağlantısı koptu. {Math.round(state.disconnectGraceMs / 1000)} saniye içinde dönmezse oyunu kaybeder.
              </p>
            )}
            {offeredByOpponent && (
              <div className="rounded-lg border border-blue-300 bg-blue-50 p-3 text-sm dark:border-blue-900 dark:bg-blue-950/40">
                <p>Rakibin beraberlik teklif ediyor.</p>
                <div className="mt-2 flex gap-2">
                  <button onClick={() => socket!.emit("game:draw", { gameId, action: "accept" })} className="rounded-md bg-brand px-3 py-1 text-white transition hover:brightness-110">Kabul et</button>
                  <button onClick={() => socket!.emit("game:draw", { gameId, action: "decline" })} className="rounded-md border border-zinc-300 px-3 py-1 dark:border-zinc-700">Reddet</button>
                </div>
              </div>
            )}
            <div className="flex gap-2">
              {canAbort ? (
                <button onClick={() => socket!.emit("game:abort", { gameId })} className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700">Oyunu iptal et</button>
              ) : (
                <>
                  <button disabled={!!state.drawOfferBy} onClick={() => socket!.emit("game:draw", { gameId, action: "offer" })} className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm disabled:opacity-50 dark:border-zinc-700">
                    {state.drawOfferBy === me.userId ? "Teklif gönderildi" : "½ Beraberlik teklif et"}
                  </button>
                  <button onClick={() => window.confirm("Terk etmek istediğine emin misin?") && socket!.emit("game:resign", { gameId })} className="flex-1 rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:text-red-400">
                    Terk et
                  </button>
                </>
              )}
            </div>
            {!state.running && !state.untimed && !state.simulId && <p className="text-xs text-zinc-500">Saat ilk hamleden sonra başlar. 60 saniye içinde hamle yapılmazsa oyun iptal olur.</p>}
          </>
        )}

        <div className="max-h-80 overflow-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-3 font-mono text-sm dark:border-zinc-800">
          {state.san.length === 0 ? <span className="text-zinc-400">Henüz hamle yok</span> : (
            <ol className="grid grid-cols-[2rem_1fr_1fr] gap-y-0.5">
              {Array.from({ length: Math.ceil(state.san.length / 2) }, (_, i) => (
                <li key={i} className="contents">
                  <span className="text-zinc-400">{i + 1}.</span>
                  <span>{state.san[i * 2]}</span>
                  <span>{state.san[i * 2 + 1] ?? ""}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
