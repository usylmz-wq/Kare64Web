// 7.5 Bulmaca seti ödevi: eğitmen bulmaca ekler/çıkarır, öğrenci çözer, ilerleme tablosu.
import Link from "next/link";
import { prisma } from "@/lib/tenant-db";
import { assignmentStudents } from "@/lib/assignments";
import { poolWhere, popularThemes, puzzleAssignmentProgress, themeLabel } from "@/lib/puzzles";
import { ActionForm } from "../../action-form";
import { Section, dangerButtonClass, inputClass, secondaryButtonClass } from "../../ui";
import { addAssignmentPuzzleAction, removeAssignmentPuzzleAction } from "../../bulmacalar/actions";

type A = { id: string; groupId: string | null; createdAt: Date };

const label = (p: { rating: number; themes: { theme: string }[] }) =>
  `Zorluk ${p.rating} · ${p.themes.slice(0, 3).map((t) => themeLabel(t.theme)).join(", ") || "—"}`;

export async function StudentPuzzleSet({ clubId, a, userId }: { clubId: string; a: A; userId: string }) {
  const { puzzles, solvedBy } = await puzzleAssignmentProgress(clubId, a.id, a.createdAt, [userId]);
  const mine = solvedBy.get(userId) ?? new Set();
  return (
    <Section title={`Bulmacalar (${mine.size}/${puzzles.length} çözüldü)`}>
      <ul className="flex flex-col gap-2">
        {puzzles.map((p, i) => (
          <li key={p.id}>
            <Link href={`/bulmacalar/${p.id}?odev=${a.id}`} className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-2.5 text-sm hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-300">
              <span>{i + 1}. {label(p)}</span>
              <span className={mine.has(p.id) ? "font-medium text-green-700 dark:text-green-400" : "text-zinc-500"}>{mine.has(p.id) ? "✓ Çözüldü" : "Çöz →"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// exam (21.3): ilerleme listesi yerine sınav sonuç tablosu gösterilir; locked → öğrenci girdi, sorular değişmez
export async function StaffPuzzleSet({ clubId, a, theme, exam, locked = false }: { clubId: string; a: A; theme?: string; exam?: boolean; locked?: boolean }) {
  const students = await assignmentStudents(clubId, a.groupId);
  const { puzzles, solvedBy } = await puzzleAssignmentProgress(clubId, a.id, a.createdAt, students.map((s) => s.user.id));
  const [themes, candidates] = await Promise.all([
    popularThemes(clubId),
    prisma.puzzle.findMany({
      where: {
        AND: [poolWhere(clubId), { id: { notIn: puzzles.map((p) => p.id) } }, theme ? { themes: { some: { theme } } } : {}],
      },
      select: { id: true, rating: true, clubId: true, themes: { select: { theme: true } } },
      orderBy: [{ clubId: "desc" }, { rating: "asc" }], // önce kulübün kendi bulmacaları
      take: 20,
    }),
  ]);

  return (
    <>
      {!exam && <Section title={`Öğrenci ilerlemesi (${puzzles.length} bulmaca)`}>
        <ul className="flex flex-col gap-1 text-sm">
          {students.map((s) => {
            const n = solvedBy.get(s.user.id)?.size ?? 0;
            return (
              <li key={s.user.id} className="flex justify-between">
                <span>{s.user.name}</span>
                <span className={n === puzzles.length && n > 0 ? "font-medium text-green-700 dark:text-green-400" : "text-zinc-500"}>{n}/{puzzles.length}</span>
              </li>
            );
          })}
        </ul>
      </Section>}

      <Section title={exam ? "Sınav soruları" : "Ödevdeki bulmacalar"} hint={locked ? "Sınava giren öğrenci var; sorular artık değiştirilemez." : exam ? "Sorular bu sırayla sorulur." : undefined}>
        {puzzles.length === 0 ? <p className="text-sm text-zinc-500">Henüz bulmaca eklenmedi.</p> : (
          <ul className="flex flex-col gap-2">
            {puzzles.map((p, i) => (
              <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <Link href={`/bulmacalar/${p.id}`} className="hover:underline">{i + 1}. {label(p)}</Link>
                {!locked && <ActionForm action={removeAssignmentPuzzleAction.bind(null, a.id, p.id)} submitLabel="Çıkar" className="flex" buttonClassName={dangerButtonClass} />}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {!locked && <Section title={exam ? "Soru ekle" : "Bulmaca ekle"}>
        <form method="get" className="mb-3 flex gap-2">
          <select name="tema" defaultValue={theme ?? ""} className={`${inputClass} w-56`}>
            <option value="">Tüm temalar</option>
            {themes.map((t) => <option key={t} value={t}>{themeLabel(t)}</option>)}
          </select>
          <button className={secondaryButtonClass}>Filtrele</button>
        </form>
        <ul className="flex flex-col gap-2">
          {candidates.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
              <span>{p.clubId ? "🏠 " : ""}{label(p)}</span>
              <ActionForm action={addAssignmentPuzzleAction.bind(null, a.id, p.id)} submitLabel="Ekle" className="flex" buttonClassName={secondaryButtonClass} />
            </li>
          ))}
        </ul>
      </Section>}
    </>
  );
}
