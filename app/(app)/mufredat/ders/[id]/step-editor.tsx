"use client";
// 16.5 Adım editörü: tür seç → pozisyonu kur (tahta düzenleyici) → hamleleri oyna / oyunu ayarla → başlık/açıklama → kaydet
// Anlatım: hamleler ▶ ile tek tek oynatılır. Soru: öğrenci ilk hamleyi bulur, rakip cevaplar…
// 18.2 Mini oyunlar (öğrenme yolundaki oyunlar): Kareyi bul · Gidebileceği kareler · Hedef avı (taş topla) · 20.3 Güvenli kare
//   ayarlar JSON olarak "data" alanında gider; sunucu validateLevel ile kontrol eder.

import { useMemo, useState, type CSSProperties } from "react";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { LearnBoard, STAR_STYLE } from "@/components/learn-board";
import { playUci, uci } from "@/lib/puzzle-logic";
import { StepType, StepTypeLabel, isGameStep } from "@/lib/constants";
import { keepTurn, legalTargets, reachPar, safeSquares } from "@/lib/learn/types";
import { BoardEditor } from "../../../analiz/editor/board-editor";
import { ActionForm } from "../../../action-form";
import { Field, inputClass, secondaryButtonClass } from "../../../ui";
import { saveStepAction } from "../../actions";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const ROOK_ONLY = "8/8/8/8/8/8/8/R7 w - - 0 1";
const SAFE_START = "8/2n5/8/8/3R4/8/5b2/8 w - - 0 1"; // 20.3 örnek: kale d4, rakip at ve fil
type Initial = { id: string; type: string; title: string; text: string | null; fen: string; moves: string; data: string | null };
type GameData = { rounds?: number; showCoords?: boolean; square?: string; targets?: string[]; positions?: { fen: string; square: string }[]; fen?: string };

const TYPE_HINT: Record<string, string> = {
  [StepType.EXPLAIN]: "Pozisyonu göster, hamleleri ▶ ile oynat.",
  [StepType.QUIZ]: "Öğrenci doğru hamleyi bulur, rakip cevap verir.",
  [StepType.FIND_SQUARE]: "Boş tahtada istenen kareye tıklar (ör. e4).",
  [StepType.PIECE_MOVES]: "Taşın gidebileceği bütün kareleri işaretler.",
  [StepType.REACH_TARGET]: "Tek taşla bütün ⭐ hedefleri toplar.",
  [StepType.SAFE_SQUARE]: "Taşını rakibin saldırmadığı bir kareye götürür.",
};

// Hamle listesini okunur yaz: 1. Ke2 Kd7 2. Kxe4…
function toSan(fen: string, moves: string[]) {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const m of moves) {
    const moveNo = c.moveNumber();
    const white = c.turn() === "w";
    const r = playUci(c, m);
    if (!r) break;
    out.push(white ? `${moveNo}. ${r.san}` : out.length === 0 ? `${moveNo}… ${r.san}` : r.san);
  }
  return out.join(" ");
}

// Karedeki taş (FEN'in ilk kısmından)
function pieceAt(fen: string, sq: string) {
  const rows = fen.split(" ")[0].split("/");
  const row = rows[8 - Number(sq[1])];
  let f = 0;
  for (const ch of row ?? "") {
    if (/\d/.test(ch)) f += Number(ch);
    else if ("abcdefgh"[f++] === sq[0]) return ch;
  }
  return null;
}

