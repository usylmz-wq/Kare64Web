import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { findCourse } from "@/lib/courses";
import { prisma } from "@/lib/tenant-db";
import { ActionForm } from "../../action-form";
import { Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, secondaryButtonClass } from "../../ui";
import { deleteCourseAction, moveCourseLessonAction, saveCourseAction, saveCourseLessonAction } from "../actions";
import { MoveButtons } from "../move-buttons";

export const metadata: Metadata = { title: "Müfredat — Kare64" };
type Params = Promise<{ courseId: string }>;

export default function CoursePage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<Loading />}>
        <Course params={params} />
      </Suspense>
    </div>
  );
}

async function Course({ params }: { params: Params }) {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const { courseId } = await params;
  const course = await findCourse(v.clubId, courseId); // kulüp kontrolü
  if (!course) notFound();
  // CourseLesson'da clubId yok → üst kayıt (course) yukarıda bu kulübe ait diye doğrulandı (kural 1)
  const lessons = await prisma.courseLesson.findMany({
    where: { courseId },
    select: { id: true, title: true, description: true, _count: { select: { steps: true } } },
    orderBy: { order: "asc" },
  });

  return (
    <>
      <PageTitle title={course.title} sub={course.description ?? undefined} back={["/mufredat", "Müfredat"]} />

      {lessons.length === 0 ? (
        <p className="text-sm text-zinc-500">Bu müfredatta henüz ders yok.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {lessons.map((l, i) => (
            <li key={l.id} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-3 dark:border-zinc-800">
              <MoveButtons up={i > 0 ? moveCourseLessonAction.bind(null, l.id, -1) : null} down={i < lessons.length - 1 ? moveCourseLessonAction.bind(null, l.id, 1) : null} />
              <span className="w-6 shrink-0 text-right text-sm tabular-nums text-zinc-500">{i + 1}.</span>
              <Link href={`/mufredat/ders/${l.id}`} className="min-w-0 flex-1 hover:underline">
                <span className="block font-medium">{l.title}</span>
                {l.description && <span className="block truncate text-sm text-zinc-500">{l.description}</span>}
              </Link>
              <span className="shrink-0 text-sm text-zinc-500">{l._count.steps} adım</span>
              {l._count.steps > 0 && <Link href={`/sunum?ders=${l.id}`} className={secondaryButtonClass}>📺 Anlat</Link>}
            </li>
          ))}
        </ol>
      )}

      <Section title="Ders ekle">
        <ActionForm action={saveCourseLessonAction.bind(null, course.id, null)} submitLabel="Ekle" resetOnSuccess>
          <Field label="Ders adı"><input name="title" required maxLength={200} placeholder="Ör. Kalenin hareketi" className={inputClass} /></Field>
          <Field label="Açıklama / hedef (isteğe bağlı)"><input name="description" maxLength={2000} placeholder="Ör. Öğrenci kalenin yatay ve dikey gittiğini öğrenir" className={inputClass} /></Field>
        </ActionForm>
      </Section>

      <Section title="Müfredatı düzenle">
        <ActionForm action={saveCourseAction.bind(null, course.id)} submitLabel="Kaydet">
          <Field label="Ad"><input name="title" required maxLength={200} defaultValue={course.title} className={inputClass} /></Field>
          <Field label="Açıklama"><input name="description" maxLength={1000} defaultValue={course.description ?? ""} className={inputClass} /></Field>
        </ActionForm>
        <ActionForm action={deleteCourseAction.bind(null, course.id)} submitLabel="Müfredatı sil" confirmText="Müfredat, içindeki tüm dersler ve adımlarla birlikte silinsin mi?" className="mt-4 flex" buttonClassName={dangerButtonClass} />
      </Section>
    </>
  );
}
