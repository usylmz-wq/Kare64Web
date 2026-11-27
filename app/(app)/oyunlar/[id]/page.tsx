import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { formatDate } from "@/lib/time";
import { PgnViewer } from "@/components/pgn-viewer";
import { Loading, PageTitle } from "../../ui";

export const metadata: Metadata = { title: "Oyun — Kare64" };
type Params = Promise<{ id: string }>;

const RES: Record<string, string> = { WHITE_WIN: "1-0", BLACK_WIN: "0-1", DRAW: "½-½" };

export default function GameReviewPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <Review params={params} />
      </Suspense>
    </div>
  );
}

async function Review({ params }: { params: Params }) {
  const v = await getViewer();
  const db = await getClubDb();
  const { id } = await params;
  const g = await db.game.findFirst({
    where: { id },
    include: { white: { select: { name: true } }, black: { select: { name: true } } },
  });
  const allowed = g && (g.whiteId === v.userId || g.blackId === v.userId || v.role === Role.ADMIN || v.role === Role.COACH);
  if (!g || !allowed) notFound();

  return (
    <>
      <PageTitle
        title={`${g.white.name} – ${g.black.name}`}
        back={["/oyunlar", "Oyun geçmişi"]}
        sub={`${RES[g.result ?? ""] ?? g.status} · ${g.initialSec / 60}+${g.incrementSec} · ${formatDate(g.createdAt, v.tz, false)}`}
        action={<Link href={`/analiz?oyun=${g.id}`} className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">🔍 Analiz et / hataları bul</Link>}
      />
      <PgnViewer
        moves={g.moves.split(" ").filter(Boolean)}
        orientation={g.blackId === v.userId ? "black" : "white"}
        pgn={g.pgn}
        fileName={`kare64-${g.id}.pgn`}
      />
    </>
  );
}
