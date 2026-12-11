import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { ActionForm } from "../action-form";
import { Field, Loading, PageTitle, Section, inputClass } from "../ui";
import { moveCourseAction, saveCourseAction } from "./actions";
import { MoveButtons } from "./move-buttons";

export const metadata: Metadata = { title: "Müfredat — Kare64" };

// 16.5 Müfredat: kulübün ders içerikleri (müfredat → ders → adım). Eğitmen derste sunum modunda anlatır.
export default function CurriculumPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Müfredat" sub="Ders içeriklerini hazırla, derste 📺 Anlat ile akıllı tahtada göster." />
      <Suspense fallback={<Loading />}>
        <Courses />
      </Suspense>
    </div>
  );
}

async function Courses() {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const db = await getClubDb();
  const courses = await db.course.findMany({
    select: { id: true, title: true, description: true, _count: { select: { lessons: true, groups: true } } },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });

  return (
    <>
      {v.role === Role.ADMIN && courses.length > 0 && (
        <p className="mb-3 text-sm">
          <Link href="/mufredat/atama" className="font-medium text-brand hover:underline">📚 Müfredat atama →</Link>{" "}
          <span className="text-zinc-500">hangi sınıf hangi müfredatı işleyecek</span>
        </p>
      )}
      {courses.length === 0 ? (
        <p className="text-sm text-zinc-500">Henüz müfredat yok. Aşağıdan ilkini oluştur (ör. “Başlangıç 1”).</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {courses.map((c, i) => (
            <li key={c.id} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800">
              <MoveButtons up={i > 0 ? moveCourseAction.bind(null, c.id, -1) : null} down={i < courses.length - 1 ? moveCourseAction.bind(null, c.id, 1) : null} />
              <Link href={`/mufredat/${c.id}`} className="min-w-0 flex-1 hover:underline">
                <span className="block font-semibold">{c.title}</span>
                {c.description && <span className="block truncate text-sm text-zinc-500">{c.description}</span>}
              </Link>
              <span className="shrink-0 text-sm text-zinc-500">{c._count.lessons} ders{c._count.groups ? ` · ${c._count.groups} sınıf` : ""}</span>
            </li>
          ))}
        </ul>
      )}

      <Section title="Yeni müfredat">
        <ActionForm action={saveCourseAction.bind(null, null)} submitLabel="Oluştur" resetOnSuccess>
          <Field label="Ad"><input name="title" required maxLength={200} placeholder="Ör. Başlangıç 1" className={inputClass} /></Field>
          <Field label="Açıklama (isteğe bağlı)"><input name="description" maxLength={1000} placeholder="Ör. Taşların hareketi ve ilk matlar" className={inputClass} /></Field>
        </ActionForm>
      </Section>
    </>
  );
}
