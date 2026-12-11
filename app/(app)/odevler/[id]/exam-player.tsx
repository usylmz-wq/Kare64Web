"use client";
// 21.3 Öğrencinin sınav ekranı: başlamadan bilgi, sınavda geri sayım + soru x/n, bitince puan.
// Süreyi ve doğruluğu sunucu belirler (lib/exams.ts); burası sadece gösterir.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QuickPuzzle } from "@/components/quick-puzzle";
import type { ExamState } from "@/lib/exams";
import { answerExamAction, startExamAction } from "../actions";

const box = "rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";

function Marks({ results, total }: { results: string; total: number }) {
  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Soru sonuçları">
      {Array.from({ length: total }, (_, i) => {
        const r = results[i];
        return (
          <span
            key={i}
            title={`${i + 1}. soru`}
            className={`grid size-7 place-items-center rounded-md text-xs font-semibold ${
              r === "1" ? "bg-emerald-500 text-white" : r === "0" ? "bg-red-500 text-white" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
            }`}
          >
            {r === "1" ? "✓" : r === "0" ? "✗" : i + 1}
          </span>
        );
      })}
    </div>
  );
}

export function ExamPlayer({ assignmentId, initial }: { assignmentId: string; initial: ExamState }) {
  const router = useRouter();
  const [state, setState] = useState<ExamState>(initial);
  // Sunucu saatini yerel saate çevir (bilgisayar saati farklı olabilir)
  const [endsLocal, setEndsLocal] = useState(() => (initial.status === "running" ? Date.now() + (initial.endsAt - initial.serverNow) : 0));
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<boolean | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  function apply(s: ExamState) {
    setState(s);
    if (s.status === "running") setEndsLocal(Date.now() + (s.endsAt - s.serverNow));
    if (s.status === "finished") router.refresh(); // eğitmen/özet bölümleri güncellensin
  }

  async function start() {
    setBusy(true);
    setError(null);
    const r = await startExamAction(assignmentId);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    apply(r.state);
  }

  async function answer(played: string[], timeUp = false) {
    if (state.status !== "running") return;
    setBusy(true);
    const r = await answerExamAction(assignmentId, state.index, played, timeUp);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setError(null);
    if (r.correct !== null) {
      setFlash(r.correct);
      setTimeout(() => setFlash(null), 900);
    }
    apply(r.state);
  }

  const left = state.status === "running" && now ? Math.max(0, endsLocal - now) : 0;
  const timeUp = state.status === "running" && now > 0 && left === 0;
  // Süre bitince sunucuya "süre doldu" de; sunucu kendi saatiyle kontrol edip sınavı kapatır
  useEffect(() => {
    if (!timeUp) return;
    const t = setTimeout(() => void answer([], true), 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sadece süre sıfırlanınca
  }, [timeUp]);

  if (state.status === "closed") {
    return <div className={`${box} text-center text-sm text-zinc-500`}>{state.reason}</div>;
  }

  if (state.status === "ready") {
    return (
      <div className={`${box} flex flex-col items-center gap-4 text-center`}>
        <p className="text-2xl font-semibold">⏱️ Sınav</p>
        <ul className="text-sm text-zinc-600 dark:text-zinc-300">
          <li><b>{state.total}</b> soru · <b>{state.minutes}</b> dakika</li>
          <li>Her soruya <b>tek</b> cevap verirsin, geri dönemezsin.</li>
          <li>Sınava <b>bir kez</b> girebilirsin; başlayınca süre durmaz.</li>
        </ul>
        <button onClick={start} disabled={busy} className="rounded-lg bg-green-600 px-8 py-3 text-lg font-semibold text-white disabled:opacity-60">
          {busy ? "Hazırlanıyor…" : "Sınava başla"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  if (state.status === "finished") {
    const m = Math.floor(state.usedSec / 60), s = state.usedSec % 60;
    return (
      <div className={`${box} flex flex-col items-center gap-4 text-center`}>
        <p className="text-sm text-zinc-500">Sınav bitti</p>
        <p className="text-6xl font-bold tabular-nums">{state.score}<span className="text-3xl text-zinc-400">/{state.total}</span></p>
        <p className="text-sm text-zinc-500">Süre: {m} dk {s} sn</p>
        <Marks results={state.results} total={state.total} />
      </div>
    );
  }

  const s = Math.ceil(left / 1000);
  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="relative">
        <QuickPuzzle key={state.puzzle.id} puzzle={state.puzzle} onDone={(p) => void answer(p)} disabled={busy || left === 0} />
        {flash !== null && (
          <div className={`pointer-events-none absolute inset-0 grid place-items-center text-7xl ${flash ? "text-emerald-500" : "text-red-500"}`}>{flash ? "✓" : "✗"}</div>
        )}
      </div>
      <div className="flex flex-col gap-4 lg:w-60">
        <div className={`rounded-xl p-4 text-center font-mono text-4xl tabular-nums text-white ${s <= 30 ? "bg-red-600" : "bg-brand"}`}>
          {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
        </div>
        <div className={`${box} p-4 text-center`}>
          <p className="text-sm text-zinc-500">Soru</p>
          <p className="text-3xl font-bold tabular-nums">{state.index + 1}<span className="text-xl text-zinc-400">/{state.total}</span></p>
        </div>
        <Marks results={state.results} total={state.total} />
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
