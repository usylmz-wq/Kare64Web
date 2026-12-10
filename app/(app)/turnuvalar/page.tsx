import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role, TournamentFormat } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/time";
import { FORMAT_LABEL, STATUS_LABEL } from "@/lib/tournament/labels";
import { ActionForm } from "../action-form";
import { Field, Loading, PageTitle, Section, inputClass } from "../ui";
import { createTournamentAction } from "./actions";

export const metadata: Metadata = { title: "Turnuvalar — Kare64" };


export default function TournamentsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Tournaments />
      </Suspense>
    </div>
  );
}

async function Tournaments() {
  const v = await getViewer();
  const db = await getClubDb();
  const staff = v.role === Role.ADMIN || v.role === Role.COACH;
  const list = await db.tournament.findMany({
    select: { id: true, name: true, format: true, status: true, isOnline: true, startsAt: true, initialSec: true, incrementSec: true, _count: { select: { players: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <>
      <PageTitle title="Turnuvalar" />
      {list.length === 0 ? <p className="text-sm text-zinc-500">Henüz turnuva yok.</p> : (
        <ul className="flex flex-col gap-2">
          {list.map((t) => (
            <li key={t.id}>
              <Link href={`/turnuvalar/${t.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-300">
                <span>
                  <span className="font-medium">{t.name}</span>
                  <span className="block text-sm text-zinc-500">
                    {FORMAT_LABEL[t.format]} · {t.initialSec / 60}+{t.incrementSec} · {t.isOnline ? "online" : "yüz yüze"} · {t._count.players} oyuncu
                    {t.startsAt ? ` · ${formatDate(t.startsAt, v.tz, false)} ${formatTime(t.startsAt, v.tz)}` : ""}
                  </span>
                </span>
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium dark:bg-zinc-800">{STATUS_LABEL[t.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {staff && (
        <Section title="Yeni turnuva">
          <ActionForm action={createTournamentAction} submitLabel="Turnuva oluştur" className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2"><Field label="Ad"><input name="name" required className={inputClass} /></Field></div>
            <Field label="Format">
              <select name="format" defaultValue={TournamentFormat.SWISS} className={inputClass}>
                <option value={TournamentFormat.SWISS}>İsviçre</option>
                <option value={TournamentFormat.ROUND_ROBIN}>Herkes herkesle</option>
              </select>
            </Field>
            <Field label="Tur sayısı" hint="İsviçre için. Herkes herkesle otomatik."><input name="roundCount" type="number" min={1} max={15} defaultValue={5} className={inputClass} /></Field>
            <Field label="Süre (dakika)"><input name="initialMin" type="number" min={1} max={120} defaultValue={10} className={inputClass} /></Field>
            <Field label="Artış (saniye)"><input name="incrementSec" type="number" min={0} max={60} defaultValue={0} className={inputClass} /></Field>
            <Field label="Başlangıç tarihi"><input name="startDate" type="date" className={inputClass} /></Field>
            <Field label="Saat"><input name="startTime" type="time" defaultValue="10:00" className={inputClass} /></Field>
            <div className="flex flex-col justify-end gap-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="isOnline" defaultChecked /> Online (site üzerinden)</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="isRated" defaultChecked /> Puanlı</label>
            </div>
          </ActionForm>
        </Section>
      )}
    </>
  );
}
