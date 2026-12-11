"use client";
// 18.1 Müfredat dersi oynatıcı: öğrenci dersi bölüm bölüm çalışır.
// - Anlatım: açıklamayı oku, hamleleri ▶ ile oynat, "Devam" → bölüm biter
// - Soru: doğru hamleyi bul (rakip cevabı otomatik), çözünce bölüm biter
// Bitiş sunucuya bildirilir (onComplete); soru bölümünü sunucu hamlelerle yeniden doğrular.
// preview: eğitmen önizlemesi → kayıt yok, bütün bölümler açık.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { canSpeak, speak, stopSpeaking, wait } from "@/lib/speech";
import { isCapture, playMoveSound, thinkMs } from "@/lib/move-sound";
import Link from "next/link";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { isAcceptable, parseMoves, playUci, uci } from "@/lib/puzzle-logic";
import { StepType, StepTypeLabel, isGameStep } from "@/lib/constants";
import { FindSquare, PieceMoves, ReachTarget, SafeSquare } from "@/components/learn-games";
import type { FindSquareData, PieceMovesData, ReachTargetData, SafeSquareData } from "@/lib/learn/types";

// audio: 20.2 eğitmenin ses kaydı (anlatım bölümü) + her pozisyonun kayıttaki başlangıcı (ms)
export type PlayerStep = { id: string; type: string; title: string; text: string | null; fen: string; moves: string; data?: string | null; audio?: { src: string; marks: number[] } | null };

// 20.2 "🔊 Dinle": metni tarayıcı sesiyle oku (tekrar basınca durur)
function ListenButton({ text, className }: { text: string; className: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  if (!text) return null;
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        if (on || !canSpeak()) return (stopSpeaking(), setOn(false));
        setOn(true);
        await speak(text);
        setOn(false);
      }}
    >
      {on ? "⏹ Durdur" : "🔊 Dinle"}
    </button>
  );
}
type Pos = { fen: string; lastMove: string | null };

