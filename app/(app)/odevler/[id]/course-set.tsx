// 18.1 Müfredat dersi ödevi: öğrenci ilerlemesini ve "devam et"i, eğitmen öğrencilerin durumunu görür
import Link from "next/link";
import { assignmentStudents } from "@/lib/assignments";
import { courseProgress } from "@/lib/course-assignments";
import { StepType } from "@/lib/constants";
import { Section } from "../../ui";

type A = { id: string; groupId: string | null; courseLessonId: string | null };

export async function CourseSet({ clubId, a, userId, staff }: { clubId: string; a: A; userId: string; staff: boolean }) {
  if (!a.courseLessonId) return <Section><p className="text-sm text-zinc-500">Bu ödevin dersi müfredattan silinmiş.</p></Section>;
  const students = staff ? await assignmentStudents(clubId, a.groupId) : [];
  const p = await courseProgress(clubId, a.courseLessonId, staff ? students.map((s) => s.user.id) : [userId]);
  if (!p) return null;
  const total = p.steps.length;

  if (!staff) {
    const mine = p.doneBy.get(userId) ?? new Set<string>();
    const n = p.steps.filter((s) => mine.has(s.id)).length;
    return (
      <Section title="Ders" hint={`${n}/${total} bölüm tamamlandı`}>
        <div className="mb-4 h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full rounded-full bg-brand" style={{ width: `${total ? (n / total) * 100 : 0}%` }} /></div>
        <ol className="mb-4 grid gap-1.5 text-sm sm:grid-cols-2">
          {p.steps.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${mine.has(s.id) ? "bg-brand text-white" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"}`}>{mine.has(s.id) ? "✓" : i + 1}</span>
              <span className="truncate">{s.type === StepType.QUIZ ? "🎯 " : "📖 "}{s.title}</span>
            </li>
          ))}
        </ol>
        <Link href={`/odevler/${a.id}/ders`} className="inline-block rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:brightness-110">
          {n === 0 ? "▶ Derse başla" : n >= total ? "Dersi tekrar et" : "▶ Kaldığın yerden devam et"}
        </Link>
      </Section>
    );
  }

  const complete = students.filter((s) => (p.doneBy.get(s.user.id)?.size ?? 0) >= total).length;
  return (
    <Section title={`Öğrenci ilerlemesi (${complete}/${students.length} bitirdi)`} hint={`${total} bölüm`}>
      <div className="mb-3 flex flex-wrap gap-2">
        <Link href={`/mufredat/ders/${a.courseLessonId}/onizle`} className="text-sm text-brand hover:underline">👁 Öğrenci gözüyle önizle</Link>
        <span className="text-zinc-300">·</span>
        <Link href={`/mufredat/ders/${a.courseLessonId}`} className="text-sm text-brand hover:underline">Dersi düzenle</Link>
      </div>
      <ul className="flex flex-col gap-1.5 text-sm">
        {students.map((s) => {
          const n = p.steps.filter((st) => p.doneBy.get(s.user.id)?.has(st.id)).length;
          return (
            <li key={s.user.id} className="flex items-center gap-3">
              <span className="w-40 shrink-0 truncate">{s.user.name}</span>
              <div className="h-2 flex-1 rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full rounded-full bg-brand" style={{ width: `${total ? (n / total) * 100 : 0}%` }} /></div>
              <span className={`w-12 shrink-0 text-right tabular-nums ${n >= total ? "font-semibold text-green-700 dark:text-green-400" : "text-zinc-500"}`}>{n}/{total}</span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
