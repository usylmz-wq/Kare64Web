"use client";
// 19.2 Anlatımlı oynatıcı: hamleler sırayla oynatılır, her hamlenin açıklaması tarayıcının
// Türkçe sesiyle okunur (Web Speech API; paket yok). Ses kapalıysa açıklamayı okuma süresi kadar bekler.

import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";

const SPEEDS = [0.75, 1, 1.25, 1.5];
const MOVE_PAUSE_MS = 1100; // açıklaması olmayan hamleden sonra bekleme (×1)

// İptal (durdur / elle hamle) bekleme bitince signal.cancelled ile anlaşılır
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

// Metni oku; bitince (ya da iptal edilince) çözülür
function speak(text: string, rate: number) {
  return new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "tr-TR";
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("tr"));
    if (voice) u.voice = voice;
    u.rate = rate;
    // Bazı tarayıcılar "bitti" olayını göndermeyebilir → en geç okuma süresi + 3 sn sonra devam et
    const safety = setTimeout(resolve, (text.length * 110) / rate + 3000);
    u.onend = u.onerror = () => {
      clearTimeout(safety);
      resolve();
    };
    speechSynthesis.speak(u);
  });
}

type Score = { found: number; total: number };
type Finish = (found: number[]) => Promise<{ best?: number; total?: number; error?: string }>;
const TRIES = 2; // ★ hamlede deneme hakkı; sonra doğru hamle gösterilir

