import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getCurrentUser, requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { courseLinksByGroup } from "@/lib/group-courses";
import { ActionForm } from "../action-form";
import { Loading, PageTitle, Section, secondaryButtonClass } from "../ui";
import { createGroupAction } from "./actions";
import { GroupFields } from "./group-fields";

export const metadata: Metadata = { title: "Sınıflar — Kare64" };

// 4.1 Sınıf listesi (yönetici: tablo + oluşturma, eğitmen: kendi sınıfları kart olarak)
// 23.1 kapasite, aktif/pasif, atanmış müfredatlar
export default function GroupsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<Loading />}>
        <Groups />
      </Suspense>
    </div>
  );
}

type Course = { courseId: string; title: string; isPrimary: boolean };

function CourseBadges({ list }: { list: Course[] }) {
  if (list.length === 0) return <span className="text-xs text-amber-600 dark:text-amber-400">müfredat yok</span>;
  const [first, ...rest] = list;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className="rounded-md bg-brand/10 px-1.5 py-0.5 text-xs font-medium text-brand">{first.isPrimary ? "★ " : ""}{first.title}</span>
      {rest.length > 0 && <span className="text-xs text-zinc-500" title={rest.map((c) => c.title).join(", ")}>+{rest.length}</span>}
    </span>
  );
}

function Seats({ count, capacity }: { count: number; capacity: number | null }) {
  const full = capacity !== null && count >= capacity;
  return (
    <span className={`tabular-nums ${full ? "font-semibold text-amber-600 dark:text-amber-400" : ""}`} title={full ? "Sınıf dolu" : undefined}>
      {count}{capacity !== null ? ` / ${capacity}` : ""}
    </span>
  );
}

async function Groups() {
  const club = await requireRole([Role.ADMIN, Role.COACH]);
  const me = await getCurrentUser();
  const db = await getClubDb();
  const isAdmin = club.role === Role.ADMIN;

  const [groups, coaches, courses, links] = await Promise.all([
    db.group.findMany({
      where: isAdmin ? {} : { coachId: me.id },
      select: {
        id: true, name: true, level: true, capacity: true, isActive: true,
        coach: { select: { name: true } },
        _count: { select: { members: true } },
      },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    isAdmin
      ? db.clubMember.findMany({
          where: { isActive: true, role: { in: [Role.COACH, Role.ADMIN] } },
          select: { user: { select: { id: true, name: true } } },
          orderBy: { user: { name: "asc" } },
        })
      : [],
    isAdmin ? db.course.findMany({ select: { id: true, title: true }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }) : [],
    courseLinksByGroup(club.clubId),
  ]);
  const active = groups.filter((g) => g.isActive).length;

  return (
    <>
      <PageTitle
        title={isAdmin ? "Sınıflar" : "Sınıflarım"}
        sub={`${active} aktif sınıf${groups.length > active ? ` · ${groups.length - active} pasif` : ""}`}
        action={isAdmin ? <Link href="/mufredat/atama" className={secondaryButtonClass}>📚 Müfredat atama</Link> : undefined}
      />
      {groups.length === 0 ? (
        <p className="text-sm text-zinc-500">Henüz sınıf yok.</p>
      ) : isAdmin ? (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-200 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-medium">Sınıf</th>
                <th className="px-4 py-3 font-medium">Öğrenci</th>
                <th className="px-4 py-3 font-medium">Eğitmen</th>
                <th className="px-4 py-3 font-medium">Müfredat</th>
                <th className="px-4 py-3 font-medium">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {groups.map((g) => (
                <tr key={g.id} className={g.isActive ? "" : "text-zinc-400"}>
                  <td className="px-4 py-3">
                    <Link href={`/siniflar/${g.id}`} className="font-medium hover:underline">{g.name}</Link>
                    {g.level && <span className="block text-xs text-zinc-500">{g.level}</span>}
                  </td>
                  <td className="px-4 py-3"><Seats count={g._count.members} capacity={g.capacity} /></td>
                  <td className="px-4 py-3">{g.coach?.name ?? <span className="text-amber-600 dark:text-amber-400">eğitmen yok</span>}</td>
                  <td className="px-4 py-3"><CourseBadges list={links.byGroup.get(g.id) ?? []} /></td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${g.isActive ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"}`}>
                      {g.isActive ? "Aktif" : "Pasif"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <Link key={g.id} href={`/siniflar/${g.id}`} className={`flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-300 ${g.isActive ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{g.name}</p>
                {!g.isActive && <span className="text-xs text-zinc-500">Pasif</span>}
              </div>
              <p className="text-sm text-zinc-500">{g.level ?? "Seviye belirtilmedi"}</p>
              <CourseBadges list={links.byGroup.get(g.id) ?? []} />
              <p className="text-sm"><Seats count={g._count.members} capacity={g.capacity} /> öğrenci</p>
            </Link>
          ))}
        </div>
      )}

      {isAdmin && (
        <Section title="Yeni sınıf">
          <ActionForm action={createGroupAction} submitLabel="Sınıf oluştur" resetOnSuccess className="grid gap-4 sm:grid-cols-2">
            <GroupFields coaches={coaches.map((c) => c.user)} courses={courses} />
          </ActionForm>
        </Section>
      )}
    </>
  );
}
