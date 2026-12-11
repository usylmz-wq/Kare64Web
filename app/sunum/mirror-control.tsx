"use client";
// 23.9 Sunum ekranında "📡 Canlı derse yansıt": açıkken tahtadaki her değişiklik sınıftaki öğrencilere gider.
// Sunucu yetkiyi kendisi kontrol eder (lib/live/mirror.ts); burada sadece aç/kapat ve durumu gönderme var.

import { useEffect, useState } from "react";
import { useLiveSocket } from "@/lib/live/client";
import type { MirrorState } from "@/lib/mirror";

export function MirrorControl({ lessonId, state }: { lessonId: string; state: MirrorState }) {
  const { socket, error: connError } = useLiveSocket();
  const [on, setOn] = useState(false);
  const [viewers, setViewers] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const payload = JSON.stringify(state);

  // Yayını başlat (bağlantı koparsa yeniden bağlanınca tekrar)
  useEffect(() => {
    if (!socket || !on) return;
    const onViewers = (d: { lessonId: string; viewers: number }) => d.lessonId === lessonId && setViewers(d.viewers);
    const onEnded = (d: { lessonId: string }) => d.lessonId === lessonId && setOn(false);
    socket.on("mirror:viewers", onViewers);
    socket.on("mirror:ended", onEnded);
    socket.emit("mirror:host", { lessonId }, (r: { ok: boolean; error?: string; viewers?: number }) => {
      if (!r.ok) {
        setError(r.error ?? "Yansıtma başlatılamadı.");
        setOn(false);
        return;
      }
      setError(null);
      setViewers(r.viewers ?? 0);
      socket.emit("mirror:state", { lessonId, state: JSON.parse(payload) });
    });
    return () => {
      socket.off("mirror:viewers", onViewers);
      socket.off("mirror:ended", onEnded);
    };
    // payload bilerek yok: durum değişiklikleri aşağıdaki efektle gönderilir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, on, lessonId]);

  // Tahta değişince gönder
  useEffect(() => {
    if (socket && on) socket.emit("mirror:state", { lessonId, state: JSON.parse(payload) });
  }, [socket, on, lessonId, payload]);

  function toggle() {
    if (on) socket?.emit("mirror:stop", { lessonId });
    setOn(!on);
  }

  const problem = error ?? (on ? connError : null);
  return (
    <div className="flex items-center gap-2">
      {problem && <span className="max-w-56 text-xs text-red-400">{problem}</span>}
      <button
        onClick={toggle}
        disabled={!socket && !on}
        aria-pressed={on}
        title={on ? "Yansıtmayı durdur" : "Tahtayı sınıftaki öğrencilerin ekranına yansıt"}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold disabled:opacity-40 ${on ? "border-red-500 bg-red-600 text-white hover:bg-red-500" : "border-zinc-600 text-zinc-200 hover:bg-zinc-800"}`}
      >
        {on ? <span className="size-2 animate-pulse rounded-full bg-white" aria-hidden /> : <span aria-hidden>📡</span>}
        {on ? `Yansıtılıyor · 👁 ${viewers}` : "Canlı derse yansıt"}
      </button>
    </div>
  );
}
