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
import { Empty, Field, Loading, Section, dangerButtonClass, inputClass, secondaryButtonClass } from "../../ui";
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

// Baş harf yuvarlağı: renk addan seçilir (her öğrenci farklı ama sabit)
const AVATAR_COLORS = ["bg-violet-500", "bg-emerald-500", "bg-sky-500", "bg-rose-500", "bg-amber-500", "bg-teal-500", "bg-fuchsia-500", "bg-indigo-500"];
function Avatar({ name }: { name: string }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toLocaleUpperCase("tr")).join("");
  return <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold text-white ${AVATAR_COLORS[h % AVATAR_COLORS.length]}`}>{initials}</span>;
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
      <Link href="/siniflar" className="text-sm text-zinc-500 hover:underline">← {isAdmin ? "Sınıflar" : "Sınıflarıma dön"}</Link>
      <div className="mb-6 mt-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand text-2xl text-white shadow">👥</span>
          <div>
            <h1 className="text-2xl font-bold">{group.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-500">
              <span>👥 {members.length}{group.capacity !== null ? ` / ${group.capacity}` : ""} öğrenci</span>
              {group.level && <span>🎓 {group.level}</span>}
              {isAdmin && <span>🧑‍🏫 {coach ?? "eğitmen atanmadı"}</span>}
              {primary && (
                <span className="rounded-full border border-sky-500/70 px-2 py-0.5 text-xs font-medium text-sky-600 dark:text-sky-400" title={courses.map((c) => c.course.title).join(", ")}>
                  📖 {primary.course.title} Ana{courses.length > 1 ? ` +${courses.length - 1}` : ""}
                </span>
              )}
              {!group.isActive && <span className="rounded-full border border-zinc-400 px-2 py-0.5 text-xs">Pasif</span>}
            </p>
          </div>
        </div>
        <Link href={`/yoklama/rapor?sinif=${group.id}`} className={secondaryButtonClass}>Yoklama raporu</Link>
      </div>

      {group.isActive && <LessonStatus groupId={group.id} status={status} />}

      {/* 23.2 Öğrenci listesi: başlık kart dışında, baş harf yuvarlağı, sağda karne + işlemler */}
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide">
        Öğrenciler · {members.length}{group.capacity !== null ? ` / ${group.capacity}` : ""}
        {full && <span className="ml-2 text-xs font-medium normal-case text-amber-600 dark:text-amber-400">sınıf dolu: yeni öğrenci için kapasiteyi artır</span>}
      </h2>
      <div className="overflow-hidden rounded-xl border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900">
        {members.length === 0 ? (
          <p className="p-5 text-sm text-zinc-500">Sınıfta öğrenci yok.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {members.map((m) => (
              <li key={m.user.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={m.user.name} />
                  <div className={`min-w-0 ${m.isActive ? "" : "opacity-50"}`}>
                    <p className={`truncate text-base font-semibold ${m.isActive ? "" : "line-through"}`}>{m.user.name}</p>
                    <p className="text-sm text-zinc-500">{m.rating} puan{m.isActive ? "" : " · üyeliği pasif"}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {otherGroups.length > 0 && (
                    <ActionForm action={moveStudentAction.bind(null, group.id, m.user.id)} submitLabel="Taşı" className="flex items-center gap-2" buttonClassName={secondaryButtonClass}>
                      <select name="toGroupId" defaultValue="" className={`${inputClass} w-40 py-1.5`} aria-label={`${m.user.name}: hedef sınıf`}>
                        <option value="" disabled>Sınıfa taşı…</option>
                        {otherGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                    </ActionForm>
                  )}
                  <ActionForm action={removeStudentAction.bind(null, group.id, m.user.id)} submitLabel="Çıkar" className="flex items-center" buttonClassName={dangerButtonClass} confirmText={`${m.user.name} sınıftan çıkarılsın mı?`} />
                  <Link href={`/karne?ogrenci=${m.user.id}`} title="Gelişim karnesi" aria-label={`${m.user.name} gelişim karnesi`}
                    className="grid size-10 place-items-center rounded-lg border border-zinc-300 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white">
                    <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                      <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" />
                    </svg>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
        {students.length > 0 && !full && (
          <ActionForm action={addStudentAction.bind(null, group.id)} submitLabel="Ekle" className="flex flex-wrap items-end gap-3 border-t border-zinc-200 bg-zinc-50 px-5 py-4 dark:border-zinc-800 dark:bg-zinc-800/40" buttonClassName={secondaryButtonClass}>
            <Field label="Öğrenci ekle">
              <select name="userId" defaultValue="" className={`${inputClass} w-64`}>
                <option value="" disabled>Seç…</option>
                {students.map((s) => <option key={s.user.id} value={s.user.id}>{s.user.name}</option>)}
              </select>
            </Field>
          </ActionForm>
        )}
      </div>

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
          <div id="duzenle" className="scroll-mt-20" />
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
