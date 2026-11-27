import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { Loading, PageTitle } from "../../ui";
import { GameRoom } from "./game-room";

export const metadata: Metadata = { title: "Oyun — Kare64" };
type Params = Promise<{ gameId: string }>;

export default function GamePage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Canlı oyun" back={["/oyna", "Lobi"]} />
      <Suspense fallback={<Loading />}>
        <Guarded params={params} />
      </Suspense>
    </div>
  );
}

// Sayfa düzeyinde de kontrol: oyun bu kulüpte mi, kişi oyuncu ya da izleyebilen (yönetici/eğitmen) mi?
// Asıl kontrol yine Socket.io sunucusunda (game:join).
async function Guarded({ params }: { params: Params }) {
  const v = await getViewer();
  const { gameId } = await params;
  const db = await getClubDb();
  const g = await db.game.findFirst({ where: { id: gameId }, select: { id: true, whiteId: true, blackId: true } });
  const isPlayer = g && (g.whiteId === v.userId || g.blackId === v.userId);
  if (!g || (!isPlayer && v.role !== Role.ADMIN && v.role !== Role.COACH)) notFound();
  return <GameRoom gameId={g.id} />;
}
