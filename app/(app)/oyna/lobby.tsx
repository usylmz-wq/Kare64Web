"use client";
// 8.3 Lobi: çevrimiçi kulüp üyeleri, meydan okuma (süre seçimi), kabul/ret, devam eden oyunlar.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveSocket } from "@/lib/live/client";
import { RoleLabel, type Role } from "@/lib/constants";

type Online = { userId: string; name: string; rating: number; role: Role };
type ActiveGame = { id: string; initialSec: number; incrementSec: number; simulId: string | null; white: { id: string; name: string }; black: { id: string; name: string } };
type Incoming = { id: string; from: { userId: string; name: string; rating: number }; initialSec: number; incrementSec: number; rated: boolean };

export const TIME_CONTROLS: [number, number, string][] = [
  [60, 0, "1+0"], [180, 2, "3+2"], [300, 0, "5+0"], [600, 0, "10+0"], [900, 10, "15+10"], [1800, 0, "30+0"],
];
const tc = (i: number, inc: number) => `${i / 60}+${inc}`;

export function Lobby({ canWatch }: { canWatch: boolean }) {
  const router = useRouter();
  const { socket, me, error } = useLiveSocket();
  const [online, setOnline] = useState<Online[]>([]);
  const [games, setGames] = useState<ActiveGame[]>([]);
  const [incoming, setIncoming] = useState<Incoming[]>([]);
  const [outgoing, setOutgoing] = useState<{ id: string; toName: string } | null>(null);
  const [target, setTarget] = useState<Online | null>(null);
  const [control, setControl] = useState(2);
  const [rated, setRated] = useState(true);
  const [color, setColor] = useState<"random" | "w" | "b">("random");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!socket) return;
    socket.on("lobby", (d: { online: Online[]; games: ActiveGame[] }) => {
      setOnline(d.online);
      setGames(d.games);
    });
    socket.on("challenge:incoming", (c: Incoming) => setIncoming((x) => [...x.filter((y) => y.id !== c.id), c]));
    socket.on("challenge:gone", ({ id, reason }: { id: string; reason: string }) => {
      setIncoming((x) => x.filter((y) => y.id !== id));
      setOutgoing((o) => {
        if (o?.id === id) setMsg(`Meydan okuma: ${reason}`);
        return o?.id === id ? null : o;
      });
    });
    socket.on("game:start", ({ gameId }: { gameId: string }) => router.push(`/oyna/${gameId}`));
    socket.emit("lobby:refresh");
    return () => {
      socket.off("lobby");
      socket.off("challenge:incoming");
      socket.off("challenge:gone");
      socket.off("game:start");
    };
  }, [socket, router]);

  function send() {
    if (!socket || !target) return;
    const [initialSec, incrementSec] = TIME_CONTROLS[control];
    socket.emit("challenge:send", { toUserId: target.userId, initialSec, incrementSec, rated, color }, (r: { ok: boolean; error?: string; challengeId?: string }) => {
      if (r.ok) {
        setOutgoing({ id: r.challengeId!, toName: target.name });
        setMsg(null);
      } else setMsg(r.error ?? "Gönderilemedi.");
      setTarget(null);
    });
  }

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>;
  if (!socket || !me) return <p className="text-zinc-500">Canlı sunucuya bağlanılıyor…</p>;

  const others = online.filter((u) => u.userId !== me.userId);
  const myGame = games.find((g) => g.white.id === me.userId || g.black.id === me.userId);

  return (
    <div className="flex flex-col gap-6">
      {myGame && (
        <Link href={`/oyna/${myGame.id}`} className="rounded-xl border border-amber-300 bg-amber-50 p-4 font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Devam eden bir oyunun var → oyuna dön
        </Link>
      )}

      {incoming.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-300 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/40">
          <p className="text-sm">
            <b>{c.from.name}</b> ({c.from.rating}) sana meydan okuyor · {tc(c.initialSec, c.incrementSec)} · {c.rated ? "puanlı" : "puansız"}
          </p>
          <div className="flex gap-2">
            <button onClick={() => socket.emit("challenge:accept", { id: c.id }, (r: { ok: boolean; error?: string }) => !r.ok && setMsg(r.error ?? null))} className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white">Kabul et</button>
            <button onClick={() => { socket.emit("challenge:decline", { id: c.id }); setIncoming((x) => x.filter((y) => y.id !== c.id)); }} className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700">Reddet</button>
          </div>
        </div>
      ))}

      {outgoing && (
        <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 text-sm dark:border-zinc-800">
          <span>{outgoing.toName} yanıt bekleniyor…</span>
          <button onClick={() => { socket.emit("challenge:decline", { id: outgoing.id }); setOutgoing(null); }} className="text-zinc-500 underline">İptal</button>
        </div>
      )}
      {msg && <p className="text-sm text-amber-700 dark:text-amber-400">{msg}</p>}

      <section className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">Çevrimiçi ({others.length})</h2>
        {others.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">Şu an çevrimiçi başka üye yok.</p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
            {others.map((u) => (
              <li key={u.userId} className="py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm"><span className="mr-2 inline-block size-2 rounded-full bg-green-500" />{u.name} <span className="text-zinc-500">· {u.rating} · {RoleLabel[u.role]}</span></span>
                  <button disabled={!!outgoing} onClick={() => setTarget(target?.userId === u.userId ? null : u)} className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900">
                    Meydan oku
                  </button>
                </div>
                {target?.userId === u.userId && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
                    {TIME_CONTROLS.map(([, , label], i) => (
                      <button key={label} onClick={() => setControl(i)} className={`rounded-md px-2.5 py-1 text-sm ${control === i ? "bg-brand text-white" : "border border-zinc-300 dark:border-zinc-700"}`}>{label}</button>
                    ))}
                    <select value={color} onChange={(e) => setColor(e.target.value as "random" | "w" | "b")} className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900" aria-label="Renk">
                      <option value="random">Rastgele renk</option><option value="w">Beyaz</option><option value="b">Siyah</option>
                    </select>
                    <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={rated} onChange={(e) => setRated(e.target.checked)} /> Puanlı</label>
                    <button onClick={send} className="ml-auto rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white transition hover:brightness-110">Gönder</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">Devam eden oyunlar ({games.length})</h2>
        {games.length === 0 ? <p className="mt-2 text-sm text-zinc-500">Şu an oynanan oyun yok.</p> : (
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {games.map((g) => {
              const mine = g.white.id === me.userId || g.black.id === me.userId;
              return (
                <li key={g.id} className="flex items-center justify-between">
                  <span>♔ {g.white.name} – ♚ {g.black.name} · {g.simulId ? "simultane" : tc(g.initialSec, g.incrementSec)}</span>
                  {(mine || canWatch) && <Link href={`/oyna/${g.id}`} className="underline">{mine ? "Oyuna dön" : "İzle"}</Link>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