// stars: öğrencinin bulacağı hamlelerin sırası (moves[] içinde, 0'dan) · onFinish: Sına sonucu sunucuya
// audio: 19.4 eğitmenin ses kaydı + her pozisyonun kayıttaki başlangıcı (ms); İzle modunda tarayıcı sesi yerine çalar
export function ChapterPlayer({
  moves, comments, color, stars = [], onFinish, best: initialBest = null, audio = null,
}: {
  audio?: { src: string; marks: number[] } | null;
  moves: string[];
  comments: string[];
  color: "w" | "b";
  stars?: number[];
  onFinish?: Finish;
  best?: Score | null;
}) {
  // Her yarım hamleden sonraki pozisyon ve SAN gösterimi
  const { fens, san } = useMemo(() => {
    const chess = new Chess();
    const f = [chess.fen()];
    const s: string[] = [];
    for (const u of moves) {
      s.push(chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
      f.push(chess.fen());
    }
    return { fens: f, san: s };
  }, [moves]);
  const n = moves.length;

  const [ply, setPly] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [sound, setSound] = useState(true);
  const [hasVoice, setHasVoice] = useState(true);

  // 19.3 Sına modu
  const starSet = useMemo(() => new Set(stars), [stars]);
  const [quiz, setQuiz] = useState(false);
  const [waiting, setWaiting] = useState(false); // öğrenci moves[ply] hamlesini bulacak
  const [tries, setTries] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [result, setResult] = useState<Score | null>(null);
  const [best, setBest] = useState<Score | null>(initialBest);
  const foundRef = useRef<number[]>([]);

  // 19.4 Ses kaydı modu (Sına'da tarayıcı sesi kullanılır: kayıt ★ hamlelerde durdurulamaz)
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioOn = useRef(false); // kaydı biz başlattık mı (pause olayını sadece o zaman dinle)
  const useAudio = !!audio && !quiz;

  // Effect içinde güncel değerleri okumak için (bağımlılık olup tekrar okutmasın)
  const settings = useRef({ speed, sound });
  const userMoved = useRef(false);
  useEffect(() => {
    settings.current = { speed, sound };
  }, [speed, sound]);
  useEffect(() => {
    foundRef.current = found;
  }, [found]);

  useEffect(() => {
    setHasVoice(canSpeak()); // eslint-disable-line react-hooks/set-state-in-effect -- tarayıcı desteği sadece istemcide bilinir
    return () => {
      if (canSpeak()) speechSynthesis.cancel();
    };
  }, []);

  // Anlatım: oynarken açıklamayı oku/bekle, sonra bir sonraki hamle. Elle gezinirken sadece okur.
  useEffect(() => {
    const signal = { cancelled: false };
    if (canSpeak()) speechSynthesis.cancel();
    if (useAudio) return; // kayıt çalıyor: tahta kayıttaki zamanlara göre ilerler (onTimeUpdate)
    const { speed: rate, sound: on } = settings.current;
    const text = comments[ply];
    const voice = on && canSpeak();

    if (!playing) {
      if (userMoved.current && voice && text) speak(text, rate);
      return () => {
        signal.cancelled = true;
      };
    }
    (async () => {
      if (text) {
        if (voice) await speak(text, rate);
        else await wait(Math.max(1500, text.length * 55) / rate); // okuma süresi
      }
      if (quiz && starSet.has(ply)) {
        // Sıradaki hamle yıldızlı: dur, öğrenci bulsun
        if (signal.cancelled) return;
        setPlaying(false);
        setWaiting(true);
        setFeedback(null); // önceki ★ hamlenin mesajı kalmasın
        return;
      }
      await wait(MOVE_PAUSE_MS / rate);
      if (signal.cancelled) return;
      if (ply < n) return setPly(ply + 1);
      setPlaying(false);
      if (!quiz) return;
      // Sına bitti: sonucu göster ve kaydet (bulunanlar ref'ten: effect bağımlılığı olmasın)
      setResult({ found: foundRef.current.length, total: starSet.size });
      const saved = onFinish ? await onFinish(foundRef.current) : null;
      if (saved?.best !== undefined && saved.total !== undefined) setBest({ found: saved.best, total: saved.total });
    })();
    return () => {
      signal.cancelled = true;
    };
  }, [ply, playing, comments, n, quiz, starSet, onFinish, useAudio]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  function stopAudio() {
    audioOn.current = false;
    audioRef.current?.pause();
  }
  // Kayıt çalarken: geçen süreye göre hangi pozisyondayız?
  function onTimeUpdate() {
    if (!audio || !audioRef.current || !audioOn.current) return;
    const t = audioRef.current.currentTime * 1000;
    let k = 0;
    audio.marks.forEach((m, i) => m <= t + 50 && (k = i));
    if (k !== ply) setPly(Math.min(k, n));
  }
  function onAudioStop() {
    if (!audioOn.current) return;
    audioOn.current = false;
    setPlaying(false);
  }

  function startQuiz() {
    stopAudio();
    userMoved.current = true;
    setQuiz(true);
    setPly(0);
    setFound([]);
    setTries(0);
    setWaiting(false);
    setFeedback(null);
    setResult(null);
    setPlaying(true);
  }
  function stopQuiz() {
    setQuiz(false);
    setWaiting(false);
    setPlaying(false);
    setFeedback(null);
    setResult(null);
  }

  // Öğrenci ★ hamlede bir hamle denedi
  function onQuizMove(m: BoardMove) {
    if (!waiting) return false;
    const want = moves[ply];
    if (m.from + m.to === want.slice(0, 4)) {
      setFound((f) => [...f, ply]);
      setFeedback({ ok: true, text: `★ Doğru! ${san[ply]}` });
    } else if (tries + 1 < TRIES) {
      setTries(tries + 1);
      setFeedback({ ok: false, text: "Olmadı, bir daha dene." });
      return false;
    } else {
      setFeedback({ ok: false, text: `Doğru hamle: ${san[ply]}` });
    }
    setTries(0);
    setWaiting(false);
    setPly(ply + 1);
    setPlaying(true);
    return true;
  }

  function go(p: number) {
    if (quiz) return; // Sına'da ileri/geri yok
    stopAudio();
    userMoved.current = true;
    setPlaying(false);
    setPly(Math.max(0, Math.min(n, p)));
  }
  function togglePlay() {
    userMoved.current = true;
    if (waiting) return;
    if (useAudio && audio && audioRef.current) {
      if (playing) {
        stopAudio();
        return setPlaying(false);
      }
      const last = audio.marks.length - 1;
      const from = ply >= n || (ply >= last && audioRef.current.ended) ? 0 : Math.min(ply, last);
      setPly(from);
      audioRef.current.currentTime = audio.marks[from] / 1000;
      audioRef.current.playbackRate = speed;
      audioOn.current = true;
      setPlaying(true);
      audioRef.current.play().catch(() => onAudioStop());
      return;
    }
    if (playing) return setPlaying(false);
    if (quiz && ply >= n) return startQuiz();
    if (ply >= n) setPly(0); // sondaysa baştan
    setPlaying(true);
  }

  // Klavye: ← → hamle, boşluk oynat/durdur
  const keys = useRef({ go, togglePlay, ply });
  useEffect(() => {
    keys.current = { go, togglePlay, ply };
  });
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select")) return;
      const k = keys.current;
      if (e.key === "ArrowRight") k.go(k.ply + 1);
      else if (e.key === "ArrowLeft") k.go(k.ply - 1);
      else if (e.key === " ") k.togglePlay();
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const btn = "grid size-10 place-items-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition hover:border-zinc-400 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200";
  const comment = comments[ply];

  const tab = (on: boolean) => `rounded-lg px-3 py-1.5 text-sm font-medium transition ${on ? "bg-brand text-white shadow-sm" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"}`;
  const shown = quiz ? san.slice(0, ply) : san; // Sına'da ileriki hamleler gizli

  return (
    <div className="flex flex-col gap-3">
      {audio && <audio ref={audioRef} src={audio.src} preload="auto" onTimeUpdate={onTimeUpdate} onPause={onAudioStop} onEnded={onAudioStop} className="hidden" />}
      {/* Mod seçimi: İzle / Sına (yıldızlı hamle varsa) */}
      {starSet.size > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button className={tab(!quiz)} onClick={stopQuiz}>📺 İzle</button>
          <button className={tab(quiz)} onClick={startQuiz}>★ Sına ({starSet.size} hamle)</button>
          {best && <span className="ml-auto text-sm text-zinc-500">En iyi sonucun: <b className="text-amber-500">★ {best.found}/{best.total}</b></span>}
        </div>
      )}

      <div className={`rounded-xl border bg-white p-3 shadow-sm dark:bg-zinc-900 ${waiting ? "border-amber-400 ring-2 ring-amber-300/50" : "border-zinc-200 dark:border-zinc-800"}`}>
        <ChessBoard
          fen={fens[ply]}
          orientation={color === "w" ? "white" : "black"}
          lastMove={ply > 0 ? moves[ply - 1] : null}
          onMove={waiting ? onQuizMove : undefined}
          movableColor={color}
          sizeClass="mx-auto w-full max-w-[520px]"
        />
      </div>

      {/* Kontroller */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        {!quiz && (
          <>
            <button className={btn} onClick={() => go(0)} disabled={ply === 0} aria-label="Başa dön">⏮</button>
            <button className={btn} onClick={() => go(ply - 1)} disabled={ply === 0} aria-label="Önceki hamle">◀</button>
          </>
        )}
        <button
          onClick={togglePlay}
          disabled={waiting}
          aria-label={playing ? "Durdur" : "Oynat"}
          className="grid size-12 place-items-center rounded-full bg-emerald-500 text-xl text-white shadow transition hover:bg-emerald-600 disabled:opacity-40"
        >
          {playing ? "⏸" : "▶"}
        </button>
        {!quiz ? (
          <>
            <button className={btn} onClick={() => go(ply + 1)} disabled={ply === n} aria-label="Sonraki hamle">▶</button>
            <button className={btn} onClick={() => go(n)} disabled={ply === n} aria-label="Sona git">⏭</button>
          </>
        ) : (
          <button className={`${btn} w-auto px-3 text-sm`} onClick={startQuiz}>↺ Baştan</button>
        )}
        <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Hız" className="h-10 rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-700 dark:bg-zinc-900">
          {SPEEDS.map((x) => (
            <option key={x} value={x}>×{x}</option>
          ))}
        </select>
        {useAudio ? (
          <span className="rounded-lg bg-brand/10 px-3 py-2 text-sm font-medium text-brand" title="Bu bölümü eğitmen kendi sesiyle anlattı">🎙 Eğitmenin sesi</span>
        ) : hasVoice && (
          <button className={`${btn} w-auto px-3 text-sm`} onClick={() => setSound((x) => !x)} aria-pressed={sound} title="Açıklamaları sesli oku">
            {sound ? "🔊 Ses açık" : "🔇 Ses kapalı"}
          </button>
        )}
        <span className="ml-auto flex items-center gap-3 text-sm tabular-nums text-zinc-500">
          {quiz && <span className="font-semibold text-amber-500">★ {found.length}/{starSet.size}</span>}
          <span>{ply} / {n}</span>
        </span>
      </div>

      {/* Sına geri bildirimi */}
      {quiz && (waiting || feedback || result) && (
        <div aria-live="polite" className={`rounded-xl border p-4 font-medium ${result ? "border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/40" : feedback?.ok ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : waiting && !feedback ? "border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/40" : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"}`}>
          {result ? (
            <>🏁 Bitti! <b>★ {result.found}/{result.total}</b> yıldızlı hamleyi buldun.{result.found === result.total ? " Harika, hepsi doğru! 🎉" : " ↺ Baştan ile tekrar deneyebilirsin."}</>
          ) : waiting && (!feedback || feedback.ok === false) ? (
            <>⭐ Sıra sende: {color === "w" ? "beyazın" : "siyahın"} en iyi hamlesini tahtada oyna.{feedback && <span className="block text-sm">{feedback.text}</span>}</>
          ) : (
            feedback?.text
          )}
        </div>
      )}

      {/* Açıklama */}
      <div className="min-h-16 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900" aria-live="polite">
        {comment ? (
          <p className="leading-relaxed"><span aria-hidden>💬 </span>{comment}</p>
        ) : (
          <p className="text-sm text-zinc-400">{ply === 0 ? (quiz ? "Anlatım ★ hamlelerde durur; o hamleyi sen bulursun." : "▶ ile başlat ya da → tuşuyla hamle hamle ilerle.") : "Bu hamlede açıklama yok."}</p>
        )}
      </div>

      {/* Hamle listesi (İzle'de tıklayınca o hamleye gider; ★ = yıldızlı hamle) */}
      <div className="flex min-h-12 flex-wrap gap-x-1 gap-y-1.5 rounded-xl border border-zinc-200 bg-white p-3 text-sm shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        {shown.map((x, i) => (
          <span key={i} className="flex items-center">
            {i % 2 === 0 && <span className="ml-1 text-zinc-400">{i / 2 + 1}.</span>}
            <button
              onClick={() => go(i + 1)}
              disabled={quiz}
              className={`rounded px-1.5 py-0.5 font-medium disabled:cursor-default ${ply === i + 1 ? "bg-brand text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"} ${quiz && found.includes(i) ? "text-amber-500" : ""}`}
            >
              {starSet.has(i) && <span className="mr-0.5 text-amber-500" aria-label="yıldızlı">★</span>}
              {x}
              {comments[i + 1] && <span className="ml-0.5 text-[10px] opacity-60" aria-label="açıklamalı">💬</span>}
            </button>
          </span>
        ))}
      </div>
      <p className="text-xs text-zinc-400">
        {quiz ? "Sına: her ★ hamlede iki deneme hakkın var." : "Kısayollar: ← → hamle, boşluk oynat/durdur."} Ses tarayıcının Türkçe sesiyle okunur.
      </p>
    </div>
  );
}
