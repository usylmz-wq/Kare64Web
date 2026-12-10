import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { GameStatus, Role } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/time";
import { Loading, PageTitle } from "../ui";

export const metadata: Metadata = { title: "Oyun geçmişi — Kare64" };

const RES: Record<string, string> = { WHITE_WIN: "1-0", BLACK_WIN: "0-1", DRAW: "½-½" };

// 8.9 Oyun geçmişi: oyuncu kendi oyunlarını, eğitmen/yönetici kulübün tüm oyunlarını görür
export default function GamesPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Oyun geçmişi" back={["/oyna", "Canlı oyun"]} />
      <Suspense fallback={<Loading />}>
        <Games />
      </Suspense>
    </div>
  );
}

async function Games() {
  const v = await getViewer();
  const db = await getClubDb();
  const all = v.role === Role.ADMIN || v.role === Role.COACH;
  const games = await db.game.findMany({
    where: { status: GameStatus.FINISHED, ...(all ? {} : { OR: [{ whiteId: v.userId }, { blackId: v.userId }] }) },
    select: {
      id: true, result: true, termination: true, endedAt: true, initialSec: true, incrementSec: true, rated: true,
      whiteRatingChange: true, blackRatingChange: true, whiteId: true,
      white: { select: { name: true } }, black: { select: { name: true } },
    },
    orderBy: { endedAt: "desc" },
    take: 200,
  });
  if (games.length === 0) return <p className="text-sm text-zinc-500">Henüz bitmiş oyun yok.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {games.map((g) => {
        const mineChange = g.whiteId === v.userId ? g.whiteRatingChange : g.blackRatingChange;
        return (
          <li key={g.id}>
            <Link href={`/oyunlar/${g.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-3 text-sm hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-300">
              <span>
                <span className="font-medium">♔ {g.white.name} – ♚ {g.black.name}</span>
                <span className="block text-zinc-500">{g.endedAt && `${formatDate(g.endedAt, v.tz, false)} ${formatTime(g.endedAt, v.tz)}`} · {g.initialSec / 60}+{g.incrementSec}{g.rated ? "" : " · puansız"}</span>
              </span>
              <span className="font-mono font-semibold">
                {RES[g.result ?? ""] ?? "?"}
                {mineChange !== null && !all && <span className={`ml-2 ${mineChange >= 0 ? "text-green-700 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>{mineChange >= 0 ? "+" : ""}{mineChange}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
