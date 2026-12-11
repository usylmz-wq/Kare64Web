"use client";
// 19.4 / 20.2 Eğitmen kendi sesiyle anlatır: kayıt sürerken "Sonraki hamle" ile tahtayı ilerletir,
// her hamlenin kayıttaki zamanı (ms) saklanır → oynatırken tahta sesle birlikte ilerler.
// Açılış bölümü ve müfredat anlatım bölümü ortak kullanır (kaydet/sil eylemleri dışarıdan gelir).

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Chess } from "chess.js";
import { ChessBoard } from "@/components/chess-board";
import { FormMessage, dangerButtonClass, primaryButtonClass, secondaryButtonClass } from "@/app/(app)/ui";

type Msg = { error?: string; success?: string };

type Phase = "idle" | "recording" | "done";
// Tarayıcının desteklediği ilk biçim (Chrome/Edge: webm, Firefox: ogg, Safari: mp4)
const FORMATS: [string, string][] = [
  ["audio/webm;codecs=opus", ".webm"],
  ["audio/webm", ".webm"],
  ["audio/ogg;codecs=opus", ".ogg"],
  ["audio/mp4", ".m4a"],
];

// texts[k]: k. pozisyonda eğitmene gösterilecek metin (okuyabilsin diye)
export function AudioRecorder({
  startFen, moves, texts, color, hasAudio, onSave, onDelete,
}: {
  startFen?: string;
  moves: string[];
  texts: (string | null)[];
  color: "w" | "b";
  hasAudio: boolean;
  onSave: (fd: FormData) => Promise<Msg>;
  onDelete: () => Promise<Msg>;
}) {
  const fens = useMemo(() => {
    const chess = new Chess(startFen);
    return [chess.fen(), ...moves.map((u) => (chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), chess.fen()))];
  }, [moves, startFen]);
  const n = moves.length;

  const [phase, setPhase] = useState<Phase>("idle");
  const [ply, setPly] = useState(0);
  const [marks, setMarks] = useState<number[]>([]);
  const [blob, setBlob] = useState<{ url: string; data: Blob; ext: string } | null>(null);
  const [msg, setMsg] = useState<Msg>({});
  const [pending, start] = useTransition();
  const rec = useRef<{ recorder: MediaRecorder; stream: MediaStream; t0: number } | null>(null);

  // Sayfadan çıkınca mikrofonu bırak
  useEffect(() => () => rec.current?.stream.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => () => {
    if (blob) URL.revokeObjectURL(blob.url);
  }, [blob]);

  async function begin() {
    setMsg({});
    const fmt = FORMATS.find(([m]) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));
    if (!fmt) return setMsg({ error: "Bu tarayıcı ses kaydını desteklemiyor." });
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setMsg({ error: "Mikrofon izni verilmedi." });
    }
    const recorder = new MediaRecorder(stream, { mimeType: fmt[0] });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const data = new Blob(chunks, { type: fmt[0].split(";")[0] });
      setBlob({ url: URL.createObjectURL(data), data, ext: fmt[1] });
      setPhase("done");
    };
    recorder.start();
    rec.current = { recorder, stream, t0: performance.now() };
    setMarks([0]);
    setPly(0);
    setBlob(null);
    setPhase("recording");
  }

  function next() {
    if (!rec.current || ply >= n) return;
    const t = Math.round(performance.now() - rec.current.t0);
    setMarks((m) => [...m, t]);
    setPly(ply + 1);
  }

  function finish() {
    rec.current?.recorder.stop();
    rec.current = null;
  }

  // Kayıtta → tuşu = sonraki hamle
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  });
  useEffect(() => {
    if (phase !== "recording") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        nextRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  function save() {
    if (!blob) return;
    const fd = new FormData();
    fd.set("audio", new File([blob.data], "kayit" + blob.ext, { type: blob.data.type }));
    fd.set("marks", JSON.stringify(marks));
    start(async () => {
      const r = await onSave(fd);
      setMsg(r);
      if (!r.error) setPhase("idle");
    });
  }

  if (phase === "recording") {
    return (
      <div className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-sm font-medium text-rose-600">
          <span className="size-2.5 animate-pulse rounded-full bg-rose-600" /> Kayıt sürüyor — anlat, hamleye geçerken “Sonraki hamle”ye bas (→ tuşu da olur).
        </p>
        <div className="grid gap-4 md:grid-cols-[minmax(0,320px)_1fr]">
          <ChessBoard fen={fens[ply]} orientation={color === "w" ? "white" : "black"} lastMove={ply > 0 ? moves[ply - 1] : null} showFlip={false} sizeClass="w-full" />
          <div className="flex flex-col gap-3">
            <p className="text-sm tabular-nums text-zinc-500">{ply} / {n} hamle</p>
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm leading-relaxed dark:border-zinc-700 dark:bg-zinc-800">
              <span className="mb-1 block text-xs font-semibold uppercase text-zinc-400">Bu pozisyonun açıklaması</span>
              {texts[ply] || <span className="text-zinc-400">Açıklama yok — istersen kendi sözlerinle anlat.</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primaryButtonClass} onClick={next} disabled={ply >= n}>Sonraki hamle ▶</button>
              <button type="button" className={dangerButtonClass} onClick={finish}>■ Kaydı bitir</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {phase === "done" && blob && (
        <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
          <p className="text-sm">Kayıt hazır ({marks.length - 1} / {n} hamle). Dinle, beğendiysen kaydet:</p>
          <audio controls src={blob.url} className="w-full" />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryButtonClass} onClick={save} disabled={pending}>{pending ? "Yükleniyor…" : "Kaydı kaydet"}</button>
            <button type="button" className={secondaryButtonClass} onClick={begin} disabled={pending}>Yeniden kaydet</button>
          </div>
        </div>
      )}
      {phase === "idle" && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={primaryButtonClass} onClick={begin}>🎙 {hasAudio ? "Yeniden kaydet" : "Kayda başla"}</button>
          {hasAudio && (
            <button
              type="button"
              className={dangerButtonClass}
              disabled={pending}
              onClick={() => confirm("Ses kaydı silinsin mi?") && start(async () => setMsg(await onDelete()))}
            >
              Kaydı sil
            </button>
          )}
          <span className="text-sm text-zinc-500">{hasAudio ? "Bu bölümde senin ses kaydın çalıyor." : "Kayıt yoksa metin tarayıcı sesiyle okunur."}</span>
        </div>
      )}
      <FormMessage error={msg.error} success={msg.success} />
    </div>
  );
}
