import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role, StepType, StepTypeLabel } from "@/lib/constants";
import { findCourseLesson } from "@/lib/courses";
import { prisma } from "@/lib/tenant-db";
import { ActionForm } from "../../../action-form";
import { Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, primaryButtonClass, secondaryButtonClass } from "../../../ui";
import { deleteCourseLessonAction, deleteStepAction, moveStepAction, saveCourseLessonAction } from "../../actions";
import { MoveButtons } from "../../move-buttons";
import { StepEditor } from "./step-editor";

export const metadata: Metadata = { title: "Müfredat dersi — Kare64" };
type Params = Promise<{ id: string }>;
type Search = Promise<{ adim?: string }>;

export default function CourseLessonPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <CourseLesson params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CourseLesson({ params, searchParams }: { params: Params; searchParams: Search }) {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const { id } = await params;
  const { adim } = await searchParams;
  const lesson = await findCourseLesson(v.clubId, id); // course.clubId kontrolüyle (kural 1)
  if (!lesson) notFound();
  const steps = await prisma.courseStep.findMany({ where: { courseLessonId: id }, orderBy: { order: "asc" } });
  const editing = adim ? steps.find((s) => s.id === adim) : undefined;
  const self = `/mufredat/ders/${id}`;

  return (
    <>
      <PageTitle
        title={lesson.title}
        sub={lesson.description ?? undefined}
        back={[`/mufredat/${lesson.course.id}`, lesson.course.title]}
        action={steps.length > 0 ? <Link href={`/sunum?ders=${id}`} className={primaryButtonClass}>📺 Anlat</Link> : undefined}
      />

      <Section title={`Adımlar (${steps.length})`} hint="Sunumda bu sırayla gösterilir.">
        {steps.length === 0 ? (
          <p className="text-sm text-zinc-500">Henüz adım yok. Aşağıdan ilk adımı ekle.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {steps.map((s, i) => (
              <li key={s.id} className={`flex items-center gap-3 rounded-lg border p-3 ${s.id === adim ? "border-sky-500" : "border-zinc-200 dark:border-zinc-800"}`}>
                <MoveButtons up={i > 0 ? moveStepAction.bind(null, s.id, -1) : null} down={i < steps.length - 1 ? moveStepAction.bind(null, s.id, 1) : null} />
                <span className="w-6 shrink-0 text-right text-sm tabular-nums text-zinc-500">{i + 1}.</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{s.title}</span>
                  <span className="block truncate text-xs text-zinc-500">
                    <span className={s.type === StepType.QUIZ ? "text-violet-600 dark:text-violet-400" : "text-sky-600 dark:text-sky-400"}>{StepTypeLabel[s.type as StepType] ?? s.type}</span>
                    {s.moves ? ` · ${s.moves.split(" ").length} yarım hamle` : " · sadece pozisyon"}
                    {s.text ? ` · ${s.text}` : ""}
                  </span>
                </span>
                <Link href={`${self}?adim=${s.id}#editor`} className={secondaryButtonClass}>Düzenle</Link>
                <ActionForm action={deleteStepAction.bind(null, s.id)} submitLabel="Sil" pendingLabel="…" confirmText={`“${s.title}” adımı silinsin mi?`} className="flex" buttonClassName={dangerButtonClass} />
              </li>
            ))}
          </ol>
        )}
      </Section>

      <section id="editor" className="mt-6 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800">
        <h2 className="mb-3 font-semibold">{editing ? `Adımı düzenle: ${editing.title}` : "Adım ekle"}</h2>
        <StepEditor
          key={editing?.id ?? "new"}
          courseLessonId={id}
          initial={editing ? { id: editing.id, type: editing.type, title: editing.title, text: editing.text, fen: editing.fen, moves: editing.moves } : undefined}
          onCancelHref={editing ? self : undefined}
        />
      </section>

      <Section title="Dersi düzenle">
        <ActionForm action={saveCourseLessonAction.bind(null, lesson.course.id, id)} submitLabel="Kaydet">
          <Field label="Ders adı"><input name="title" required maxLength={200} defaultValue={lesson.title} className={inputClass} /></Field>
          <Field label="Açıklama / hedef"><input name="description" maxLength={2000} defaultValue={lesson.description ?? ""} className={inputClass} /></Field>
        </ActionForm>
        <ActionForm action={deleteCourseLessonAction.bind(null, id)} submitLabel="Dersi sil" confirmText="Ders tüm adımlarıyla silinsin mi?" className="mt-4 flex" buttonClassName={dangerButtonClass} />
      </Section>
    </>
  );
}
