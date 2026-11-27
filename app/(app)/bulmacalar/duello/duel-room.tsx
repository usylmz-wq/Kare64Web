"use client";
// 12.3 Bulmaca Düellosu ekranı: çevrimiçi üyeye meydan oku → aynı bulmacalar, canlı skor, sonuç.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QuickPuzzle } from "@/components/quick-puzzle";
import { useLiveSocket } from "@/lib/live/client";
import type { PublicPuzzle } from "@/lib/rush";

type Online = { userId: string; name: string; rating: number };
type Score = { userId: string; name: string; score: number; mistakes: number; index: number; out: boolean };
type Live = { duelId: string; puzzles: PublicPuzzle[]; startsLocal: number; endsLocal: number; scores: Score[] };
type Incoming = { id: string; from: { userId: string; name: string }; seconds: number };

export function DuelRoom() {
  const router = useRouter();
  const { socket, me, error } = useLiveSocket();
  const [online, setOnline] = useState<Online[]>([]);
  const [incoming, setIncoming] = useState<Incoming[]>([]);
  const [outgoing, setOutgoing] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(180);
  const [live, setLive] = useState<Live | null>(null);
  const [result, setResult] = useState<{ scores: Score[]; winnerId: string | null } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on("lobby", (d: { online: Online[] }) => setOnline(d.online));
    socket.on("duel:incoming", (i: Incoming) => setIncoming((x) => [...x.filter((y) => y.id !== i.id), i]));
    socket.on("duel:gone", ({ id, reason }: { id: string; reason: string }) => {
      setIncoming((x) => x.filter((y) => y.id !== id));
      setOutgoing((o) => (o === id ? (setMsg(`Düello: ${reason}`), null) : o));
    });
    socket.on("duel:start", (d: { duelId: string; puzzles: PublicPuzzle[]; startsAt: number; endsAt: number; serverNow: number; scores: Score[] }) => {
      const offset = Date.now() - d.serverNow; // sunucu → yerel saat
      setOutgoing(null);
      setIncoming([]);
      setResult(null);
      setLive({ duelId: d.duelId, puzzles: d.puzzles, startsLocal: d.startsAt + offset, endsLocal: d.endsAt + offset, scores: d.scores });
    });
    socket.on("duel:score", (d: { duelId: string; scores: Score[] }) => setLive((l) => (l && l.duelId === d.duelId ? { ...l, scores: d.scores } : l)));
    socket.on("duel:end", (d: { duelId: string; scores: Score[]; winnerId: string | null }) => {
      setLive(null);
      setResult(d);
      router.refresh(); // geçmiş listesi güncellensin
    });
    socket.emit("lobby:refresh");
    return () => {
      for (const ev of ["lobby", "duel:incoming", "duel:gone", "duel:start", "duel:score", "duel:end"]) socket.off(ev);
    };
  }, [socket, router]);

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>;
  if (!socket || !me) return <p className="text-zinc-500">Canlı sunucuya bağlanılıyor…</p>;

  if (live) {
    const mine = live.scores.find((s) => s.userId === me.userId)!;
    const opp = live.scores.find((s) => s.userId !== me.userId)!;
    const countdown = Math.ceil((live.startsLocal - now) / 1000);
    const left = Math.max(0, Math.ceil((live.endsLocal - now) / 1000));
    const puzzle = live.puzzles[mine.index];
    return (
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1">
          {countdown > 0 ? (
            <div className="grid aspect-square max-w-[560px] place-items-center rounded-xl bg-zinc-100 text-8xl font-bold dark:bg-zinc-900">{countdown}</div>
          ) : mine.out || !puzzle ? (
            <div className="grid aspect-square max-w-[560px] place-items-center rounded-xl bg-zinc-100 p-6 text-center dark:bg-zinc-900">
              <p className="text-lg">{mine.mistakes >= 3 ? "3 hata — elendin." : "Tüm bulmacaları bitirdin!"}<br /><span className="text-sm text-zinc-500">Rakibini bekliyorsun…</span></p>
            </div>
          ) : (
            <QuickPuzzle
              key={puzzle.id}
              puzzle={puzzle}
              disabled={left === 0}
              onDone={(played) => socket.emit("duel:answer", { duelId: live.duelId, index: mine.index, played })}
            />
          )}
        </div>
        <div className="flex flex-col gap-3 lg:w-64">
          <div className={`rounded-xl p-4 text-center font-mono text-4xl tabular-nums ${left <= 15 ? "bg-red-600 text-white" : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"}`}>
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </div>
          {[mine, opp].map((s) => (
            <div key={s.userId} className={`rounded-xl border p-4 ${s.userId === me.userId ? "border-zinc-900 dark:border-zinc-300" : "border-zinc-200 dark:border-zinc-800"}`}>
              <p className="text-sm font-medium">{s.userId === me.userId ? "Sen" : s.name}{s.out ? " · bitti" : ""}</p>
              <p className="text-3xl font-bold tabular-nums">{s.score}</p>
              <p className="text-red-600">{"✗".repeat(s.mistakes)}<span className="text-zinc-300 dark:text-zinc-700">{"✗".repeat(Math.max(0, 3 - s.mistakes))}</span></p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const others = online.filter((u) => u.userId !== me.userId);
  return (
    <div className="flex flex-col gap-5">
      {result && (
        <div className="rounded-xl border border-zinc-300 p-5 text-center dark:border-zinc-700">
          <p className="text-2xl font-bold">{result.winnerId === null ? "Berabere 🤝" : result.winnerId === me.userId ? "Kazandın! 🏆" : "Kaybettin"}</p>
          <p className="mt-1 text-zinc-500">{result.scores.map((s) => `${s.userId === me.userId ? "Sen" : s.name}: ${s.score}`).join(" · ")}</p>
        </div>
      )}
      {incoming.map((i) => (
        <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-300 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/40">
          <p className="text-sm"><b>{i.from.name}</b> seni {i.seconds / 60} dakikalık bulmaca düellosuna çağırıyor</p>
          <div className="flex gap-2">
            <button onClick={() => socket.emit("duel:accept", { id: i.id }, (r: { ok: boolean; error?: string }) => !r.ok && setMsg(r.error ?? null))} className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white">Kabul et</button>
            <button onClick={() => { socket.emit("duel:decline", { id: i.id }); setIncoming((x) => x.filter((y) => y.id !== i.id)); }} className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700">Reddet</button>
          </div>
        </div>
      ))}
      {outgoing && (
        <div className="flex items-center justify-between rounded-xl border border-zinc-200 p-4 text-sm dark:border-zinc-800">
          <span>Rakibin yanıtı bekleniyor…</span>
          <button onClick={() => { socket.emit("duel:decline", { id: outgoing }); setOutgoing(null); }} className="text-zinc-500 underline">İptal</button>
        </div>
      )}
      {msg && <p className="text-sm text-amber-700 dark:text-amber-400">{msg}</p>}

      <section className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Çevrimiçi üyeler ({others.length})</h2>
          <div className="flex gap-1 text-sm">
            {[120, 180, 300].map((s) => (
              <button key={s} onClick={() => setSeconds(s)} className={`rounded-md px-2.5 py-1 ${seconds === s ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "border border-zinc-300 dark:border-zinc-700"}`}>{s / 60} dk</button>
            ))}
          </div>
        </div>
        {others.length === 0 ? <p className="mt-2 text-sm text-zinc-500">Şu an çevrimiçi başka üye yok.</p> : (
          <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
            {others.map((u) => (
              <li key={u.userId} className="flex items-center justify-between py-2.5 text-sm">
                <span><span className="mr-2 inline-block size-2 rounded-full bg-green-500" />{u.name}</span>
                <button
                  disabled={!!outgoing}
                  onClick={() => socket.emit("duel:challenge", { toUserId: u.userId, seconds }, (r: { ok: boolean; error?: string; id?: string }) => (r.ok ? setOutgoing(r.id!) : setMsg(r.error ?? null)))}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  ⚔️ Düelloya çağır
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
