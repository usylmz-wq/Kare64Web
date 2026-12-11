import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { Loading, PageTitle } from "../ui";

export const metadata: Metadata = { title: "Eğitim kütüphanesi — Kare64" };

// 20.1 Eğitim kütüphanesi: müfredatlara göz at (salt okunur). Düzenleme /mufredat'ta.
export default function LibraryPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Eğitim kütüphanesi" sub="Kulübün müfredatları: dersleri öğrenci gözüyle incele, derste anlat ya da ödev olarak ver." />
      <Suspense fallback={<Loading />}>
        <Courses />
      </Suspense>
    </div>
  );
}

const COLORS = ["bg-amber-500", "bg-sky-500", "bg-emerald-500", "bg-violet-500", "bg-rose-500", "bg-teal-500", "bg-orange-500", "bg-indigo-500"];

async function Courses() {
  await getViewer([Role.ADMIN, Role.COACH]);
  const db = await getClubDb();
  const courses = await db.course.findMany({
    select: {
      id: true, title: true, description: true,
      lessons: { select: { id: true, _count: { select: { steps: true } } }, orderBy: [{ order: "asc" }, { id: "asc" }] },
    },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });

  if (courses.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        Henüz müfredat yok. <Link href="/mufredat" className="underline">Müfredat</Link> sayfasından oluşturabilirsin.
      </p>
    );
  }
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((c, i) => {
          const steps = c.lessons.reduce((n, l) => n + l._count.steps, 0);
          const first = c.lessons.find((l) => l._count.steps > 0) ?? c.lessons[0]; // bölümü olan ilk ders
          const body = (
            <>
              <span className={`grid size-11 shrink-0 place-items-center rounded-lg text-lg font-bold text-white ${COLORS[i % COLORS.length]}`}>{i + 1}</span>
              <span className="min-w-0">
                <span className="block font-semibold">{c.title}</span>
                <span className="block text-sm text-zinc-500">{c.lessons.length} ders · {steps} bölüm</span>
                {c.description && <span className="mt-1 line-clamp-2 block text-xs text-zinc-500">{c.description}</span>}
              </span>
            </>
          );
          const cls = "flex h-full gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";
          return (
            <li key={c.id}>
              {first ? (
                <Link href={`/kutuphane/${first.id}`} className={`${cls} transition hover:-translate-y-0.5 hover:border-zinc-400 dark:hover:border-zinc-600`}>{body}</Link>
              ) : (
                <div className={`${cls} opacity-60`}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-sm text-zinc-500">
        İçerik eklemek ya da düzenlemek için <Link href="/mufredat" className="underline">Müfredat</Link> sayfasını kullan.
      </p>
    </>
  );
}
