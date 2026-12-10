import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { courseProgress } from "@/lib/course-assignments";
import { Loading } from "../../../../ui";
import { LessonPlayer } from "../../../lesson-player";

export const metadata: Metadata = { title: "Ders önizleme — Kare64" };
type Params = Promise<{ id: string }>;

// 18.1 Eğitmen dersi öğrenci gözüyle görür (ilerleme kaydı yok)
export default function CoursePreviewPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<Loading />}>
        <Preview params={params} />
      </Suspense>
    </div>
  );
}

async function Preview({ params }: { params: Params }) {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const { id } = await params;
  const p = await courseProgress(v.clubId, id, []); // course.clubId kontrolü içinde
  if (!p) notFound();
  if (p.steps.length === 0) return <p className="text-sm text-zinc-500">Bu derste bölüm yok.</p>;
  return <LessonPlayer title={p.lesson.title} goal={p.lesson.description} steps={p.steps} doneIds={[]} preview backHref={`/mufredat/ders/${id}`} />;
}
