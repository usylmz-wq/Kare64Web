"use client";
// 23.9 Öğrenci tarafı: öğretmenin yansıttığı tahta (sadece izleme, hamle yapılamaz)

import { useEffect, useRef, useState } from "react";
import { ChessBoard } from "@/components/chess-board";
import { useLiveSocket } from "@/lib/live/client";
import type { MirrorState } from "@/lib/mirror";
import { playMoveSound } from "@/lib/move-sound";

export function MirrorView({ lessonId, groupName }: { lessonId: string; groupName: string }) {
  const { socket, error } = useLiveSocket();
  const [state, setState] = useState<MirrorState | null>(null);
  const lastFen = useRef<string | null>(null);
  const [status, setStatus] = useState<"connecting" | "live" | "waiting" | "ended" | "denied">("connecting");

  useEffect(() => {
    if (!socket) return;
    const onState = (d: { lessonId: string; state: MirrorState }) => {
      if (d.lessonId !== lessonId) return;
      if (lastFen.current && lastFen.current !== d.state.fen && d.state.lastMove) playMoveSound();
      lastFen.current = d.state.fen;
      setState(d.state);
      setStatus("live");
    };
    const onEnded = (d: { lessonId: string }) => d.lessonId === lessonId && setStatus("ended");
    socket.on("mirror:state", onState);
    socket.on("mirror:ended", onEnded);
    socket.emit("mirror:watch", { lessonId }, (r: { ok: boolean; state?: MirrorState | null }) => {
      if (!r.ok) return setStatus("denied");
      lastFen.current = r.state?.fen ?? null;
      setState(r.state ?? null);
      setStatus(r.state ? "live" : "waiting");
    });
    return () => {
      socket.off("mirror:state", onState);
      socket.off("mirror:ended", onEnded);
    };
  }, [socket, lessonId]);

  const note =
    error ? error
    : status === "connecting" ? "Bağlanıyor…"
    : status === "denied" ? "Bu dersi izleme yetkin yok."
    : status === "waiting" ? "Öğretmen henüz tahtayı yansıtmıyor. Başlayınca burada görünecek."
    : status === "ended" ? "Öğretmen yansıtmayı bitirdi."
    : null;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div className="lg:w-[min(calc(100vh-12rem),60%)]">
        {state ? (
          <ChessBoard fen={state.fen} orientation={state.orientation} lastMove={state.lastMove} arrows={state.arrows.length ? state.arrows : undefined} showFlip={false} sizeClass="w-full" />
        ) : (
          <div className="grid aspect-square w-full place-items-center rounded-xl border border-dashed border-zinc-300 text-6xl dark:border-zinc-700" aria-hidden>♟</div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold">
          {status === "live" ? <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white"><span className="size-1.5 animate-pulse rounded-full bg-white" />CANLI</span> : null}
          <span>{groupName}</span>
        </p>
        {state?.caption && <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">{state.caption}</p>}
        {state?.title && <h2 className="text-2xl font-bold">{state.title}</h2>}
        {state?.text && <p className="whitespace-pre-wrap text-lg leading-relaxed text-zinc-700 dark:text-zinc-300">{state.text}</p>}
        {note && <p className="rounded-lg bg-zinc-100 px-4 py-3 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400" aria-live="polite">{note}</p>}
      </div>
    </div>
  );
}
