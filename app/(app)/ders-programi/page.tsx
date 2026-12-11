import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getCurrentUser, requireActiveClub } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { visibleGroupIds } from "@/lib/visibility";
import { WEEKDAYS, addDays, formatDateKey, formatTime, isDateKey, mondayOf, toDateKey, zonedToUtc } from "@/lib/time";
import { ActionForm } from "../action-form";
import { Field, Loading, PageTitle, Section, inputClass, secondaryButtonClass } from "../ui";
import { createLessonsAction } from "../siniflar/actions";

export const metadata: Metadata = { title: "Ders programı — Kare64" };
type Search = Promise<{ hafta?: string }>;

// 4.3 Haftalık ders programı (takvim görünümü) + tekrarlayan ders oluşturma
export default function SchedulePage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<Loading />}>
        <Schedule searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Schedule({ searchParams }: { searchParams: Search }) {
  const club = await requireActiveClub();
  const me = await getCurrentUser();
  const tz = club.timezone;
  const db = await getClubDb();
  const { hafta } = await searchParams;

  const today = toDateKey(new Date(), tz);
  const monday = mondayOf(hafta && isDateKey(hafta) ? hafta : today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const groupIds = await visibleGroupIds(club.clubId, me.id, club.role);
  const canCreate = club.role === Role.ADMIN || club.role === Role.COACH;

  const [lessons, myGroups] = await Promise.all([
    db.lesson.findMany({
      where: {
        groupId: { in: groupIds },
        startsAt: { gte: zonedToUtc(monday, "00:00", tz), lt: zonedToUtc(addDays(monday, 7), "00:00", tz) },
      },
      select: {
        id: true, startsAt: true, durationMin: true, topic: true, completedAt: true,
        group: { select: { name: true } },
        _count: { select: { attendance: true } },
      },
      orderBy: { startsAt: "asc" },
    }),
    canCreate
      ? db.group.findMany({ where: { id: { in: groupIds }, isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } })
      : [],
  ]);
  const byDay = new Map<string, typeof lessons>();
  for (const l of lessons) {
    const k = toDateKey(l.startsAt, tz);
    byDay.set(k, [...(byDay.get(k) ?? []), l]);
  }

  return (
    <>
      <PageTitle
        title="Ders programı"
        sub={`${formatDateKey(monday, { day: "numeric", month: "long" })} – ${formatDateKey(days[6], { day: "numeric", month: "long", year: "numeric" })}`}
        action={
          <div className="flex gap-2">
            <Link href={`/ders-programi?hafta=${addDays(monday, -7)}`} className={secondaryButtonClass}>← Önceki</Link>
            <Link href="/ders-programi" className={secondaryButtonClass}>Bu hafta</Link>
            <Link href={`/ders-programi?hafta=${addDays(monday, 7)}`} className={secondaryButtonClass}>Sonraki →</Link>
          </div>
        }
      />

      <div className="grid gap-3 md:grid-cols-7">
        {days.map((d, i) => (
          <div key={d} className={`rounded-xl border p-3 ${d === today ? "border-zinc-900 dark:border-zinc-300" : "border-zinc-200 dark:border-zinc-800"}`}>
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{WEEKDAYS[i]}</p>
            <p className="mb-2 text-sm font-semibold">{formatDateKey(d)}</p>
            <div className="flex flex-col gap-2">
              {(byDay.get(d) ?? []).map((l) => {
                const body = (
                  <>
                    <span className="block font-medium">{formatTime(l.startsAt, tz)} · {l.durationMin} dk</span>
                    <span className="block">{l.group.name}</span>
                    {l.topic && <span className="block text-zinc-500">{l.topic}</span>}
                    {canCreate && <span className="mt-1 block text-zinc-500">{l.completedAt ? "✓ tamamlandı" : l._count.attendance > 0 ? "yoklama alındı · taslak" : "yoklama bekliyor"}</span>}
                  </>
                );
                return canCreate ? (
                  <Link key={l.id} href={`/dersler/${l.id}`} className="rounded-lg bg-zinc-100 p-2 text-xs transition hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800">
                    {body}
                  </Link>
                ) : (
                  <div key={l.id} className="rounded-lg bg-zinc-100 p-2 text-xs dark:bg-zinc-900">{body}</div>
                );
              })}
              {!byDay.get(d) && <span className="text-xs text-zinc-400">—</span>}
            </div>
          </div>
        ))}
      </div>

      {canCreate && myGroups.length > 0 && (
        <Section title="Tekrarlayan ders ekle" hint="Seçilen gün ve saatte, başlangıç tarihinden itibaren her hafta bir ders oluşturulur.">
          <ActionForm action={createLessonsAction} submitLabel="Dersleri oluştur" className="grid gap-4 sm:grid-cols-3">
            <Field label="Sınıf">
              <select name="groupId" required defaultValue="" className={inputClass}>
                <option value="" disabled>Seç…</option>
                {myGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </Field>
            <Field label="Gün">
              <select name="weekday" defaultValue="5" className={inputClass}>
                {WEEKDAYS.map((w, i) => <option key={w} value={i}>{w}</option>)}
              </select>
            </Field>
            <Field label="Saat"><input name="time" type="time" required defaultValue="10:00" className={inputClass} /></Field>
            <Field label="Süre (dakika)"><input name="durationMin" type="number" min={15} max={480} defaultValue={90} className={inputClass} /></Field>
            <Field label="Başlangıç tarihi"><input name="startDate" type="date" required defaultValue={today} className={inputClass} /></Field>
            <Field label="Kaç hafta"><input name="weeks" type="number" min={1} max={52} defaultValue={12} className={inputClass} /></Field>
            <Field label="Konu (isteğe bağlı)"><input name="topic" className={inputClass} /></Field>
          </ActionForm>
        </Section>
      )}
    </>
  );
}
