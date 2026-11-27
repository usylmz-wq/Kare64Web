// 13.4 Öğrenme yolu ödevi: öğrenci dünyadaki ilerlemesini, eğitmen öğrencilerin ilerlemesini görür
import Link from "next/link";
import { assignmentStudents } from "@/lib/assignments";
import { classProgress, getWorld } from "@/lib/learn/service";
import { Section } from "../../ui";

type A = { groupId: string | null; learnWorldId: string | null };

export async function LearnSet({ clubId, a, userId, staff }: { clubId: string; a: A; userId: string; staff: boolean }) {
  if (!a.learnWorldId) return null;
  const world = await getWorld(clubId, a.learnWorldId);
  if (!world) return null;
  const total = world.levels.length;
  const students = staff ? await assignmentStudents(clubId, a.groupId) : [{ user: { id: userId, name: "" } }];
  const { cell } = await classProgress(clubId, students.map((s) => s.user.id));

  if (!staff) {
    const c = cell.get(`${userId}:${world.id}`);
    return (
      <Section title={`${world.icon} ${world.title}`} hint={`${c?.done ?? 0}/${total} seviye tamamlandı · ⭐ ${c?.stars ?? 0}/${total * 3}`}>
        <Link href={`/ogren/${world.id}`} className="inline-block rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white">Dünyaya git →</Link>
      </Section>
    );
  }
  return (
    <Section title={`Öğrenci ilerlemesi · ${world.icon} ${world.title}`}>
      <ul className="flex flex-col gap-1 text-sm">
        {students.map((s) => {
          const c = cell.get(`${s.user.id}:${world.id}`);
          return (
            <li key={s.user.id} className="flex justify-between">
              <span>{s.user.name}</span>
              <span className={c && c.done === total ? "font-medium text-green-700 dark:text-green-400" : "text-zinc-500"}>{c?.done ?? 0}/{total} · ⭐{c?.stars ?? 0}</span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
