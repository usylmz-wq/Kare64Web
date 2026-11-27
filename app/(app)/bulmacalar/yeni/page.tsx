import type { Metadata } from "next";
import { Suspense } from "react";
import { Chess } from "chess.js";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { THEME_LABELS } from "@/lib/puzzles";
import { Loading, PageTitle } from "../../ui";
import { PuzzleEditor } from "./puzzle-editor";

export const metadata: Metadata = { title: "Bulmaca oluştur — Kare64" };

const EDITOR_THEMES = ["mateIn1", "mateIn2", "mateIn3", "fork", "pin", "skewer", "hangingPiece", "backRankMate", "discoveredAttack", "sacrifice", "promotion", "endgame", "opening"];

type Search = Promise<{ fen?: string }>;

export default function NewPuzzlePage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Bulmaca oluştur" back={["/bulmacalar", "Bulmacalar"]} sub="Kulübe özel bulmaca: sadece bu kulübün üyeleri görür." />
      <Suspense fallback={<Loading />}>
        <Guarded searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Guarded({ searchParams }: { searchParams: Search }) {
  await requireRole([Role.ADMIN, Role.COACH]);
  const { fen } = await searchParams;
  let initialFen: string | undefined;
  try { if (fen) { new Chess(fen); initialFen = fen; } } catch { /* geçersiz → başlangıç */ }
  return <PuzzleEditor initialFen={initialFen} themes={EDITOR_THEMES.map((t) => [t, THEME_LABELS[t]] as [string, string])} />;
}
