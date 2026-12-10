import type { Metadata } from "next";
import { Suspense } from "react";
import { getClubDb, getCurrentUser, requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { attendanceReport } from "@/lib/groups";
import { visibleGroupIds } from "@/lib/visibility";
import { addDays, isDateKey, toDateKey, zonedToUtc } from "@/lib/time";
import { Field, Loading, PageTitle, inputClass, secondaryButtonClass } from "../../ui";

export const metadata: Metadata = { title: "Yoklama raporu — Kare64" };
type Search = Promise<{ sinif?: string; bas?: string; bit?: string }>;

// 4.5 Öğrenci bazında devam oranı
export default function ReportPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Report({ searchParams }: { searchParams: Search }) {
  const club = await requireRole([Role.ADMIN, Role.COACH]);
  const me = await getCurrentUser();
  const tz = club.timezone;
  const db = await getClubDb();
  const sp = await searchParams;

  const allowed = await visibleGroupIds(club.clubId, me.id, club.role);
  const groups = await db.group.findMany({ where: { id: { in: allowed } }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  const today = toDateKey(new Date(), tz);
  const from = sp.bas && isDateKey(sp.bas) ? sp.bas : addDays(today, -30);
  const to = sp.bit && isDateKey(sp.bit) ? sp.bit : today;
  // Sadece izinli sınıflar: eğitmen başka sınıfın id'sini adrese yazsa bile rapora girmez
  const groupIds = sp.sinif && allowed.includes(sp.sinif) ? [sp.sinif] : allowed;

  const rows = await attendanceReport(club.clubId, {
    groupIds,
    from: zonedToUtc(from, "00:00", tz),
    to: zonedToUtc(addDays(to, 1), "00:00", tz),
  });

  return (
    <>
      <PageTitle title="Yoklama raporu" sub="Devam oranı = (Var + Geç) / (toplam − İzinli)" back={["/yoklama", "Yoklama"]} />
      <form method="get" className="flex flex-wrap items-end gap-3">
        <Field label="Sınıf">
          <select name="sinif" defaultValue={sp.sinif ?? ""} className={`${inputClass} w-52`}>
            <option value="">Tüm sınıflarım</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
        <Field label="Başlangıç"><input name="bas" type="date" defaultValue={from} className={inputClass} /></Field>
        <Field label="Bitiş"><input name="bit" type="date" defaultValue={to} className={inputClass} /></Field>
        <button className={`${secondaryButtonClass} py-2`}>Göster</button>
      </form>

      <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900">
            <tr>
              <th className="px-4 py-3 font-medium">Öğrenci</th>
              {["Ders", "Var", "Geç", "Yok", "İzinli", "Devam"].map((h) => <th key={h} className="px-3 py-3 text-right font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {rows.length === 0 && <tr><td colSpan={7} className="px-4 py-6 text-center text-zinc-500">Bu aralıkta yoklama kaydı yok.</td></tr>}
            {rows.map((r) => (
              <tr key={r.userId}>
                <td className="px-4 py-2.5 font-medium">{r.name}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{r.total}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{r.PRESENT}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{r.LATE}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{r.ABSENT}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{r.EXCUSED}</td>
                <td className={`px-3 py-2.5 text-right font-semibold tabular-nums ${r.rate !== null && r.rate < 70 ? "text-red-600 dark:text-red-400" : ""}`}>
                  {r.rate === null ? "—" : `%${r.rate}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
