// Süper admin: tanıtım sayfasından gelen demo talepleri
import { prisma } from "@/lib/tenant-db";
import { DemoStatus, DemoStatusLabel } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/time";
import { ActionForm } from "../action-form";
import { Section, inputClass, secondaryButtonClass } from "../ui";
import { setDemoStatusAction } from "./actions";

export async function DemoRequests() {
  const rows = await prisma.demoRequest.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100 });
  const fresh = rows.filter((r) => r.status === DemoStatus.NEW).length;
  return (
    <Section title={`Demo talepleri (${fresh} yeni)`} hint="Tanıtım sayfasındaki formdan gelen başvurular.">
      {rows.length === 0 ? <p className="text-sm text-zinc-500">Henüz talep yok.</p> : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.id} className={`rounded-xl border p-4 ${r.status === DemoStatus.NEW ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20" : "border-zinc-200 dark:border-zinc-800"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{r.clubName} <span className="font-normal text-zinc-500">· {r.contactName}{r.city ? ` · ${r.city}` : ""}</span></p>
                  <p className="text-sm">
                    {r.phone && <a href={`tel:${r.phone}`} className="mr-3 underline">{r.phone}</a>}
                    {r.email && <a href={`mailto:${r.email}`} className="underline">{r.email}</a>}
                  </p>
                  <p className="text-xs text-zinc-500">{formatDate(r.createdAt, undefined, false)} {formatTime(r.createdAt)}{r.studentCount !== null ? ` · ~${r.studentCount} öğrenci` : ""}</p>
                </div>
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium dark:bg-zinc-800">{DemoStatusLabel[r.status as DemoStatus] ?? r.status}</span>
              </div>
              {r.message && <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">{r.message}</p>}
              <ActionForm action={setDemoStatusAction.bind(null, r.id)} submitLabel="Kaydet" className="mt-3 flex flex-wrap items-center gap-2" buttonClassName={secondaryButtonClass}>
                <select name="status" defaultValue={r.status} className={`${inputClass} w-40 py-1.5`} aria-label="Durum">
                  {Object.values(DemoStatus).map((s) => <option key={s} value={s}>{DemoStatusLabel[s]}</option>)}
                </select>
                <input name="note" defaultValue={r.note ?? ""} placeholder="İç not" className={`${inputClass} w-64 py-1.5`} />
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
