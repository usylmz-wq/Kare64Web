import type { Metadata } from "next";
import { Suspense } from "react";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { classProgress } from "@/lib/learn/service";
import { visibleGroupIds } from "@/lib/visibility";
import { ActionForm } from "../../action-form";
import { Field, Loading, PageTitle, Section, inputClass } from "../../ui";
import { assignWorldAction } from "../actions";

export const metadata: Metadata = { title: "Öğrenme yolu ilerlemesi — Kare64" };
type Search = Promise<{ sinif?: string }>;

// 13.4 Eğitmen paneli: öğrenci × dünya ilerleme tablosu + dünyayı ödev olarak verme
export default function ClassProgressPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Öğrenme yolu ilerlemesi" back={["/ogren", "Öğren"]} />
      <Suspense fallback={<Loading />}>
        <Table searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Table({ searchParams }: { searchParams: Search }) {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const db = await getClubDb();
  const allowed = await visibleGroupIds(v.clubId, v.userId, v.role);
  const groups = await db.group.findMany({ where: { id: { in: allowed } }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  const { sinif } = await searchParams;
  const groupId = sinif && allowed.includes(sinif) ? sinif : undefined;
  const students = await db.clubMember.findMany({
    where: {
      role: Role.STUDENT, isActive: true,
      ...(v.role === Role.ADMIN && !groupId ? {} : { user: { memberships: { some: { groupId: groupId ? groupId : { in: allowed } } } } }),
    },
    select: { user: { select: { id: true, name: true } } },
    orderBy: { user: { name: "asc" } },
  });
  const { worlds, cell } = await classProgress(v.clubId, students.map((s) => s.user.id));

  return (
    <>
      <form method="get" className="mb-4 flex gap-2">
        <select name="sinif" defaultValue={groupId ?? ""} className={`${inputClass} w-56`}>
          <option value="">{v.role === Role.ADMIN ? "Tüm öğrenciler" : "Tüm sınıflarım"}</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <button className="rounded-lg border border-zinc-300 px-3 text-sm dark:border-zinc-700">Göster</button>
      </form>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-xs text-zinc-500 dark:bg-zinc-900">
            <tr>
              <th className="px-3 py-2 text-left">Öğrenci</th>
              {worlds.map((w) => <th key={w.id} className="px-2 py-2 text-center" title={w.title}><span className="text-lg">{w.icon}</span><span className="block max-w-24 truncate">{w.title}</span></th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {students.length === 0 && <tr><td colSpan={worlds.length + 1} className="px-3 py-6 text-center text-zinc-500">Öğrenci yok.</td></tr>}
            {students.map((s) => (
              <tr key={s.user.id}>
                <td className="px-3 py-2 font-medium">{s.user.name}</td>
                {worlds.map((w) => {
                  const c = cell.get(`${s.user.id}:${w.id}`);
                  const total = w._count.levels;
                  const full = c && c.done === total && total > 0;
                  return (
                    <td key={w.id} className={`px-2 py-2 text-center tabular-nums ${full ? "bg-green-50 font-semibold text-green-800 dark:bg-green-950/30 dark:text-green-300" : c ? "" : "text-zinc-300 dark:text-zinc-700"}`}>
                      {c ? `${c.done}/${total}` : "—"}
                      {c && <span className="block text-xs text-zinc-500">⭐{c.stars}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {groups.length > 0 && (
        <Section title="Dünyayı ödev olarak ver">
          <ActionForm action={assignWorldAction} submitLabel="Ödev ver" className="grid gap-4 sm:grid-cols-3">
            <Field label="Dünya">
              <select name="worldId" required className={inputClass}>{worlds.map((w) => <option key={w.id} value={w.id}>{w.icon} {w.title}</option>)}</select>
            </Field>
            <Field label="Sınıf">
              <select name="groupId" required className={inputClass}>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
            </Field>
            <Field label="Son tarih (isteğe bağlı)"><input name="dueDate" type="date" className={inputClass} /></Field>
          </ActionForm>
        </Section>
      )}
    </>
  );
}
