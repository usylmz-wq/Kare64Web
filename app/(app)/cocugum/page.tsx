import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role, parseClubSettings } from "@/lib/constants";
import { prisma } from "@/lib/tenant-db";
import { assignmentSummary, attendanceSummary, tournamentResults } from "@/lib/progress";
import { formatDate } from "@/lib/time";
import { Loading, PageTitle, Section } from "../ui";
import { ActionForm } from "../action-form";
import { giveConsentAction } from "./actions";

export const metadata: Metadata = { title: "Çocuğum — Kare64" };

// 10.1 Veli paneli: çocuğun yoklaması, ödevleri, turnuva sonuçları (+ aidat açıksa)
export default function ChildPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Children />
      </Suspense>
    </div>
  );
}

async function Children() {
  const v = await getViewer([Role.PARENT]);
  const db = await getClubDb();
  const club = await prisma.club.findUnique({ where: { id: v.clubId }, select: { settings: true } });
  const settings = parseClubSettings(club?.settings);
  if (settings.parentPortal === false) {
    return <><PageTitle title="Çocuğum" /><p className="text-sm text-zinc-500">Veli paneli bu kulüpte kapalı.</p></>;
  }
  // Sadece BU kulüpteki, bu veliye bağlı öğrenciler
  const kids = await db.clubMember.findMany({
    where: { role: Role.STUDENT, isActive: true, user: { parentLinks: { some: { parentId: v.userId } } } },
    select: { rating: true, user: { select: { id: true, name: true, parentConsentAt: true } } },
  });
  if (kids.length === 0) return <><PageTitle title="Çocuğum" /><p className="text-sm text-zinc-500">Bu kulüpte hesabına bağlı öğrenci yok. Kulüp yöneticisinden bağlamasını isteyebilirsin.</p></>;

  return (
    <>
      <PageTitle title={kids.length > 1 ? "Çocuklarım" : "Çocuğum"} />
      {kids.map((k) => (
        <div key={k.user.id}>
          {/* 11.5 Veli onayı (KVKK açık rıza) */}
          {!k.user.parentConsentAt && (
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/30">
              <p className="font-medium">{k.user.name} için veli onayı gerekiyor</p>
              <ActionForm action={giveConsentAction.bind(null, k.user.id)} submitLabel="Onaylıyorum" className="mt-2 flex flex-col gap-3">
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="accept" required className="mt-0.5 size-4" />
                  <span>
                    <Link href="/kvkk" className="underline" target="_blank">KVKK Aydınlatma Metni</Link>&apos;ni okudum. Çocuğumun kişisel verilerinin
                    metinde belirtilen amaçlarla işlenmesine açık rıza veriyorum.
                  </span>
                </label>
              </ActionForm>
            </div>
          )}
          <Child id={k.user.id} name={k.user.name} rating={k.rating} clubId={v.clubId} tz={v.tz} payments={settings.payments === true} />
        </div>
      ))}
    </>
  );
}

async function Child({ id, name, rating, clubId, tz, payments }: { id: string; name: string; rating: number; clubId: string; tz: string; payments: boolean }) {
  const db = await getClubDb();
  const [attend, assignments, tours, fees] = await Promise.all([
    attendanceSummary(clubId, id, 60),
    assignmentSummary(clubId, id),
    tournamentResults(clubId, id),
    payments ? db.payment.findMany({ where: { studentId: id }, orderBy: { period: "desc" }, take: 6, select: { period: true, amount: true, paidAt: true } }) : [],
  ]);
  const now = new Date();
  const status = (a: (typeof assignments)[number]) =>
    a.submission?.gradedAt ? (a.maxScore !== null ? `Puan ${a.submission.score}/${a.maxScore}` : "Değerlendirildi")
    : a.submission ? "Teslim etti"
    : a.dueAt && a.dueAt < now ? "Teslim etmedi" : "Bekliyor";

  return (
    <section className="mb-10">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-xl font-semibold">{name}</h2>
        <span className="flex gap-4"><Link href={`/karne?ogrenci=${id}`} className="text-sm underline">Gelişim karnesi →</Link><Link href={`/ilerleme?ogrenci=${id}`} className="text-sm underline">Ayrıntılı ilerleme →</Link></span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Kulüp puanı", rating], ["Devam (60 gün)", attend.rate === null ? "—" : `%${attend.rate}`], ["Gelmediği ders", attend.absent], ["Bekleyen ödev", assignments.filter((a) => !a.submission && (!a.dueAt || a.dueAt >= now)).length]].map(([l, x]) => (
          <div key={l} className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800"><p className="text-sm text-zinc-500">{l}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{x}</p></div>
        ))}
      </div>
      <div className="grid gap-x-6 md:grid-cols-2">
        <Section title="Son yoklamalar">
          {attend.recent.length === 0 ? <p className="text-sm text-zinc-500">Kayıt yok.</p> : (
            <ul className="flex flex-col gap-1 text-sm">{attend.recent.map((r, i) => (
              <li key={i} className="flex justify-between"><span>{formatDate(r.lesson.startsAt, tz, false)} · {r.lesson.group.name}</span><span className={r.status === "ABSENT" ? "font-medium text-red-600 dark:text-red-400" : ""}>{({ PRESENT: "Var", ABSENT: "Yok", LATE: "Geç", EXCUSED: "İzinli" } as Record<string, string>)[r.status]}</span></li>
            ))}</ul>
          )}
        </Section>
        <Section title="Ödevler">
          {assignments.length === 0 ? <p className="text-sm text-zinc-500">Ödev yok.</p> : (
            <ul className="flex flex-col gap-1 text-sm">{assignments.slice(0, 8).map((a) => (
              <li key={a.id} className="flex justify-between gap-2"><span className="truncate">{a.title}</span><span className={status(a) === "Teslim etmedi" ? "shrink-0 font-medium text-red-600 dark:text-red-400" : "shrink-0 text-zinc-500"}>{status(a)}</span></li>
            ))}</ul>
          )}
        </Section>
        <Section title="Turnuvalar">
          {tours.length === 0 ? <p className="text-sm text-zinc-500">Turnuva yok.</p> : (
            <ul className="flex flex-col gap-1 text-sm">{tours.map((t) => (
              <li key={t.id} className="flex justify-between"><span>{t.name}</span><span className="tabular-nums">{t.score} puan · {t.rank}/{t.players}</span></li>
            ))}</ul>
          )}
        </Section>
        {payments && (
          <Section title="Aidat">
            {fees.length === 0 ? <p className="text-sm text-zinc-500">Kayıt yok.</p> : (
              <ul className="flex flex-col gap-1 text-sm">{fees.map((p) => (
                <li key={p.period} className="flex justify-between"><span>{p.period}</span><span>{Number(p.amount).toLocaleString("tr-TR")} ₺ · {p.paidAt ? "✓ ödendi" : <span className="font-medium text-amber-700 dark:text-amber-400">ödenmedi</span>}</span></li>
              ))}</ul>
            )}
          </Section>
        )}
      </div>
    </section>
  );
}
