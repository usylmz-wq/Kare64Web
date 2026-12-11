import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { canManage } from "@/lib/groups";
import { ATTENDED, loadLessonSession } from "@/lib/lesson-session";
import { HOST_FACTOR, SIMUL_INCREMENTS, SIMUL_MINUTES } from "@/lib/simuls";
import { formatDate, formatTime } from "@/lib/time";
import { ActionForm } from "../../action-form";
import { Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, secondaryButtonClass } from "../../ui";
import { deleteLessonAction } from "../../siniflar/actions";
import { createSimulAction } from "../../simultane/actions";
import { SessionForm } from "./session-form";

export const metadata: Metadata = { title: "Ders — Kare64" };
type Params = Promise<{ lessonId: string }>;

// 23.3 Ders oturumu (eğitmen/yönetici): içerik + yoklama + değerlendirme + tamamla; simultane kısayolu
export default function LessonPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-5xl">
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
  const data = await loadLessonSession(club.clubId, lessonId);
  if (!data) notFound();
  const { lesson, rows, courses, next } = data;
  if (!canManage({ userId: me.id, role: club.role }, lesson.group)) redirect("/yetkisiz");
  const tz = club.timezone;
  // Simultane: derse gelenler (yoklama yoksa tüm sınıf)
  const present = rows.filter((r) => r.status && ATTENDED.includes(r.status));
  const simulStudents = present.length ? present : rows.filter((r) => !r.status);

  return (
    <>
      <PageTitle
        title={lesson.group.name}
        sub={`${formatDate(lesson.startsAt, tz)} · ${formatTime(lesson.startsAt, tz)} · ${lesson.durationMin} dk`}
        back={[`/siniflar/${lesson.group.id}`, "Sınıfa dön"]}
        action={<Link href="/ders-programi" className={secondaryButtonClass}>Ders programı</Link>}
      />

      <SessionForm
        key={`${lesson.id}-${lesson.completedAt?.toISOString() ?? "taslak"}`}
        lessonId={lesson.id}
        completedAt={lesson.completedAt?.toISOString() ?? null}
        completedLabel={lesson.completedAt ? `${formatDate(lesson.completedAt, tz, false)} ${formatTime(lesson.completedAt, tz)}` : null}
        courseLessonId={lesson.courseLessonId}
        notes={lesson.notes ?? ""}
        rows={rows}
        courses={courses}
        nextId={next?.id ?? null}
        groupSize={rows.length}
        simul={simulStudents.length > 0 ? (
          <Section className="mt-0! p-4" title="♟ Simultane" hint={`Sen tek başına ${simulStudents.length} öğrenciyle aynı anda oynarsın; ${present.length ? "derse gelenler" : "sınıfın tamamı"} katılır. Senin süren öğrencininkinin ${HOST_FACTOR} katıdır.`}>
            <ActionForm action={createSimulAction} submitLabel="Simultaneyi başlat" className="flex flex-wrap items-end gap-3" buttonClassName={secondaryButtonClass}>
              <input type="hidden" name="name" value={`${lesson.group.name} · ${formatDate(lesson.startsAt, tz, false)}`} />
              {simulStudents.map((s) => <input key={s.id} type="hidden" name="students" value={s.id} />)}
              <Field label="Öğrenci süresi">
                <select name="minutes" defaultValue={15} className={inputClass}>
                  {SIMUL_MINUTES.map((m) => <option key={m} value={m}>{m === 0 ? "Saatsiz" : `${m} dk`}</option>)}
                </select>
              </Field>
              <Field label="Ek süre">
                <select name="incrementSec" defaultValue={5} className={inputClass}>
                  {SIMUL_INCREMENTS.map((s) => <option key={s} value={s}>{s === 0 ? "Yok" : `${s} sn`}</option>)}
                </select>
              </Field>
              <Field label="Senin rengin">
                <select name="hostColor" defaultValue="w" className={inputClass}>
                  <option value="w">Beyaz</option>
                  <option value="b">Siyah</option>
                </select>
              </Field>
            </ActionForm>
          </Section>
        ) : null}
      />

      <Section title="Dersi iptal et" hint="Ders ve bu derse ait yoklama ve değerlendirmeler silinir.">
        <ActionForm action={deleteLessonAction.bind(null, lesson.id)} submitLabel="Dersi iptal et" buttonClassName={dangerButtonClass} confirmText="Ders iptal edilsin mi? Yoklaması ve değerlendirmeleri de silinir." />
      </Section>
    </>
  );
}
