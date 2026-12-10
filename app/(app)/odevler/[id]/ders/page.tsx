import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { AssignmentType, Role } from "@/lib/constants";
import { findAssignment } from "@/lib/assignments";
import { courseProgress } from "@/lib/course-assignments";
import { Loading } from "../../../ui";
import { LessonPlayer } from "../../../mufredat/lesson-player";
import { completeStepAction } from "../../actions";

export const metadata: Metadata = { title: "Ders — Kare64" };
type Params = Promise<{ id: string }>;

// 18.1 Öğrenci müfredat ödevini burada bölüm bölüm çalışır
export default function CourseHomeworkPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<Loading />}>
        <Player params={params} />
      </Suspense>
    </div>
  );
}

async function Player({ params }: { params: Params }) {
  const v = await getViewer([Role.ADMIN, Role.COACH, Role.STUDENT]);
  const { id } = await params;
  const a = await findAssignment(v, id); // görünürlük kontrolü (öğrenci: kendi sınıfının ödevi)
  if (!a || a.type !== AssignmentType.COURSE) notFound();
  if (!a.courseLessonId) return <p className="text-sm text-zinc-500">Bu ödevin dersi müfredattan silinmiş.</p>;
  // Eğitmen/yönetici bu adresi açarsa önizlemeye gider (kayıt yok)
  if (v.role !== Role.STUDENT) redirect(`/mufredat/ders/${a.courseLessonId}/onizle`);

  const p = await courseProgress(v.clubId, a.courseLessonId, [v.userId]);
  if (!p || p.steps.length === 0) return <p className="text-sm text-zinc-500">Bu derste bölüm yok.</p>;
  return (
    <LessonPlayer
      title={p.lesson.title}
      goal={p.lesson.description}
      steps={p.steps}
      doneIds={[...(p.doneBy.get(v.userId) ?? [])]}
      preview={false}
      backHref={`/odevler/${a.id}`}
      onComplete={completeStepAction.bind(null, a.id)}
    />
  );
}
