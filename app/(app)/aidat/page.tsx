import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, requireRole } from "@/lib/auth";
import { Role, parseClubSettings } from "@/lib/constants";
import { prisma } from "@/lib/tenant-db";
import { debtors, isPeriod } from "@/lib/payments";
import { toDateKey } from "@/lib/time";
import { ActionForm } from "../action-form";
import { Field, Loading, PageTitle, Section, inputClass, primaryButtonClass, secondaryButtonClass } from "../ui";
import { createPeriodAction, setAmountAction, setPaidAction } from "./actions";

export const metadata: Metadata = { title: "Aidat — Kare64" };
type Search = Promise<{ donem?: string }>;

const tl = (n: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(n);

function shiftPeriod(p: string, d: number) {
  const [y, m] = p.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + d, 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
}

// 10.2 Aidat takibi (dönem bazında ödendi/ödenmedi, borçlu listesi)
export default function FeesPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Fees searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Fees({ searchParams }: { searchParams: Search }) {
  const club = await requireRole([Role.ADMIN]);
  const db = await getClubDb();
  const c = await prisma.club.findUnique({ where: { id: club.clubId }, select: { monthlyFee: true, settings: true } });
  if (parseClubSettings(c?.settings).payments !== true) {
    return (
      <>
        <PageTitle title="Aidat" />
        <p className="text-sm text-zinc-500">Aidat takibi kapalı. <Link href="/ayarlar" className="underline">Kulüp ayarlarından</Link> açabilirsin.</p>
      </>
    );
  }
  const { donem } = await searchParams;
  const current = toDateKey(new Date(), club.timezone).slice(0, 7);
  const period = donem && isPeriod(donem) ? donem : current;
  const [rows, owe] = await Promise.all([
    db.payment.findMany({
      where: { period },
      select: { id: true, amount: true, paidAt: true, note: true, student: { select: { name: true } } },
      orderBy: { student: { name: "asc" } },
    }),
    debtors(club.clubId),
  ]);
  const paid = rows.filter((r) => r.paidAt);
  const sum = (xs: typeof rows) => xs.reduce((s, r) => s + Number(r.amount), 0);

  return (
    <>
      <PageTitle
        title="Aidat"
        sub={`Aylık aidat: ${c?.monthlyFee ? tl(Number(c.monthlyFee)) : "girilmedi"}`}
        action={
          <div className="flex gap-2">
            <Link href={`/aidat?donem=${shiftPeriod(period, -1)}`} className={secondaryButtonClass}>← Önceki ay</Link>
            <span className="rounded-lg bg-zinc-100 px-3 py-1.5 text-sm font-medium dark:bg-zinc-800">{period}</span>
            <Link href={`/aidat?donem=${shiftPeriod(period, 1)}`} className={secondaryButtonClass}>Sonraki ay →</Link>
          </div>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        {[["Ödeyen", `${paid.length}/${rows.length}`], ["Tahsil edilen", tl(sum(paid))], ["Bekleyen", tl(sum(rows) - sum(paid))]].map(([l, v]) => (
          <div key={l} className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800"><p className="text-sm text-zinc-500">{l}</p><p className="mt-1 text-xl font-semibold tabular-nums">{v}</p></div>
        ))}
      </div>

      <Section title={`${period} dönemi`} hint="Dönemi oluşturunca kaydı olmayan tüm aktif öğrencilere aylık aidat tutarıyla borç açılır (tekrar basmak güvenli).">
        <ActionForm action={createPeriodAction} submitLabel="Dönemi oluştur" className="mb-4 flex items-end gap-3" buttonClassName={primaryButtonClass}>
          <input type="hidden" name="period" value={period} />
        </ActionForm>
        {rows.length === 0 ? <p className="text-sm text-zinc-500">Bu dönem için kayıt yok.</p> : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <span className="font-medium">{r.student.name}</span>
                  <span className="ml-2 tabular-nums text-zinc-500">{tl(Number(r.amount))}{r.note ? ` · ${r.note}` : ""}</span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {r.paidAt ? (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900/40 dark:text-green-300">✓ Ödendi</span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">Ödenmedi</span>
                  )}
                  <ActionForm action={setPaidAction.bind(null, r.id, !r.paidAt)} submitLabel={r.paidAt ? "Geri al" : "Ödendi"} className="flex" buttonClassName={secondaryButtonClass} />
                  <details>
                    <summary className="cursor-pointer text-xs text-zinc-500">Tutar</summary>
                    <ActionForm action={setAmountAction.bind(null, r.id)} submitLabel="Kaydet" className="mt-2 flex items-end gap-2" buttonClassName={secondaryButtonClass}>
                      <Field label="Tutar"><input name="amount" defaultValue={Number(r.amount)} className={`${inputClass} w-28`} /></Field>
                      <Field label="Not"><input name="note" defaultValue={r.note ?? ""} placeholder="Ör. kardeş indirimi" className={`${inputClass} w-44`} /></Field>
                    </ActionForm>
                  </details>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Borçlular (${owe.length})`} hint="Tüm dönemlerde ödenmemiş toplam">
        {owe.length === 0 ? <p className="text-sm text-zinc-500">Borçlu yok 🎉</p> : (
          <ul className="flex flex-col gap-1 text-sm">
            {owe.map((d) => (
              <li key={d.id} className="flex justify-between gap-3">
                <span>{d.name} <span className="text-zinc-500">· {d.periods.join(", ")}</span></span>
                <span className="font-semibold tabular-nums">{tl(d.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