export function StepEditor({ courseLessonId, initial, onCancelHref }: { courseLessonId: string; initial?: Initial; onCancelHref?: string }) {
  // Düzenlenen bölümün oyun ayarları (bir kez okunur; editör key ile yeniden kurulur)
  const [init] = useState<GameData>(() => {
    try { return initial?.data ? JSON.parse(initial.data) : {}; } catch { return {}; }
  });
  const [type, setType] = useState<string>(initial?.type ?? StepType.EXPLAIN);
  const game = isGameStep(type);
  const [phase, setPhase] = useState<"setup" | "moves">(initial ? "moves" : "setup");
  const [startFen, setStartFen] = useState(initial?.fen ?? START);
  const [moves, setMoves] = useState<string[]>(initial?.moves ? initial.moves.split(" ").filter(Boolean) : []);
  // Oyun ayarları
  const [rounds, setRounds] = useState(init.rounds ?? 8);
  const [showCoords, setShowCoords] = useState(init.showCoords !== false);
  const [square, setSquare] = useState<string | null>(init.square ?? init.positions?.[0]?.square ?? null);
  const [targets, setTargets] = useState<string[]>(init.targets ?? []);

  function changeType(t: string) {
    setType(t);
    setMoves([]);
    if (isGameStep(t) !== game || t === StepType.FIND_SQUARE || t === StepType.SAFE_SQUARE || type === StepType.SAFE_SQUARE) {
      // oyun ↔ anlatım/soru geçişinde pozisyonu türe uygun başlat
      setStartFen(t === StepType.SAFE_SQUARE ? SAFE_START : isGameStep(t) ? ROOK_ONLY : START);
      setSquare(null);
      setTargets([]);
      setPhase(t === StepType.FIND_SQUARE ? "moves" : "setup");
    }
  }

  // Oyun pozisyonu: sıra seçilen taşın renginde (rakip hiç oynamaz)
  const piece = square ? pieceAt(startFen, square) : null;
  const gameFen = piece ? keepTurn(startFen, piece === piece.toUpperCase() ? "w" : "b") : startFen;
  const data =
    type === StepType.FIND_SQUARE ? { rounds, showCoords }
    : type === StepType.PIECE_MOVES || type === StepType.SAFE_SQUARE ? (piece ? { positions: [{ fen: gameFen, square }] } : null)
    : type === StepType.REACH_TARGET ? (piece ? { fen: gameFen, square, targets } : null)
    : null;
  const par = type === StepType.REACH_TARGET && piece && targets.length ? reachPar({ fen: gameFen, square: square!, targets }) : null;

  // Hedef avı / gidebileceği kareler: tahtaya tıklama
  function markClick(sq: string) {
    const p = pieceAt(startFen, sq);
    if (p) {
      setSquare(sq); // taşı seç
      setTargets((t) => t.filter((x) => x !== sq));
    } else if (type === StepType.REACH_TARGET && square) {
      setTargets((t) => (t.includes(sq) ? t.filter((x) => x !== sq) : [...t, sq]));
    }
  }
  const markStyles: Record<string, CSSProperties> = Object.fromEntries(targets.map((t) => [t, STAR_STYLE]));
  if (square) markStyles[square] = { boxShadow: "inset 0 0 0 4px #2563eb" };
  if (type === StepType.PIECE_MOVES && piece) for (const s of legalTargets(gameFen, square!)) markStyles[s] = { background: "radial-gradient(circle, rgba(37,99,235,.35) 0 18%, transparent 20%)" };
  // 20.3 Güvenli kare: yeşil nokta güvenli, kırmızı nokta tehlikeli kare
  const safe = type === StepType.SAFE_SQUARE && piece ? safeSquares(gameFen, square!) : [];
  if (type === StepType.SAFE_SQUARE && piece) {
    for (const s of legalTargets(gameFen, square!)) {
      const c = safe.includes(s) ? "rgba(22,163,74,.55)" : "rgba(220,38,38,.5)";
      markStyles[s] = { background: `radial-gradient(circle, ${c} 0 18%, transparent 20%)` };
    }
  }

  const chess = useMemo(() => {
    if (game) return null;
    try {
      const c = new Chess(startFen);
      for (const m of moves) playUci(c, m);
      return c;
    } catch {
      return null;
    }
  }, [game, startFen, moves]);

  function onMove(m: BoardMove) {
    setMoves((ms) => [...ms, uci(m)]);
    return true;
  }

  const tab = (p: "setup" | "moves", label: string) => (
    <button type="button" onClick={() => setPhase(p)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${phase === p ? "bg-brand text-white" : "border border-zinc-300 dark:border-zinc-700"}`}>
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Bölüm türü</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.values(StepType).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => changeType(t)}
              className={`rounded-lg border p-2 text-left text-sm ${type === t ? "border-brand bg-brand/10" : "border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"}`}
            >
              <span className="block font-medium">{isGameStep(t) ? "🎮 " : t === StepType.QUIZ ? "🎯 " : "📖 "}{StepTypeLabel[t]}</span>
              <span className="block text-xs text-zinc-500">{TYPE_HINT[t]}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {type !== StepType.FIND_SQUARE && (
        <div className="flex gap-2">
          {tab("setup", "1. Pozisyonu kur")}
          {tab("moves", game ? "2. Taşı ve hedefleri seç" : "2. Hamleleri oyna")}
        </div>
      )}

      {type === StepType.FIND_SQUARE ? (
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Kaç kare sorulsun?"><input type="number" min={1} max={40} value={rounds} onChange={(e) => setRounds(Number(e.target.value) || 1)} className={`${inputClass} w-28`} /></Field>
          <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={showCoords} onChange={(e) => setShowCoords(e.target.checked)} /> Tahtada harf/rakam görünsün</label>
        </div>
      ) : phase === "setup" ? (
        <BoardEditor
          key={game ? "game" : "normal"}
          initialFen={startFen}
          lenient={game}
          onUse={(fen) => {
            setStartFen(fen);
            setMoves([]);
            setSquare(null);
            setTargets([]);
            setPhase("moves");
          }}
        />
      ) : game ? (
        <div className="flex flex-col gap-6 lg:flex-row">
          <LearnBoard fen={startFen} squareStyles={markStyles} onSquareClick={markClick} />
          <div className="flex flex-1 flex-col gap-3 text-sm">
            <p className="text-zinc-500">
              {type === StepType.REACH_TARGET
                ? "Önce öğrencinin oynatacağı taşa tıkla (mavi çerçeve), sonra hedef karelere tıkla (⭐). Hedefe tekrar tıklarsan kalkar."
                : type === StepType.SAFE_SQUARE
                  ? "Öğrencinin oynatacağı taşa tıkla. Yeşil noktalar güvenli, kırmızılar rakibin saldırdığı kareler. Rakip taşları “1. Pozisyonu kur”da yerleştir."
                  : "Öğrencinin hamlelerini bulacağı taşa tıkla. Mavi noktalar doğru cevaplar."}
            </p>
            <p className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              Taş: <b>{piece ? `${piece} (${square})` : "seçilmedi"}</b>
              {type === StepType.REACH_TARGET && <> · Hedef: <b>{targets.length}</b>{targets.length > 0 && (par === null ? <span className="text-red-600"> · bu hedeflere ulaşılamıyor</span> : <> · en az <b>{par}</b> hamle</>)}</>}
              {type === StepType.PIECE_MOVES && piece && <> · <b>{legalTargets(gameFen, square!).length}</b> kare</>}
              {type === StepType.SAFE_SQUARE && piece && <> · güvenli <b className="text-green-700">{safe.length}</b> · tehlikeli <b className="text-red-600">{legalTargets(gameFen, square!).length - safe.length}</b></>}
            </p>
            {type === StepType.REACH_TARGET && targets.length > 0 && <button type="button" onClick={() => setTargets([])} className={`${secondaryButtonClass} self-start`}>Hedefleri temizle</button>}
          </div>
        </div>
      ) : chess ? (
        <div className="flex flex-col gap-6 lg:flex-row">
          <ChessBoard fen={chess.fen()} orientation={new Chess(startFen).turn() === "w" ? "white" : "black"} onMove={onMove} lastMove={moves.at(-1)} />
          <div className="flex flex-1 flex-col gap-3">
            <p className="text-sm text-zinc-500">
              {type === StepType.QUIZ
                ? "Önce öğrencinin bulacağı hamleyi oyna, sonra rakibin cevabını… Son hamle öğrencinin olmalı."
                : "Anlatacağın hamleleri sırayla oyna (iki taraf için de). Hamle oynamadan sadece pozisyon da gösterebilirsin."}
            </p>
            <p className="min-h-6 rounded-lg bg-zinc-50 p-2 font-mono text-sm dark:bg-zinc-900">{toSan(startFen, moves) || "— henüz hamle yok —"}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setMoves((ms) => ms.slice(0, -1))} disabled={!moves.length} className={secondaryButtonClass}>Geri al</button>
              <button type="button" onClick={() => setMoves([])} disabled={!moves.length} className={secondaryButtonClass}>Temizle</button>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-red-600">Bu pozisyon anlatım/soru için geçersiz (iki şah gerekli). “1. Pozisyonu kur” ile düzelt.</p>
      )}

      <ActionForm action={saveStepAction.bind(null, courseLessonId, initial?.id ?? null)} submitLabel={initial ? "Bölümü kaydet" : "Bölümü ekle"}>
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="fen" value={game ? gameFen : startFen} />
        <input type="hidden" name="moves" value={game ? "" : moves.join(" ")} />
        <input type="hidden" name="data" value={data ? JSON.stringify(data) : ""} />
        <Field label="Başlık"><input name="title" required maxLength={200} defaultValue={initial?.title ?? ""} placeholder={type === StepType.SAFE_SQUARE ? "Ör. Güvenli kare" : game ? "Ör. Kale taş topla 1" : "Ör. Kale düz gider"} className={inputClass} /></Field>
        <Field label="Açıklama (tahtanın yanında görünür)">
          <textarea name="text" rows={3} maxLength={4000} defaultValue={initial?.text ?? ""} placeholder={game ? "Ör. Kaleyle bütün yıldızları topla. Kale düz gider!" : "Ör. Kale yatay ve dikey istediği kadar gider, taşların üzerinden atlayamaz."} className={inputClass} />
        </Field>
        {onCancelHref && <a href={onCancelHref} className="text-sm text-zinc-500 hover:underline">Vazgeç</a>}
      </ActionForm>
    </div>
  );
}
