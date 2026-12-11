import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getClubDb, getViewer } from "@/lib/auth";
import { AssignmentType, Role } from "@/lib/constants";
import { assignmentStudents, canManageAssignment, findAssignment } from "@/lib/assignments";
import { formatDate, formatTime } from "@/lib/time";
import { ActionForm } from "../../action-form";
import { Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, secondaryButtonClass } from "../../ui";
import { deleteAssignmentAction, gradeAction, submitAssignmentAction } from "../actions";
import { StaffPuzzleSet, StudentPuzzleSet } from "./puzzle-set";
import { LearnSet } from "./learn-set";
import { CourseSet } from "./course-set";
import { ExamPlayer } from "./exam-player";
import { ExamResults } from "./exam-results";
import { examQuestionCount, examStarted, examState } from "@/lib/exams";

export const metadata: Metadata = { title: "Ödev — Kare64" };
type Params = Promise<{ id: string }>;
type Search = Promise<{ tema?: string }>;

export default function AssignmentPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Assignment params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Assignment({ params, searchParams }: { params: Params; searchParams: Search }) {
  const v = await getViewer();
  const { id } = await params;
  const sp = await searchParams;
  const a = await findAssignment(v, id); // görünürlük kontrolü dahil
  if (!a) notFound();
  const db = await getClubDb();
  const manage = canManageAssignment(v, a);
  const late = (d: Date) => !!a.dueAt && d > a.dueAt;
  const when = (d: Date) => `${formatDate(d, v.tz, false)} ${formatTime(d, v.tz)}`;

  return (
    <>
      <PageTitle
        title={a.title}
        back={["/odevler", "Ödevler"]}
        sub={[
          a.group?.name ?? "Tüm kulüp",
          a.dueAt ? `Son: ${when(a.dueAt)}` : "Son tarih yok",
          a.type === AssignmentType.EXAM ? `Sınav · ${a.timeLimitMin} dk` : a.maxScore !== null ? `${a.maxScore} puan` : "puansız",
          `Veren: ${a.createdBy.name}`,
        ].join(" · ")}
        action={manage && a.type === AssignmentType.PUZZLES ? <Link href={`/sunum?odev=${a.id}`} className={secondaryButtonClass}>📺 Sınıfta göster</Link> : undefined}
      />
      {(a.description || a.fileUrl) && (
        <Section>
          {a.description && <p className="whitespace-pre-wrap text-sm leading-relaxed">{a.description}</p>}
          {a.fileUrl && <a href={a.fileUrl} className={`${secondaryButtonClass} mt-3 inline-block`}>Ek dosyayı indir</a>}
        </Section>
      )}

      {a.type === AssignmentType.LEARN && <LearnSet clubId={v.clubId} a={a} userId={v.userId} staff={manage} />}
      {a.type === AssignmentType.COURSE && (v.role === Role.STUDENT || manage) && <CourseSet clubId={v.clubId} a={a} userId={v.userId} staff={manage} />}
      {v.role === Role.STUDENT && a.type === AssignmentType.EXAM && <StudentExam />}
      {v.role === Role.STUDENT && a.type !== AssignmentType.PUZZLES && a.type !== AssignmentType.LEARN && a.type !== AssignmentType.COURSE && a.type !== AssignmentType.EXAM && <StudentPart id={a.id} userId={v.userId} late={late} when={when} maxScore={a.maxScore} />}
      {v.role === Role.STUDENT && a.type === AssignmentType.PUZZLES && <StudentPuzzleSet clubId={v.clubId} a={a} userId={v.userId} />}

      {manage && (
        <>
          {a.type === AssignmentType.EXAM ? (
            <StaffExam />
          ) : a.type === AssignmentType.LEARN || a.type === AssignmentType.COURSE ? null : a.type === AssignmentType.PUZZLES ? (
            <StaffPuzzleSet clubId={v.clubId} a={a} theme={sp.tema} />
          ) : (
            <StaffTable assignment={a} when={when} late={late} />
          )}
          <Section title="Ödevi sil" hint="Ödev ve tüm teslimleri silinir.">
            <ActionForm action={deleteAssignmentAction.bind(null, a.id)} submitLabel="Ödevi sil" buttonClassName={dangerButtonClass} confirmText="Ödev ve tüm teslimler silinsin mi?" />
          </Section>
        </>
      )}
    </>
  );

  // ── 21.3 Sınav: öğrenci ekranı / eğitmen sonuç tablosu + soru seçimi
  async function StudentExam() {
    const state = await examState(v, a!.id);
    return state ? <ExamPlayer assignmentId={a!.id} initial={state} /> : null;
  }
  async function StaffExam() {
    const [total, locked] = await Promise.all([examQuestionCount(a!.id), examStarted(v.clubId, a!.id)]);
    return (
      <>
        <ExamResults clubId={v.clubId} a={a!} total={total} />
        <StaffPuzzleSet clubId={v.clubId} a={a!} theme={sp.tema} exam locked={locked} />
      </>
    );
  }

  // ── Öğrenci: kendi teslimi + teslim formu
  async function StudentPart({ id, userId, maxScore }: { id: string; userId: string; late: (d: Date) => boolean; when: (d: Date) => string; maxScore: number | null }) {
    const sub = await db.submission.findFirst({ where: { assignmentId: id, studentId: userId } });
    return (
      <>
        {sub && (
          <Section title="Teslimin" hint={`${when(sub.submittedAt)}${late(sub.submittedAt) ? " · geç teslim" : ""}`}>
            {sub.content && <p className="whitespace-pre-wrap text-sm">{sub.content}</p>}
            {sub.pgn && <pre className="mt-2 overflow-auto rounded-lg bg-zinc-50 p-3 text-xs dark:bg-zinc-900">{sub.pgn}</pre>}
            {sub.fileUrl && <a href={sub.fileUrl} className={`${secondaryButtonClass} mt-2 inline-block`}>Gönderdiğin dosya</a>}
            {sub.gradedAt && (
              <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm dark:bg-green-950/40">
                <p className="font-medium">{maxScore !== null ? `Puan: ${sub.score}/${maxScore}` : "Değerlendirildi"}</p>
                {sub.feedback && <p className="mt-1 whitespace-pre-wrap">{sub.feedback}</p>}
              </div>
            )}
          </Section>
        )}
        {!sub?.gradedAt && (
          <Section title={sub ? "Teslimi güncelle" : "Teslim et"} hint="Metin, PGN veya dosyadan en az birini gönder. Puanlanana kadar güncelleyebilirsin.">
            <ActionForm action={submitAssignmentAction.bind(null, id)} submitLabel={sub ? "Güncelle" : "Teslim et"} resetOnSuccess>
              <Field label="Cevabın"><textarea name="content" rows={4} defaultValue={sub?.content ?? ""} className={inputClass} /></Field>
              <Field label="PGN (isteğe bağlı)"><textarea name="pgn" rows={3} defaultValue={sub?.pgn ?? ""} className={`${inputClass} font-mono`} /></Field>
              <Field label="Dosya (isteğe bağlı)" hint="PDF, PNG, JPG, PGN, TXT · 8 MB">
                <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.pgn,.txt" className="text-sm" />
              </Field>
            </ActionForm>
          </Section>
        )}
      </>
    );
  }

  // ── 6.3 Eğitmen: teslim durumu tablosu + puanlama
  async function StaffTable({ assignment }: { assignment: NonNullable<typeof a>; when: (d: Date) => string; late: (d: Date) => boolean }) {
    const [students, subs] = await Promise.all([
      assignmentStudents(v.clubId, assignment.groupId),
      db.submission.findMany({ where: { assignmentId: assignment.id }, include: { student: { select: { name: true } } } }),
    ]);
    const byStudent = new Map(subs.map((s) => [s.studentId, s]));
    const missing = students.filter((s) => !byStudent.has(s.user.id));

    return (
      <Section title={`Teslimler (${subs.length}/${students.length})`}>
        {missing.length > 0 && (
          <p className="mb-4 text-sm">
            <span className="font-medium text-amber-700 dark:text-amber-400">Teslim etmeyenler: </span>
            {missing.map((s) => s.user.name).join(", ")}
          </p>
        )}
        <div className="flex flex-col gap-3">
          {subs.map((s) => (
            <div key={s.id} className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{s.student.name}</p>
                <p className="text-xs text-zinc-500">
                  {when(s.submittedAt)}
                  {late(s.submittedAt) && <span className="ml-1 text-red-600 dark:text-red-400">· geç</span>}
                  {s.gradedAt && <span className="ml-1 text-green-700 dark:text-green-400">· değerlendirildi</span>}
                </p>
              </div>
              {s.content && <p className="mt-2 whitespace-pre-wrap text-sm">{s.content}</p>}
              {s.pgn && <pre className="mt-2 max-h-48 overflow-auto rounded bg-zinc-50 p-2 text-xs dark:bg-zinc-900">{s.pgn}</pre>}
              {s.fileUrl && <a href={s.fileUrl} className={`${secondaryButtonClass} mt-2 inline-block`}>Dosyayı aç</a>}
              <ActionForm action={gradeAction.bind(null, s.id)} submitLabel={s.gradedAt ? "Güncelle" : "Değerlendir"} className="mt-3 flex flex-wrap items-end gap-3" buttonClassName={secondaryButtonClass}>
                {assignment.maxScore !== null && (
                  <Field label={`Puan (0-${assignment.maxScore})`}>
                    <input name="score" type="number" min={0} max={assignment.maxScore} defaultValue={s.score ?? ""} className={`${inputClass} w-28`} />
                  </Field>
                )}
                <div className="min-w-60 flex-1">
                  <Field label="Geri bildirim"><input name="feedback" defaultValue={s.feedback ?? ""} className={inputClass} /></Field>
                </div>
              </ActionForm>
            </div>
          ))}
        </div>
      </Section>
    );
  }
}
