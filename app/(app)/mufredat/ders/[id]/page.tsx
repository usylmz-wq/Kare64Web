import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role, StepType, StepTypeLabel, isGameStep } from "@/lib/constants";
import { findCourseLesson } from "@/lib/courses";
import { prisma } from "@/lib/tenant-db";
import { ActionForm } from "../../../action-form";
import { Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, primaryButtonClass, secondaryButtonClass } from "../../../ui";
import { assignCourseLessonAction, deleteCourseLessonAction, deleteStepAction, deleteStepAudioAction, moveStepAction, saveCourseLessonAction, saveStepAudioAction } from "../../actions";
import { AudioRecorder } from "@/components/audio-recorder";
import { parseMoves } from "@/lib/puzzle-logic";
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
  const [steps, groups] = await Promise.all([
    prisma.courseStep.findMany({ where: { courseLessonId: id }, orderBy: { order: "asc" } }),
    // 18.1 ödev verilebilecek sınıflar: eğitmen kendi sınıfları, yönetici hepsi
    (await getClubDb()).group.findMany({ where: { isActive: true, ...(v.role === Role.ADMIN ? {} : { coachId: v.userId }) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const editing = adim ? steps.find((s) => s.id === adim) : undefined;
  const self = `/mufredat/ders/${id}`;

  return (
    <>
      <PageTitle
        title={lesson.title}
        sub={lesson.description ? `🎯 Hedef: ${lesson.description}` : undefined}
        back={[`/mufredat/${lesson.course.id}`, lesson.course.title]}
        action={steps.length > 0 ? <Link href={`/sunum?ders=${id}`} className={primaryButtonClass}>📺 Anlat</Link> : undefined}
      />

      <Section title={`Bölümler (${steps.length})`} hint="Öğrenci ödevde bu sırayla çalışır. Sunumda (📺 Anlat) mini oyunlar atlanır.">
        {steps.length === 0 ? (
          <p className="text-sm text-zinc-500">Henüz bölüm yok. Aşağıdan ilk bölümü ekle.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {steps.map((s, i) => (
              <li key={s.id} className={`flex items-center gap-3 rounded-lg border p-3 ${s.id === adim ? "border-sky-500" : "border-zinc-200 dark:border-zinc-800"}`}>
                <MoveButtons up={i > 0 ? moveStepAction.bind(null, s.id, -1) : null} down={i < steps.length - 1 ? moveStepAction.bind(null, s.id, 1) : null} />
                <span className="w-6 shrink-0 text-right text-sm tabular-nums text-zinc-500">{i + 1}.</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{s.title}</span>
                  <span className="block truncate text-xs text-zinc-500">
                    <span className={isGameStep(s.type) ? "text-amber-600 dark:text-amber-400" : s.type === StepType.QUIZ ? "text-violet-600 dark:text-violet-400" : "text-sky-600 dark:text-sky-400"}>{isGameStep(s.type) ? "🎮 " : ""}{StepTypeLabel[s.type as StepType] ?? s.type}</span>
                    {isGameStep(s.type) ? " · mini oyun" : s.moves ? ` · ${s.moves.split(" ").length} yarım hamle` : " · sadece pozisyon"}
                    {s.text ? ` · ${s.text}` : ""}
                  </span>
                </span>
                <Link href={`${self}?adim=${s.id}#editor`} className={secondaryButtonClass}>Düzenle</Link>
                <ActionForm action={deleteStepAction.bind(null, s.id)} submitLabel="Sil" pendingLabel="…" confirmText={`“${s.title}” bölümü silinsin mi?`} className="flex" buttonClassName={dangerButtonClass} />
              </li>
            ))}
          </ol>
        )}
      </Section>

      {steps.length > 0 && (
        <Section title="Ödev olarak ver" hint="Öğrenciler dersi bölüm bölüm kendileri çalışır; kim nerede kaldı ödev sayfasında ve Ödev takip tablosunda görünür.">
          {groups.length === 0 ? (
            <p className="text-sm text-zinc-500">{v.role === Role.ADMIN ? "Henüz sınıf yok." : "Henüz eğitmeni olduğun bir sınıf yok."}</p>
          ) : (
            <ActionForm action={assignCourseLessonAction.bind(null, id)} submitLabel="Ödev ver" className="flex flex-wrap items-end gap-3">
              <Field label="Sınıf">
                <select name="groupId" required className={inputClass}>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </Field>
              <Field label="Son tarih (isteğe bağlı)"><input name="dueDate" type="date" className={inputClass} /></Field>
              <Field label="Son saat"><input name="dueTime" type="time" defaultValue="23:59" className={inputClass} /></Field>
            </ActionForm>
          )}
          <Link href={`/kutuphane/${id}`} className={`${secondaryButtonClass} mt-3 inline-block`}>👁 Öğrenci gözüyle önizle</Link>
        </Section>
      )}

      <section id="editor" className="mt-6 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800">
        <h2 className="mb-3 font-semibold">{editing ? `Bölümü düzenle: ${editing.title}` : "Bölüm ekle"}</h2>
        <StepEditor
          key={editing?.id ?? "new"}
          courseLessonId={id}
          initial={editing ? { id: editing.id, type: editing.type, title: editing.title, text: editing.text, fen: editing.fen, moves: editing.moves, data: editing.data } : undefined}
          onCancelHref={editing ? self : undefined}
        />
        {/* 20.2 Anlatım bölümüne eğitmenin ses kaydı */}
        {editing?.type === StepType.EXPLAIN && (
          <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <h3 className="mb-1 font-semibold">🎙 Ses kaydı</h3>
            <p className="mb-3 text-sm text-zinc-500">Bölümü kendi sesinle anlat: kayıt sırasında hamleleri sen ilerletirsin, öğrenci dinlerken tahta sesinle birlikte ilerler.</p>
            <AudioRecorder
              key={editing.audioMarks}
              startFen={editing.fen}
              moves={parseMoves(editing.moves)}
              texts={[editing.text]}
              color={editing.fen.split(" ")[1] === "b" ? "b" : "w"}
              hasAudio={!!editing.audioName}
              onSave={saveStepAudioAction.bind(null, editing.id)}
              onDelete={deleteStepAudioAction.bind(null, editing.id)}
            />
          </div>
        )}
      </section>

      <Section title="Dersi düzenle">
        <ActionForm action={saveCourseLessonAction.bind(null, lesson.course.id, id)} submitLabel="Kaydet">
          <Field label="Ders adı"><input name="title" required maxLength={200} defaultValue={lesson.title} className={inputClass} /></Field>
          <Field label="Hedef (öğrenci derste görür)"><input name="description" maxLength={2000} defaultValue={lesson.description ?? ""} className={inputClass} /></Field>
        </ActionForm>
        <ActionForm action={deleteCourseLessonAction.bind(null, id)} submitLabel="Dersi sil" confirmText="Ders tüm bölümleriyle silinsin mi?" className="mt-4 flex" buttonClassName={dangerButtonClass} />
      </Section>
    </>
  );
}
