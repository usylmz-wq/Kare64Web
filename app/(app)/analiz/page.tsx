import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { Loading, PageTitle, secondaryButtonClass } from "../ui";
import { AnalysisBoard } from "./analysis-board";

export const metadata: Metadata = { title: "Analiz — Kare64" };
type Search = Promise<{ fen?: string; oyun?: string }>;

// 14.1 Analiz tahtası · 14.3 /analiz?oyun=<id> ile oyun incelemesi
export default function AnalysisPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Analiz tahtası" action={<Link href="/analiz/editor" className={secondaryButtonClass}>Tahta düzenleyici</Link>} />
      <Suspense fallback={<Loading />}>
        <Analysis searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Analysis({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const { fen, oyun } = await searchParams;
  const staff = v.role === Role.ADMIN || v.role === Role.COACH;

  if (oyun) {
    // Oyun sadece bu kulüpte, oyuncusu ya da eğitmen/yönetici açabilir
    const db = await getClubDb();
    const g = await db.game.findFirst({ where: { id: oyun }, select: { whiteId: true, blackId: true, moves: true, white: { select: { name: true } }, black: { select: { name: true } } } });
    if (g && (g.whiteId === v.userId || g.blackId === v.userId || staff)) {
      return <AnalysisBoard initialMoves={g.moves.split(" ").filter(Boolean)} title={`${g.white.name} – ${g.black.name}`} canMakePuzzle={staff} />;
    }
    return <p className="text-sm text-zinc-500">Oyun bulunamadı.</p>;
  }
  let initialFen: string | undefined;
  if (fen) {
    try { new Chess(fen); initialFen = fen; } catch { /* geçersiz FEN → başlangıç */ }
  }
  return <AnalysisBoard initialFen={initialFen} canMakePuzzle={staff} />;
}
