// 23.9 Canlı ders: öğretmenin sunum ekranındaki tahtayı canlı izle (öğrenci / personel)
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { mirrorAccess } from "@/lib/mirror";
import { Loading, PageTitle } from "../../ui";
import { MirrorView } from "./mirror-view";

export const metadata: Metadata = { title: "Canlı ders — Kare64" };
type Params = Promise<{ lessonId: string }>;

export default function LiveLessonPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="📡 Canlı ders" />
      <Suspense fallback={<Loading />}>
        <Guarded params={params} />
      </Suspense>
    </div>
  );
}

// Sayfa düzeyinde kontrol; asıl kontrol yine Socket.io sunucusunda (mirror:watch)
async function Guarded({ params }: { params: Params }) {
  const v = await getViewer();
  const { lessonId } = await params;
  const acc = await mirrorAccess(v, lessonId);
  if (!acc?.canWatch) notFound();
  return <MirrorView lessonId={acc.lesson.id} groupName={acc.lesson.group.name} />;
}
