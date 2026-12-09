import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getClubDb, getCurrentUser, requireRole } from "@/lib/auth";
import { AttendanceStatus, Role } from "@/lib/constants";
import { canManage, findLesson } from "@/lib/groups";
import { prisma } from "@/lib/tenant-db";
import { formatDate, formatTime } from "@/lib/time";
import { ActionForm } from "../../action-form";
import { Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, primaryButtonClass, secondaryButtonClass } from "../../ui";
import { linkLessonAction } from "../../mufredat/actions";
import { deleteLessonAction, markAllPresentAction, setAttendanceAction, updateLessonAction } from "../../siniflar/actions";

export const metadata: Metadata = { title: "Ders — Kare64" };
type Params = Promise<{ lessonId: string }>;

const STATUS_UI: Record<AttendanceStatus, [string, string]> = {
  PRESENT: ["Var", "bg-green-600 text-white border-green-600"],
  ABSENT: ["Yok", "bg-red-600 text-white border-red-600"],
  LATE: ["Geç", "bg-amber-500 text-white border-amber-500"],
  EXCUSED: ["İzinli", "bg-sky-600 text-white border-sky-600"],
};

export default function LessonPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<Loading />}>
        <Lesson params={params} />
      </Suspense>
    </div>
  );
}

async function Lesson({ params }: { params: Params }) {
  const club = await requireRole([Role.ADMIN, Role.COACH]);
  const me = await getCurrentUser();
  const { lessonId } = await params;
  const lesson = await findLesson(club.clubId, lessonId);
  if (!lesson) notFound();
  if (!canManage({ userId: me.id, role: club.role }, lesson.group)) redirect("/yetkisiz");
  const tz = club.timezone;
  const db = await getClubDb();

  // Sınıftaki öğrenciler + (sınıftan sonradan çıkmış ama yoklaması olanlar)
  const [students, records, courses] = await Promise.all([
    db.clubMember.findMany({
      where: { role: Role.STUDENT, user: { memberships: { some: { groupId: lesson.groupId } } } },
      select: { user: { select: { id: true, name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
    prisma.attendance.findMany({
      where: { lessonId },
      select: { studentId: true, status: true, student: { select: { name: true } } },
    }),
    // 16.5: bağlanabilecek müfredat dersleri (Course kulübe kilitli; dersleri onun üzerinden)
    db.course.findMany({
      select: { id: true, title: true, lessons: { select: { id: true, title: true }, orderBy: { order: "asc" } } },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    }),
  ]);
  const statusOf = new Map(records.map((r) => [r.studentId, r.status as AttendanceStatus]));
  const list = [
    ...students.map((s) => s.user),
    ...records.filter((r) => !students.some((s) => s.user.id === r.studentId)).map((r) => ({ id: r.studentId, name: r.student.name })),
  ];
  const counts = Object.fromEntries(
    Object.keys(STATUS_UI).map((k) => [k, records.filter((r) => r.status === k).length]),
  ) as Record<AttendanceStatus, number>;

  return (
    <>
      <PageTitle
        title={lesson.group.name}
        sub={`${formatDate(lesson.startsAt, tz)} · ${formatTime(lesson.startsAt, tz)} · ${lesson.durationMin} dk`}
        back={["/ders-programi", "Ders programı"]}
      />

      <Section
        title="Yoklama"
        hint={`${records.length}/${list.length} işaretlendi · Var ${counts.PRESENT} · Yok ${counts.ABSENT} · Geç ${counts.LATE} · İzinli ${counts.EXCUSED}`}
      >
        {list.length === 0 ? (
          <p className="text-sm text-zinc-500">Sınıfta öğrenci yok.</p>
        ) : (
          <>
            <form action={markAllPresentAction.bind(null, lesson.id)} className="mb-3">
              <button className={secondaryButtonClass}>İşaretlenmemiş herkesi “Var” yap</button>
            </form>
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {list.map((s) => {
                const current = statusOf.get(s.id);
                return (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="text-sm font-medium">{s.name}</span>
                    {/* Tek tık: her düğme formu kendi status değeriyle gönderir */}
                    <form action={setAttendanceAction.bind(null, lesson.id, s.id)} className="flex gap-1.5">
                      {(Object.keys(STATUS_UI) as AttendanceStatus[]).map((st) => (
                        <button
                          key={st}
                          name="status"
                          value={st}
                          aria-pressed={current === st}
                          className={`min-w-14 rounded-lg border px-2.5 py-1.5 text-sm font-medium transition ${
                            current === st ? STATUS_UI[st][1] : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                          }`}
                        >
                          {STATUS_UI[st][0]}
                        </button>
                      ))}
                    </form>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Section>

      <Section title="Müfredat" hint="Bu derste anlatılacak müfredat dersini seç; derste 📺 Anlat ile akıllı tahtada göster.">
        {courses.length === 0 ? (
          <p className="text-sm text-zinc-500">Henüz müfredat yok. <Link href="/mufredat" className="underline">Müfredat hazırla</Link></p>
        ) : (
          <ActionForm action={linkLessonAction.bind(null, lesson.id)} submitLabel="Kaydet" className="flex flex-wrap items-end gap-3">
            <Field label="Müfredat dersi">
              <select name="courseLessonId" defaultValue={lesson.courseLessonId ?? ""} className={inputClass}>
                <option value="">— seçilmedi —</option>
                {courses.map((c) => (
                  <optgroup key={c.id} label={c.title}>
                    {c.lessons.map((cl, i) => <option key={cl.id} value={cl.id}>{i + 1}. {cl.title}</option>)}
                  </optgroup>
                ))}
              </select>
            </Field>
          </ActionForm>
        )}
        {lesson.courseLessonId && <Link href={`/sunum?ders=${lesson.courseLessonId}`} className={`${primaryButtonClass} mt-3 inline-block`}>📺 Anlat</Link>}
      </Section>

      <Section title="Ders bilgisi">
        <ActionForm action={updateLessonAction.bind(null, lesson.id)} submitLabel="Kaydet" className="flex flex-col gap-4">
          <Field label="Konu"><input name="topic" defaultValue={lesson.topic ?? ""} className={inputClass} /></Field>
          <Field label="Ders notu" hint="Sadece eğitmen ve yöneticiler görür">
            <textarea name="notes" rows={3} defaultValue={lesson.notes ?? ""} className={inputClass} />
          </Field>
        </ActionForm>
      </Section>

      <Section title="Dersi iptal et" hint="Ders ve bu derse ait yoklama kayıtları silinir.">
        <ActionForm action={deleteLessonAction.bind(null, lesson.id)} submitLabel="Dersi iptal et" buttonClassName={dangerButtonClass} confirmText="Ders iptal edilsin mi? Yoklaması da silinir." />
      </Section>
    </>
  );
}