export function LessonPlayer({
  title, goal, steps, doneIds, preview, backHref, onComplete, compact = false,
}: {
  compact?: boolean; // 20.1 kütüphane: bölümler üstte satır olarak (sol sütunu ders listesi kullanır), başlık/not sayfada
  title: string;
  goal?: string | null; // 18.4 dersin hedefi (müfredattaki açıklama)
  steps: PlayerStep[];
  doneIds: string[];
  preview: boolean;
  backHref: string;
  onComplete?: (stepId: string, moves: string[]) => Promise<{ error?: string }>;
}) {
  const [done, setDone] = useState(() => new Set(doneIds));
  // Kaldığın yerden: ilk bitmemiş bölüm
  const firstOpen = steps.findIndex((s) => !doneIds.includes(s.id));
  const [idx, setIdx] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const step = steps[idx];
  const allDone = steps.every((s) => done.has(s.id));
  // Öğrenci sırayla ilerler: bitmiş bölümler + ilk açık bölüm seçilebilir (önizlemede hepsi)
  const reachable = (i: number) => preview || i <= steps.findIndex((s) => !done.has(s.id)) || done.has(steps[i].id) || allDone;

  async function finish(moves: string[]) {
    if (done.has(step.id) && !preview) return;
    setError(null);
    if (!preview && onComplete) {
      setSaving(true);
      const r = await onComplete(step.id, moves);
      setSaving(false);
      if (r.error) return setError(r.error);
    }
    setDone((d) => new Set(d).add(step.id));
  }

  const pct = Math.round((steps.filter((s) => done.has(s.id)).length / steps.length) * 100);

  const stepIcon = (t: string) => (isGameStep(t) ? "🎮 " : t === StepType.QUIZ ? "🎯 " : "📖 ");

  if (compact) {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 flex items-center gap-3">
            <span className="text-xs font-medium text-brand">{steps.filter((s) => done.has(s.id)).length} / {steps.length} bölüm tamamlandı</span>
            <div className="h-1.5 flex-1 rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} /></div>
          </div>
          <ol className="flex flex-wrap gap-1.5">
            {steps.map((s, i) => (
              <li key={s.id}>
                <button
                  disabled={!reachable(i)}
                  onClick={() => { setIdx(i); setError(null); }}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm transition disabled:opacity-40 ${i === idx ? "border-brand bg-brand/10 font-medium" : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-700"}`}
                >
                  <span className={`grid size-4 place-items-center rounded-full text-[9px] font-bold ${done.has(s.id) ? "bg-brand text-white" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"}`}>{done.has(s.id) ? "✓" : i + 1}</span>
                  {stepIcon(s.type)}{s.title}
                </button>
              </li>
            ))}
          </ol>
        </div>
        {isGameStep(step.type) ? (
          <GameStepView key={step.id} step={step} isDone={done.has(step.id)} saving={saving} error={error} onFinish={finish} onNext={idx < steps.length - 1 ? () => { setIdx(idx + 1); setError(null); } : null} />
        ) : (
          <StepView key={step.id} step={step} isDone={done.has(step.id)} saving={saving} error={error} onFinish={finish} onNext={idx < steps.length - 1 ? () => { setIdx(idx + 1); setError(null); } : null} />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <aside className="order-2 flex flex-col gap-3 lg:order-1 lg:w-72">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="font-semibold">{title}</p>
          {goal && <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300"><span aria-hidden>🎯</span> <span className="font-medium">Hedef:</span> {goal}</p>}
          <p className="mt-1 text-xs font-medium text-brand">{steps.filter((s) => done.has(s.id)).length} / {steps.length} bölüm tamamlandı</p>
          <div className="mt-2 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} /></div>
        </div>
        <ol className="flex flex-col gap-1.5">
          {steps.map((s, i) => {
            const isDone = done.has(s.id);
            const can = reachable(i);
            return (
              <li key={s.id}>
                <button
                  disabled={!can}
                  onClick={() => { setIdx(i); setError(null); }}
                  className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition disabled:opacity-40 ${i === idx ? "border-brand bg-brand/10" : "border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"}`}
                >
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${isDone ? "bg-brand text-white" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"}`}>{isDone ? "✓" : i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{stepIcon(s.type)}{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <Link href={backHref} className="text-sm text-zinc-500 hover:underline">← Geri dön</Link>
      </aside>

      <div className="order-1 flex-1 lg:order-2">
        {preview && (
          <p className="mb-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300">
            Önizleme: öğrencinin göreceği hâli. İlerleme kaydedilmez.
          </p>
        )}
        {isGameStep(step.type) ? (
          <GameStepView
            key={step.id}
            step={step}
            isDone={done.has(step.id)}
            saving={saving}
            error={error}
            onFinish={finish}
            onNext={idx < steps.length - 1 ? () => { setIdx(idx + 1); setError(null); } : null}
          />
        ) : (
        <StepView
          key={step.id}
          step={step}
          isDone={done.has(step.id)}
          saving={saving}
          error={error}
          onFinish={finish}
          onNext={idx < steps.length - 1 ? () => { setIdx(idx + 1); setError(null); } : null}
        />
        )}
        {allDone && idx === steps.length - 1 && done.has(step.id) && (
          <div className="mt-4 rounded-xl bg-brand/10 p-4 text-center">
            <p className="text-2xl">🎉</p>
            <p className="font-semibold text-brand">Dersi bitirdin!</p>
            <Link href={backHref} className="mt-2 inline-block text-sm underline">Geri dön</Link>
          </div>
        )}
      </div>
    </div>
  );
}

function StepView({ step, isDone, saving, error, onFinish, onNext }: {
  step: PlayerStep; isDone: boolean; saving: boolean; error: string | null;
  onFinish: (moves: string[]) => void; onNext: (() => void) | null;
}) {
  const moves = useMemo(() => parseMoves(step.moves), [step.moves]);
  const quiz = step.type === StepType.QUIZ;
  const solver = new Chess(step.fen).turn();
  const [history, setHistory] = useState<Pos[]>([{ fen: step.fen, lastMove: null }]);
  // Taş sesi: yeni hamle eklendiğinde (geri alma / baştan başlatma sessiz)
  const prevLen = useRef(1);
  useEffect(() => {
    const prev = prevLen.current;
    prevLen.current = history.length;
    if (history.length <= prev) return;
    playMoveSound(isCapture(history[history.length - 2].fen, history[history.length - 1].fen));
  }, [history]);
  const [played, setPlayed] = useState<string[]>([]); // öğrencinin kendi hamleleri (sunucu doğrulaması için)
  const [wrongSq, setWrongSq] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [solved, setSolved] = useState(false);

  // 20.2 Anlatım: kayıt varsa onu çal (tahta kayıttaki zamanlarla ilerler), yoksa metni oku + hamleleri sırayla oynat
  const line = useMemo(() => {
    const c = new Chess(step.fen);
    const out: Pos[] = [{ fen: step.fen, lastMove: null }];
    for (const u of moves) if (playUci(c, u)) out.push({ fen: c.fen(), lastMove: u });
    return out;
  }, [step.fen, moves]);
  const [narrating, setNarrating] = useState(false);
  const run = useRef(0); // her başlatmada artar; eski döngü kendini bırakır
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => () => {
    run.current++;
    stopSpeaking();
  }, []);

  function stopNarration() {
    run.current++;
    stopSpeaking();
    audioRef.current?.pause();
    setNarrating(false);
  }
  async function startNarration() {
    const id = ++run.current;
    setHistory([line[0]]);
    setNarrating(true);
    if (step.audio && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => setNarrating(false));
      return;
    }
    if (step.text && canSpeak()) await speak(step.text);
    for (let i = 1; i < line.length; i++) {
      await wait(thinkMs()); // "düşünme" beklemesi
      if (run.current !== id) return;
      setHistory(line.slice(0, i + 1));
    }
    if (run.current === id) setNarrating(false);
  }
  function onAudioTime() {
    if (!step.audio || !audioRef.current) return;
    const t = audioRef.current.currentTime * 1000;
    let k = 0;
    step.audio.marks.forEach((m, i) => m <= t + 50 && (k = i));
    const n = Math.min(k, line.length - 1);
    if (n !== history.length - 1) setHistory(line.slice(0, n + 1));
  }

  const current = history[history.length - 1];
  const ply = history.length - 1;
  const next = ply < moves.length ? moves[ply] : null;
  const explainEnd = !quiz && !next;

  const push = (h: Pos[], u: string) => {
    const c = new Chess(h[h.length - 1].fen);
    return playUci(c, u) ? [...h, { fen: c.fen(), lastMove: u }] : h;
  };

  function onMove(m: BoardMove): boolean {
    if (!quiz || !next || solved) return false;
    const u = uci(m);
    if (!isAcceptable(current.fen, next, u)) {
      setWrongSq(m.to);
      setTimeout(() => setWrongSq(null), 900);
      return false;
    }
    const mine = [...played, u];
    setPlayed(mine);
    setHint(false);
    let h = push(history, u);
    const mate = new Chess(h[h.length - 1].fen).isCheckmate();
    if (mate || h.length - 1 >= moves.length) {
      setHistory(h);
      setSolved(true);
      onFinish(mine);
      return true;
    }
    setHistory(h);
    const reply = moves[h.length - 1];
    setTimeout(() => {
      h = push(h, reply);
      setHistory(h);
      if (h.length - 1 >= moves.length) {
        setSolved(true);
        onFinish(mine);
      }
    }, thinkMs(1100, 1800)); // rakip hemen oynamaz, biraz düşünür
    return true;
  }

  function reset() {
    setHistory([{ fen: step.fen, lastMove: null }]);
    setPlayed([]);
    setSolved(false);
    setHint(false);
  }

  const highlight: Record<string, CSSProperties> = {};
  if (quiz && hint && next) highlight[next.slice(0, 2)] = { backgroundColor: "rgba(34,197,94,.55)" };
  if (wrongSq) highlight[wrongSq] = { backgroundColor: "rgba(239,68,68,.6)" };
  const btn = "rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800";
  const primary = "rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:brightness-110 disabled:opacity-50";
  const finished = isDone || solved;

  return (
    <div className="flex flex-col gap-4 xl:flex-row">
      <ChessBoard
        fen={current.fen}
        orientation={solver === "w" ? "white" : "black"}
        onMove={quiz && !solved ? onMove : undefined}
        movableColor={quiz ? solver : null}
        lastMove={current.lastMove}
        highlight={highlight}
        showFlip={false}
      />
      <div className="flex flex-1 flex-col gap-3 xl:max-w-sm">
        <p className={`text-xs font-semibold uppercase tracking-wide ${quiz ? "text-violet-600 dark:text-violet-400" : "text-sky-600 dark:text-sky-400"}`}>{quiz ? "🎯 Soru" : "📖 Anlatım"}</p>
        <h2 className="text-xl font-bold">{step.title}</h2>
        {step.text && <p className="whitespace-pre-wrap leading-relaxed text-zinc-700 dark:text-zinc-300">{step.text}</p>}

        {!quiz && (step.text || moves.length > 0) && (
          <>
            {step.audio && <audio ref={audioRef} src={step.audio.src} preload="auto" onTimeUpdate={onAudioTime} onEnded={() => setNarrating(false)} className="hidden" />}
            <button
              type="button"
              onClick={narrating ? stopNarration : startNarration}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-white shadow-sm transition ${narrating ? "bg-zinc-600 hover:bg-zinc-700" : "bg-emerald-600 hover:bg-emerald-700"}`}
            >
              <span className="grid size-9 place-items-center rounded-full bg-white/20 text-lg">{narrating ? "⏸" : "▶"}</span>
              <span>
                <span className="block font-semibold">{narrating ? "Anlatılıyor… durdurmak için bas" : "Haydi başlayalım!"}</span>
                {!narrating && <span className="block text-xs opacity-80">{step.audio ? "🎙 Eğitmenin sesiyle anlatım" : "Anlatımı başlatmak için bas"}</span>}
              </span>
            </button>
          </>
        )}

        {quiz ? (
          <p className={`font-semibold ${solved ? "text-green-700 dark:text-green-400" : wrongSq ? "text-red-600 dark:text-red-400" : ""}`} aria-live="polite">
            {solved ? "✓ Doğru! Bölüm tamamlandı." : wrongSq ? "✗ Olmadı, tekrar dene." : `${solver === "w" ? "Beyaz" : "Siyah"} oynar: en iyi hamleyi bul.`}
          </p>
        ) : (
          moves.length > 0 && <p className="text-sm text-zinc-500">{ply}/{moves.length} hamle · ▶ ile oynat</p>
        )}

        <div className="flex flex-wrap gap-2">
          {!quiz && moves.length > 0 && (
            <>
              <button className={btn} onClick={() => setHistory(history.slice(0, -1))} disabled={history.length <= 1 || narrating}>◀</button>
              <button className={btn} onClick={() => next && setHistory(push(history, next))} disabled={!next || narrating}>Hamle ▶</button>
            </>
          )}
          {quiz && <ListenButton text={step.text ?? ""} className={btn} />}
          {quiz && !solved && <button className={btn} onClick={() => setHint(true)} disabled={hint}>💡 İpucu</button>}
          {quiz && <button className={btn} onClick={reset} disabled={history.length <= 1}>↺ Baştan</button>}
        </div>

        {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
        <div className="flex flex-wrap gap-2">
          {!quiz && !isDone && (
            <button className={primary} onClick={() => onFinish([])} disabled={!explainEnd || saving}>
              {saving ? "Kaydediliyor…" : explainEnd ? "Anladım, devam ✓" : "Önce hamleleri oynat"}
            </button>
          )}
          {finished && onNext && <button className={primary} onClick={onNext} disabled={saving}>Sonraki bölüm →</button>}
        </div>
      </div>
    </div>
  );
}

// 18.2 Mini oyun bölümü: öğrenme yolundaki oyunların aynısı. Bitince yaptıkları (proof) sunucuya gider.
function GameStepView({ step, isDone, saving, error, onFinish, onNext }: {
  step: PlayerStep; isDone: boolean; saving: boolean; error: string | null;
  onFinish: (proof: string[]) => void; onNext: (() => void) | null;
}) {
  const data = useMemo(() => {
    try { return JSON.parse(step.data ?? ""); } catch { return null; }
  }, [step.data]);
  const [round, setRound] = useState(0); // "Tekrar oyna" → oyunu baştan kur
  const [finished, setFinished] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const primary = "rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:brightness-110 disabled:opacity-50";
  const btn = "rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800";

  if (!data) return <p className="text-sm text-red-600">Bu bölümün ayarları bozuk.</p>;
  const done = (r: { proof?: string[] }) => {
    setFinished(true);
    onFinish(r.proof ?? []);
  };
  const common = { onDone: done, onMistake: () => setMistakes((m) => m + 1) };

  return (
    <div className="flex flex-col gap-4 xl:flex-row">
      <div key={round} className="w-full max-w-[560px]">
        {finished ? (
          <div className="grid aspect-square place-items-center rounded-lg bg-brand/10 text-center">
            <div>
              <p className="text-5xl">🎉</p>
              <p className="mt-2 text-xl font-bold text-brand">Harika!</p>
              <p className="text-sm text-zinc-500">{mistakes === 0 ? "Hiç hata yapmadın." : `${mistakes} hata`}</p>
            </div>
          </div>
        ) : step.type === StepType.FIND_SQUARE ? <FindSquare data={data as FindSquareData} {...common} />
          : step.type === StepType.PIECE_MOVES ? <PieceMoves data={data as PieceMovesData} {...common} />
          : step.type === StepType.SAFE_SQUARE ? <SafeSquare data={data as SafeSquareData} {...common} />
          : <ReachTarget data={data as ReachTargetData} onDone={done} />}
      </div>
      <div className="flex flex-1 flex-col gap-3 xl:max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">🎮 {StepTypeLabel[step.type as StepType]}</p>
        <h2 className="text-xl font-bold">{step.title}</h2>
        {step.text && <p className="whitespace-pre-wrap leading-relaxed text-zinc-700 dark:text-zinc-300">{step.text}</p>}
        <div><ListenButton text={[step.title, step.text].filter(Boolean).join(". ")} className={btn} /></div>
        {step.type !== StepType.REACH_TARGET && !finished && <p className="text-sm text-zinc-500">Hata: <b>{mistakes}</b></p>}
        {(finished || isDone) && <p className="font-semibold text-green-700 dark:text-green-400">✓ Bölüm tamamlandı.</p>}
        {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
        <div className="flex flex-wrap gap-2">
          {finished && <button className={btn} onClick={() => { setFinished(false); setMistakes(0); setRound((r) => r + 1); }}>↺ Tekrar oyna</button>}
          {(finished || isDone) && onNext && <button className={primary} onClick={onNext} disabled={saving}>Sonraki bölüm →</button>}
        </div>
      </div>
    </div>
  );
}
