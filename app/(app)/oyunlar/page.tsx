import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { GameStatus, Role } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/time";
import { Loading, PageTitle } from "../ui";

export const metadata: Metadata = { title: "Oyun geçmişi — Kare64" };

// Süre etiketi: saatsiz (simultane) / dakika / tam dakika olmayan süreler saniye olarak
function clockLabel(initialSec: number, incrementSec: number) {
  if (initialSec === 0) return "saatsiz";
  const base = initialSec % 60 === 0 ? String(initialSec / 60) : `${initialSec} sn`;
  return `${base}+${incrementSec}`;
}

const RES: Record<string, string> = { WHITE_WIN: "1-0", BLACK_WIN: "0-1", DRAW: "½-½" };

// 8.9 Oyun geçmişi: oyuncu kendi oyunlarını, eğitmen/yönetici kulübün tüm oyunlarını görür
type Search = Promise<{ ogrencilerim?: string }>;

export default function GamesPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Oyun geçmişi" back={["/oyna", "Canlı oyun"]} />
      <Suspense fallback={<Loading />}>
        <Games searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Games({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const db = await getClubDb();
  const all = v.role === Role.ADMIN || v.role === Role.COACH;
  // 20.4 Eğitmen için "Öğrencilerim" süzgeci: kendi sınıflarındaki öğrencilerin oyunları
  const isCoach = v.role === Role.COACH;
  const mine = isCoach && (await searchParams).ogrencilerim === "1";
  let ids: string[] = [v.userId];
  if (mine) {
    const groups = await db.group.findMany({ where: { coachId: v.userId }, select: { members: { select: { userId: true } } } });
    ids = [...new Set(groups.flatMap((x) => x.members.map((m) => m.userId)))];
  }
  const games = await db.game.findMany({
    where: { status: GameStatus.FINISHED, ...(all && !mine ? {} : { OR: [{ whiteId: { in: ids } }, { blackId: { in: ids } }] }) },
    select: {
      id: true, result: true, termination: true, endedAt: true, initialSec: true, incrementSec: true, rated: true,
      whiteRatingChange: true, blackRatingChange: true, whiteId: true,
      white: { select: { name: true } }, black: { select: { name: true } },
    },
    orderBy: { endedAt: "desc" },
    take: 200,
  });
  const tabs = isCoach && (
    <div className="mb-4 flex gap-2 text-sm">
      {[["/oyunlar", "Tüm kulüp", !mine], ["/oyunlar?ogrencilerim=1", "Öğrencilerim", mine]].map(([href, label, on]) => (
        <Link key={String(href)} href={String(href)} className={`rounded-lg border px-3 py-1.5 ${on ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900" : "border-zinc-200 dark:border-zinc-800"}`}>{label}</Link>
      ))}
    </div>
  );
  if (games.length === 0) return <>{tabs}<p className="text-sm text-zinc-500">Henüz bitmiş oyun yok.</p></>;
  return (
    <>
    {tabs}
    <ul className="flex flex-col gap-2">
      {games.map((g) => {
        const mineChange = g.whiteId === v.userId ? g.whiteRatingChange : g.blackRatingChange;
        return (
          <li key={g.id}>
            <Link href={`/oyunlar/${g.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-3 text-sm hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-300">
              <span>
                <span className="font-medium">♔ {g.white.name} – ♚ {g.black.name}</span>
                <span className="block text-zinc-500">{g.endedAt && `${formatDate(g.endedAt, v.tz, false)} ${formatTime(g.endedAt, v.tz)}`} · {clockLabel(g.initialSec, g.incrementSec)}{g.rated ? "" : " · puansız"}</span>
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
    </>
  );
}
