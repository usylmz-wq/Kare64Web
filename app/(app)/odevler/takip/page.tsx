import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { AssignmentType, Role } from "@/lib/constants";
import { assignmentTracking, isComplete, type TrackCell } from "@/lib/assignment-tracking";
import { formatDate } from "@/lib/time";
import { Loading, PageTitle } from "../../ui";

export const metadata: Metadata = { title: "Ödev takip — Kare64" };
type Search = Promise<{ sinif?: string }>;

const TYPE_ICON: Record<string, string> = {
  [AssignmentType.HOMEWORK]: "📝",
  [AssignmentType.TASK]: "✅",
  [AssignmentType.PUZZLES]: "🧩",
  [AssignmentType.LEARN]: "🗺️",
  [AssignmentType.COURSE]: "📚",
  [AssignmentType.EXAM]: "⏱️",
};

// 17.4 Ödev takip: sınıftaki her öğrenci her ödevde ne durumda (son 15 ödev)
export default function AssignmentTrackingPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Ödev takip" back={["/odevler", "Ödevler"]} sub="Sınıftaki öğrenciler ve son 15 ödev. Hücreye tıklayınca ödevin sayfası açılır." />
      <Suspense fallback={<Loading />}>
        <Tracking searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Tracking({ searchParams }: { searchParams: Search }) {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const db = await getClubDb();
  const { sinif } = await searchParams;
  const groups = await db.group.findMany({ where: v.role === Role.ADMIN ? {} : { coachId: v.userId }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  if (groups.length === 0) return <p className="text-sm text-zinc-500">{v.role === Role.ADMIN ? "Henüz sınıf yok." : "Henüz eğitmeni olduğun bir sınıf yok."}</p>;
  const selected = groups.find((g) => g.id === sinif) ?? groups[0];
  const { assignments, rows } = await assignmentTracking(v.clubId, selected.id);

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {groups.map((g) => (
          <Link
            key={g.id}
            href={`/odevler/takip?sinif=${g.id}`}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${g.id === selected.id ? "bg-brand text-white" : "border border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"}`}
          >
            {g.name}
          </Link>
        ))}
      </div>

      {assignments.length === 0 || rows.length === 0 ? (
        <p className="text-sm text-zinc-500">{rows.length === 0 ? "Bu sınıfta öğrenci yok." : "Bu sınıfa henüz ödev verilmedi."}</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="sticky left-0 z-10 bg-white px-3 py-2 text-left font-semibold dark:bg-zinc-900">Öğrenci</th>
                  {assignments.map((a) => (
                    <th key={a.id} className="min-w-24 max-w-36 px-2 py-2 text-left align-bottom text-xs font-medium">
                      <Link href={`/odevler/${a.id}`} className="line-clamp-2 hover:underline" title={a.title}>{TYPE_ICON[a.type] ?? ""} {a.title}</Link>
                      <span className="block font-normal text-zinc-400">{a.dueAt ? `Son: ${formatDate(a.dueAt, v.tz, false)}` : "Son tarih yok"}{a.groupId ? "" : " · kulüp"}</span>
                    </th>
                  ))}
                  <th className="px-3 py-2 text-right font-semibold">Toplam</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const done = r.cells.filter(isComplete).length;
                  return (
                    <tr key={r.id} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50">
                      <th className="sticky left-0 z-10 bg-white px-3 py-2 text-left font-medium whitespace-nowrap dark:bg-zinc-900">{r.name}</th>
                      {r.cells.map((c, i) => (
                        <td key={assignments[i].id} className="px-2 py-1.5">
                          <Link href={`/odevler/${assignments[i].id}`} className="block"><Cell c={c} max={assignments[i].maxScore} /></Link>
                        </td>
                      ))}
                      <td className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">{done}/{assignments.length}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-zinc-200 bg-zinc-50 text-xs dark:border-zinc-800 dark:bg-zinc-800/50">
                  <th className="sticky left-0 z-10 bg-zinc-50 px-3 py-2 text-left font-medium dark:bg-zinc-800">Tamamlayan</th>
                  {assignments.map((a, i) => {
                    const n = rows.filter((r) => isComplete(r.cells[i])).length;
                    return <td key={a.id} className="px-2 py-2 font-semibold tabular-nums">{n}/{rows.length}</td>;
                  })}
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
            <span><Pill tone="green">✓</Pill> teslim / tamamlandı</span>
            <span><Pill tone="amber">½</Pill> yarım kaldı</span>
            <span><Pill tone="red">✗</Pill> süresi geçti, teslim yok</span>
            <span><Pill tone="zinc">–</Pill> bekliyor</span>
            <span>📝 ödev · ✅ görev · 🧩 bulmaca · 🗺️ öğrenme yolu · 📚 müfredat dersi · ⏱️ sınav</span>
          </p>
        </>
      )}
    </>
  );
}

const TONES = {
  green: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  red: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  zinc: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
};

function Pill({ tone, children, title }: { tone: keyof typeof TONES; children: React.ReactNode; title?: string }) {
  return <span title={title} className={`inline-block min-w-12 rounded-md px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums ${TONES[tone]}`}>{children}</span>;
}

function Cell({ c, max }: { c: TrackCell; max: number | null }) {
  if (c.kind === "count") {
    if (c.total === 0) return <Pill tone="zinc">–</Pill>;
    const tone = c.done >= c.total ? "green" : c.done > 0 ? "amber" : "zinc";
    return <Pill tone={tone}>{c.done}/{c.total}</Pill>;
  }
  const late = c.late ? " (geç)" : "";
  switch (c.state) {
    case "graded":
      return <Pill tone="green" title={`Değerlendirildi${late}`}>{max !== null && c.score !== null ? `${c.score}/${max}` : "✓"}{c.late ? " ⏰" : ""}</Pill>;
    case "submitted":
      return <Pill tone="green" title={`Teslim edildi, değerlendirilmedi${late}`}>✓{c.late ? " ⏰" : ""}</Pill>;
    case "missing":
      return <Pill tone="red" title="Süresi geçti, teslim yok">✗</Pill>;
    default:
      return <Pill tone="zinc" title="Bekliyor">–</Pill>;
  }
}
