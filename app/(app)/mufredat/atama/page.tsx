import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { courseLinksByGroup } from "@/lib/group-courses";
import { Empty, Loading } from "../../ui";
import { AssignBoard } from "./assign-board";

export const metadata: Metadata = { title: "Müfredat atama — Kare64" };

// 23.1 Müfredat atama (yönetici): müfredat kartları + sınıf tablosu, toplu atama ve tek seferde kaydetme
export default function CourseAssignPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <Suspense fallback={<Loading />}>
        <Board />
      </Suspense>
    </div>
  );
}

async function Board() {
  const v = await getViewer([Role.ADMIN]);
  const db = await getClubDb();
  const [courses, groups, links] = await Promise.all([
    db.course.findMany({
      select: { id: true, title: true, lessons: { select: { _count: { select: { steps: true } } } } },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    }),
    db.group.findMany({
      where: { isActive: true },
      select: { id: true, name: true, level: true, coach: { select: { name: true } }, _count: { select: { members: true } } },
      orderBy: { name: "asc" },
    }),
    courseLinksByGroup(v.clubId),
  ]);
  if (courses.length === 0) return <Empty>Henüz müfredat yok. <Link href="/mufredat" className="underline">Müfredat</Link> sayfasından oluştur.</Empty>;
  if (groups.length === 0) return <Empty>Aktif sınıf yok. <Link href="/siniflar" className="underline">Sınıflar</Link> sayfasından oluştur.</Empty>;

  const initial = Object.fromEntries(
    groups.map((g) => {
      const mine = links.byGroup.get(g.id) ?? [];
      return [g.id, { ids: mine.map((x) => x.courseId), primary: mine.find((x) => x.isPrimary)?.courseId ?? mine[0]?.courseId ?? null }];
    }),
  );
  return (
    <AssignBoard
      courses={courses.map((c) => ({ id: c.id, title: c.title, lessons: c.lessons.length, steps: c.lessons.reduce((s, l) => s + l._count.steps, 0) }))}
      groups={groups.map((g) => ({ id: g.id, name: g.name, level: g.level, coach: g.coach?.name ?? null, students: g._count.members }))}
      initial={initial}
    />
  );
}
