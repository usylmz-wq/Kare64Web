// Öğrenci seçimi (karne, sertifikalar): eğitmen kendi sınıflarındaki, yönetici tüm, veli kendi çocuklarını görür
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { visibleGroupIds } from "@/lib/visibility";
import { PageTitle } from "../ui";

export async function StudentPicker({ title, sub, href }: { title: string; sub: string; href: (id: string) => string }) {
  const v = await getViewer();
  const db = await getClubDb();
  let students: { id: string; name: string; group: string | null }[] = [];
  if (v.role === Role.PARENT) {
    const kids = await db.clubMember.findMany({
      where: { role: Role.STUDENT, isActive: true, user: { parentLinks: { some: { parentId: v.userId } } } },
      select: { user: { select: { id: true, name: true } } },
    });
    students = kids.map((k) => ({ id: k.user.id, name: k.user.name, group: null }));
  } else if (v.role === Role.ADMIN || v.role === Role.COACH) {
    const ids = await visibleGroupIds(v.clubId, v.userId, v.role);
    const groups = await db.group.findMany({
      where: { id: { in: ids } },
      select: { name: true, members: { select: { user: { select: { id: true, name: true, isActive: true } } } } },
      orderBy: { name: "asc" },
    });
    const seen = new Set<string>();
    for (const g of groups) {
      for (const m of g.members) {
        if (!m.user.isActive || seen.has(m.user.id)) continue;
        seen.add(m.user.id);
        students.push({ id: m.user.id, name: m.user.name, group: g.name });
      }
    }
  }
  return (
    <>
      <PageTitle title={title} sub={sub} />
      {students.length === 0 ? (
        <p className="text-sm text-zinc-500">Gösterilecek öğrenci yok.</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {students.map((s) => (
            <li key={s.id}>
              <Link
                href={href(s.id)}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3 text-sm shadow-sm hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <span className="font-medium">{s.name}</span>
                {s.group && <span className="text-xs text-zinc-500">{s.group}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
