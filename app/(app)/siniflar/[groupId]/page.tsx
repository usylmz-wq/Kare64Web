import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getClubDb, getCurrentUser, requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { canManage, findGroup } from "@/lib/groups";
import { groupCourses, groupLessonStatus } from "@/lib/group-courses";
import { daysAgo, formatDate, formatTime } from "@/lib/time";
import { ActionForm } from "../../action-form";
import { Empty, Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, secondaryButtonClass } from "../../ui";
import { GroupFields } from "../group-fields";
import { LessonStatus } from "./lesson-status";
import {
  addStudentAction,
  deleteGroupAction,
  moveStudentAction,
  removeStudentAction,
  setGroupCoursesAction,
  updateGroupAction,
} from "../actions";

export const metadata: Metadata = { title: "Sınıf — Kare64" };
type Params = Promise<{ groupId: string }>;

export default function GroupPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <GroupDetail params={params} />
      </Suspense>
    </div>
  );
}

async function GroupDetail({ params }: { params: Params }) {
  const club = await requireRole([Role.ADMIN, Role.COACH]);
  const me = await getCurrentUser();
  const { groupId } = await params;
  const group = await findGroup(club.clubId, groupId);
  if (!group) notFound();
  const actor = { userId: me.id, role: club.role };
  if (!canManage(actor, group)) redirect("/yetkisiz"); // eğitmen başkasının sınıfını göremez
  const isAdmin = club.role === Role.ADMIN;
  const db = await getClubDb();

  const [members, students, otherGroups, coaches, lessons, courses, allCourses, status] = await Promise.all([
    db.clubMember.findMany({
      where: { role: Role.STUDENT, user: { memberships: { some: { groupId } } } },
      select: { isActive: true, rating: true, user: { select: { id: true, name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
    db.clubMember.findMany({
      where: { role: Role.STUDENT, isActive: true, user: { memberships: { none: { groupId } } } },
      select: { user: { select: { id: true, name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
    db.group.findMany({
      where: { id: { not: groupId }, isActive: true, ...(isAdmin ? {} : { coachId: me.id }) },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    isAdmin
      ? db.clubMember.findMany({
          where: { isActive: true, role: { in: [Role.COACH, Role.ADMIN] } },
          select: { user: { select: { id: true, name: true } } },
        })
      : [],
    db.lesson.findMany({
      where: { groupId, startsAt: { gte: daysAgo(7) } },
      orderBy: { startsAt: "asc" },
      take: 6,
      select: { id: true, startsAt: true, topic: true },
    }),
    groupCourses(club.clubId, groupId),
    isAdmin ? db.course.findMany({ select: { id: true, title: true }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }) : [],
    groupLessonStatus(club.clubId, groupId),
  ]);
  const primary = courses.find((c) => c.isPrimary) ?? courses[0];
  const full = group.capacity !== null && members.length >= group.capacity;
  const coach = group.coachId ? coaches.find((c) => c.user.id === group.coachId)?.user.name : null;

  return (
    <>
      <PageTitle
        title={group.name}
        sub={[
          group.isActive ? null : "Pasif sınıf",
          group.level,
          isAdmin ? coach ?? (group.coachId ? "" : "Eğitmen yok") : null,
          primary ? `📚 ${primary.course.title}${courses.length > 1 ? ` +${courses.length - 1}` : ""}` : null,
        ].filter(Boolean).join(" · ")}
        back={["/siniflar", "Sınıflar"]}
        action={
          <Link href={`/yoklama/rapor?sinif=${group.id}`} className={secondaryButtonClass}>
            Yoklama raporu
          </Link>
        }
      />

      {group.isActive && <LessonStatus groupId={group.id} status={status} tz={club.timezone} isAdmin={isAdmin} />}

      <Section title={`Öğrenciler (${members.length}${group.capacity !== null ? ` / ${group.capacity}` : ""})`} hint={full ? "Sınıf dolu: yeni öğrenci eklemek için kapasiteyi artır." : undefined}>
        {members.length === 0 ? (
          <Empty>Sınıfta öğrenci yok.</Empty>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {members.map((m) => (
              <li key={m.user.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm">
                <span className={m.isActive ? "" : "text-zinc-400 line-through"}>
                  {m.user.name} <span className="text-zinc-500">· {m.rating}</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {otherGroups.length > 0 && (
                    <ActionForm action={moveStudentAction.bind(null, group.id, m.user.id)} submitLabel="Taşı" className="flex items-center gap-2" buttonClassName={secondaryButtonClass}>
                      <select name="toGroupId" defaultValue="" className={`${inputClass} w-40 py-1.5`} aria-label="Hedef sınıf">
                        <option value="" disabled>Sınıfa taşı…</option>
                        {otherGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                    </ActionForm>
                  )}
                  <ActionForm action={removeStudentAction.bind(null, group.id, m.user.id)} submitLabel="Çıkar" className="flex items-center gap-2" buttonClassName={dangerButtonClass} confirmText={`${m.user.name} sınıftan çıkarılsın mı?`} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {students.length > 0 && !full && (
          <ActionForm action={addStudentAction.bind(null, group.id)} submitLabel="Ekle" className="mt-4 flex flex-wrap items-end gap-3" buttonClassName={secondaryButtonClass}>
            <Field label="Öğrenci ekle">
              <select name="userId" defaultValue="" className={`${inputClass} w-64`}>
                <option value="" disabled>Seç…</option>
                {students.map((s) => <option key={s.user.id} value={s.user.id}>{s.user.name}</option>)}
              </select>
            </Field>
          </ActionForm>
        )}
      </Section>

      <Section title="Yaklaşan dersler">
        {lessons.length === 0 ? (
          <Empty>Ders yok. <Link href="/ders-programi" className="underline">Ders programından</Link> ekleyebilirsin.</Empty>
        ) : (
          <ul className="flex flex-col gap-1 text-sm">
            {lessons.map((l) => (
              <li key={l.id}>
                <Link href={`/dersler/${l.id}`} className="hover:underline">
                  {formatDate(l.startsAt, club.timezone)} {formatTime(l.startsAt, club.timezone)}
                  {l.topic ? ` · ${l.topic}` : ""}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {isAdmin && (
        <>
          <Section title="Müfredatlar" hint="Sınıfta işlenecek müfredatlar. ★ ana müfredat: ders ilerlemesi ve sıradaki konu buna göre gösterilir.">
            {allCourses.length === 0 ? (
              <Empty>Önce <Link href="/mufredat" className="underline">Müfredat</Link> sayfasından müfredat oluştur.</Empty>
            ) : (
              <ActionForm action={setGroupCoursesAction.bind(null, group.id)} submitLabel="Müfredatları kaydet" className="flex flex-col gap-3" buttonClassName={secondaryButtonClass}>
                <ul className="flex flex-col gap-1.5 text-sm">
                  {allCourses.map((c) => {
                    const link = courses.find((x) => x.courseId === c.id);
                    return (
                      <li key={c.id} className="flex flex-wrap items-center gap-3">
                        <label className="flex min-w-56 items-center gap-2">
                          <input type="checkbox" name="courseId" value={c.id} defaultChecked={!!link} className="size-4" />
                          {c.title}
                        </label>
                        <label className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <input type="radio" name="primaryId" value={c.id} defaultChecked={!!link?.isPrimary} />
                          ★ ana müfredat
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </ActionForm>
            )}
          </Section>
          <Section title="Sınıfı düzenle">
            <ActionForm action={updateGroupAction.bind(null, group.id)} submitLabel="Kaydet" className="grid gap-4 sm:grid-cols-2">
              <GroupFields coaches={coaches.map((c) => c.user)} value={group} />
            </ActionForm>
          </Section>
          <Section title="Sınıfı sil" hint="Sadece hiç dersi olmayan sınıf silinebilir (yoklama geçmişi korunur).">
            <ActionForm action={deleteGroupAction.bind(null, group.id)} submitLabel="Sınıfı sil" buttonClassName={dangerButtonClass} confirmText="Sınıf silinsin mi?" />
          </Section>
        </>
      )}
    </>
  );
}
