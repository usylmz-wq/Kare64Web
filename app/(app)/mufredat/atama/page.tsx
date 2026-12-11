import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { courseLinksByGroup } from "@/lib/group-courses";
import { ActionForm } from "../../action-form";
import { Empty, Loading, PageTitle } from "../../ui";
import { saveCourseMatrixAction } from "../../siniflar/actions";

export const metadata: Metadata = { title: "Müfredat atama — Kare64" };

// 23.1 Müfredat atama (yönetici): sınıf × müfredat tablosu. Kutucuk = atandı, ★ = ana müfredat.
export default function CourseAssignPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Müfredat atama" sub="Hangi sınıf hangi müfredatı işleyecek? İşaretle, ★ ile ana müfredatı seç, sonra kaydet." back={["/mufredat", "Müfredat"]} />
      <Suspense fallback={<Loading />}>
        <Matrix />
      </Suspense>
    </div>
  );
}

async function Matrix() {
  const v = await getViewer([Role.ADMIN]);
  const db = await getClubDb();
  const [courses, groups, links] = await Promise.all([
    db.course.findMany({ select: { id: true, title: true, _count: { select: { lessons: true } } }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
    db.group.findMany({
      where: { isActive: true },
      select: { id: true, name: true, level: true, coach: { select: { name: true } }, _count: { select: { members: true } } },
      orderBy: { name: "asc" },
    }),
    courseLinksByGroup(v.clubId),
  ]);
  if (courses.length === 0) return <Empty>Henüz müfredat yok. <Link href="/mufredat" className="underline">Müfredat</Link> sayfasından oluştur.</Empty>;
  if (groups.length === 0) return <Empty>Aktif sınıf yok. <Link href="/siniflar" className="underline">Sınıflar</Link> sayfasından oluştur.</Empty>;

  return (
    <>
      {/* Özet: müfredat başına ders ve sınıf sayısı */}
      <ul className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {courses.map((c) => {
          const n = links.countByCourse.get(c.id) ?? 0;
          return (
            <li key={c.id} className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <Link href={`/mufredat/${c.id}`} className="block font-medium hover:underline">{c.title}</Link>
              <span className="text-xs text-zinc-500">{c._count.lessons} ders · </span>
              <span className={`text-xs ${n ? "font-medium text-brand" : "text-zinc-400"}`}>{n ? `${n} sınıf` : "atanmadı"}</span>
            </li>
          );
        })}
      </ul>

      <ActionForm action={saveCourseMatrixAction} submitLabel="Değişiklikleri kaydet" className="flex flex-col gap-4">
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-200 text-left text-xs text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="sticky left-0 bg-white px-4 py-3 font-medium uppercase tracking-wide dark:bg-zinc-900">Sınıf</th>
                {courses.map((c) => (
                  <th key={c.id} className="min-w-28 px-3 py-3 text-center font-medium">{c.title}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {groups.map((g) => {
                const mine = links.byGroup.get(g.id) ?? [];
                return (
                  <tr key={g.id}>
                    <td className="sticky left-0 bg-white px-4 py-2.5 dark:bg-zinc-900">
                      <input type="hidden" name="g" value={g.id} />
                      <Link href={`/siniflar/${g.id}`} className="font-medium hover:underline">{g.name}</Link>
                      <span className="block text-xs text-zinc-500">{[g.level, g.coach?.name, `${g._count.members} öğrenci`].filter(Boolean).join(" · ")}</span>
                    </td>
                    {courses.map((c) => {
                      const link = mine.find((x) => x.courseId === c.id);
                      return (
                        <td key={c.id} className="px-3 py-2.5 text-center">
                          <span className="inline-flex items-center gap-2">
                            <input type="checkbox" name={`c:${g.id}`} value={c.id} defaultChecked={!!link} className="size-4" aria-label={`${g.name}: ${c.title}`} />
                            <label className="flex items-center gap-0.5 text-xs text-zinc-500" title="Ana müfredat">
                              <input type="radio" name={`p:${g.id}`} value={c.id} defaultChecked={!!link?.isPrimary} aria-label={`${g.name}: ${c.title} ana müfredat`} />★
                            </label>
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-zinc-500">★ işaretli müfredat kutucuğu boşsa sayılmaz; ana müfredat seçilmezse sınıfın ilk işaretli müfredatı ana olur. Pasif sınıflar burada görünmez.</p>
      </ActionForm>
    </>
  );
}
