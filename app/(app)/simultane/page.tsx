import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { GameStatus, Role, SimulStatus } from "@/lib/constants";
import { HOST_FACTOR, MAX_BOARDS, SIMUL_INCREMENTS, SIMUL_MINUTES, liveGamesOn, simulScore, timeLabel } from "@/lib/simuls";
import { formatDate } from "@/lib/time";
import { ActionForm } from "../action-form";
import { Field, Loading, PageTitle, Section, inputClass } from "../ui";
import { createSimulAction } from "./actions";

export const metadata: Metadata = { title: "Simultane — Kare64" };
type Search = Promise<{ sinif?: string }>;

// 17.6 Simultane: eğitmen aynı anda birçok öğrenciyle oynar (saatsiz, puansız)
export default function SimulsPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Simultane" sub="Eğitmen aynı anda birçok öğrenciyle oynar. Saatsiz ya da süreli, puansız." />
      <Suspense fallback={<Loading />}>
        <Simuls searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Simuls({ searchParams }: { searchParams: Search }) {
  const v = await getViewer([Role.ADMIN, Role.COACH, Role.STUDENT]);
  const db = await getClubDb();
  if (!(await liveGamesOn(v.clubId))) return <p className="text-sm text-zinc-500">Simultane canlı oyun altyapısını kullanır; canlı oyun bu kulüpte kapalı. Kulüp yöneticisi ayarlardan açabilir.</p>;

  if (v.role === Role.STUDENT) {
    // Öğrenci: sadece kendi tahtaları
    const games = await db.game.findMany({
      where: { simulId: { not: null }, OR: [{ whiteId: v.userId }, { blackId: v.userId }] },
      select: { id: true, status: true, simul: { select: { name: true, host: { select: { name: true } }, createdAt: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    if (games.length === 0) return <p className="text-sm text-zinc-500">Henüz bir simultaneye katılmadın. Eğitmenin simultane başlatınca burada görünür.</p>;
    return (
      <ul className="flex flex-col gap-2">
        {games.map((g) => (
          <li key={g.id}>
            <Link href={g.status === GameStatus.ACTIVE ? `/oyna/${g.id}` : `/oyunlar/${g.id}`} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900">
              <span>
                <span className="block font-semibold">{g.simul!.name}</span>
                <span className="text-sm text-zinc-500">{g.simul!.host.name} · {formatDate(g.simul!.createdAt, v.tz, false)}</span>
              </span>
              {g.status === GameStatus.ACTIVE
                ? <span className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white">Oyna →</span>
                : <span className="text-sm text-zinc-500">Bitti · incele</span>}
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  const { sinif } = await searchParams;
  const [simuls, groups] = await Promise.all([
    db.simul.findMany({
      select: { id: true, name: true, status: true, hostColor: true, createdAt: true, host: { select: { name: true } }, games: { select: { status: true, result: true, initialSec: true, incrementSec: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    db.group.findMany({ where: { isActive: true, ...(v.role === Role.ADMIN ? {} : { coachId: v.userId }) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const selected = groups.find((g) => g.id === sinif) ?? groups[0];
  const students = selected
    ? await db.clubMember.findMany({
        where: { role: Role.STUDENT, isActive: true, user: { memberships: { some: { groupId: selected.id } } } },
        select: { rating: true, user: { select: { id: true, name: true } } },
        orderBy: { user: { name: "asc" } },
      })
    : [];

  return (
    <>
      {simuls.length > 0 && (
        <ul className="mb-6 flex flex-col gap-2">
          {simuls.map((s) => {
            const sc = simulScore(s);
            const live = s.status === SimulStatus.ACTIVE;
            return (
              <li key={s.id}>
                <Link href={`/simultane/${s.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900">
                  <span>
                    <span className="block font-semibold">{live && <span className="mr-2 inline-block size-2 animate-pulse rounded-full bg-red-500 align-middle" />}{s.name}</span>
                    <span className="text-sm text-zinc-500">{s.host.name} · {s.games.length} tahta · {timeLabel(s.games[0])} · {formatDate(s.createdAt, v.tz, false)}</span>
                  </span>
                  <span className="text-sm tabular-nums">
                    <span className="text-green-700 dark:text-green-400">{sc.win} G</span> · {sc.draw} B · <span className="text-red-600 dark:text-red-400">{sc.loss} M</span>
                    {live && <span className="ml-2 font-medium text-brand">{sc.active} sürüyor</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Section title="Yeni simultane" hint={`Sınıfı seç, oynayacak öğrencileri işaretle (en fazla ${MAX_BOARDS}). Öğrenciler tahtalarını Canlı oyun ve Simultane sayfalarında görür.`}>
        {groups.length === 0 ? (
          <p className="text-sm text-zinc-500">Henüz sınıfın yok.</p>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap gap-2">
              {groups.map((g) => (
                <Link
                  key={g.id}
                  href={`/simultane?sinif=${g.id}`}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${g.id === selected?.id ? "bg-brand text-white" : "border border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"}`}
                >
                  {g.name}
                </Link>
              ))}
            </div>
            {students.length === 0 ? (
              <p className="text-sm text-zinc-500">Bu sınıfta öğrenci yok.</p>
            ) : (
              <ActionForm action={createSimulAction} submitLabel="Simultaneyi başlat">
                <Field label="Ad"><input name="name" maxLength={200} defaultValue={`${selected!.name} simultanesi`} className={inputClass} /></Field>
                <fieldset className="flex gap-4">
                  <legend className="mb-1 text-sm font-medium">Sen hangi renkle oynayacaksın?</legend>
                  <label className="flex items-center gap-1.5 text-sm"><input type="radio" name="hostColor" value="w" defaultChecked /> Beyaz (her tahtada ilk hamle senin)</label>
                  <label className="flex items-center gap-1.5 text-sm"><input type="radio" name="hostColor" value="b" /> Siyah</label>
                </fieldset>
                <div className="flex flex-wrap items-end gap-3">
                  <Field label="Öğrenci süresi">
                    <select name="minutes" defaultValue={0} className={inputClass}>
                      {SIMUL_MINUTES.map((m) => <option key={m} value={m}>{m === 0 ? "Saatsiz" : `${m} dakika`}</option>)}
                    </select>
                  </Field>
                  <Field label="Ek süre (hamle başına)">
                    <select name="incrementSec" defaultValue={0} className={inputClass}>
                      {SIMUL_INCREMENTS.map((s) => <option key={s} value={s}>{s === 0 ? "Yok" : `${s} saniye`}</option>)}
                    </select>
                  </Field>
                  <p className="pb-2 text-xs text-zinc-500">Süreli seçersen senin süren her tahtada öğrencininkinin {HOST_FACTOR} katı olur. Saat ilk hamleden sonra başlar; süresi biten kaybeder.</p>
                </div>
                <fieldset>
                  <legend className="mb-1 text-sm font-medium">Öğrenciler</legend>
                  <div className="grid gap-1 sm:grid-cols-2">
                    {students.map((s) => (
                      <label key={s.user.id} className="flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800">
                        <input type="checkbox" name="students" value={s.user.id} defaultChecked />
                        {s.user.name} <span className="text-zinc-400">({s.rating})</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </ActionForm>
            )}
          </>
        )}
      </Section>
    </>
  );
}

