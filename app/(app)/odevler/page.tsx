import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { AssignmentType, Role } from "@/lib/constants";
import { assignmentWhere } from "@/lib/assignments";
import { formatDate, formatTime, toDateKey } from "@/lib/time";
import { ActionForm } from "../action-form";
import { Empty, Field, Loading, PageTitle, Section, inputClass, secondaryButtonClass } from "../ui";
import { createAssignmentAction } from "./actions";

export const metadata: Metadata = { title: "Ödevler — Kare64" };

export default function AssignmentsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Assignments />
      </Suspense>
    </div>
  );
}

async function Assignments() {
  const v = await getViewer();
  const db = await getClubDb();
  const isStaff = v.role === Role.ADMIN || v.role === Role.COACH;
  const isStudent = v.role === Role.STUDENT;
  const now = new Date();

  const [items, groups] = await Promise.all([
    db.assignment.findMany({
      where: await assignmentWhere(v),
      select: {
        id: true, title: true, type: true, dueAt: true, maxScore: true,
        group: { select: { name: true, _count: { select: { members: true } } } },
        _count: { select: { submissions: true } },
        submissions: isStudent
          ? { where: { studentId: v.userId }, select: { submittedAt: true, score: true, gradedAt: true } }
          : false,
      },
      orderBy: [{ dueAt: "desc" }, { createdAt: "desc" }],
      take: 200,
    }),
    isStaff
      ? db.group.findMany({ where: { isActive: true, ...(v.role === Role.ADMIN ? {} : { coachId: v.userId }) }, select: { id: true, name: true }, orderBy: { name: "asc" } })
      : [],
  ]);

  const status = (a: (typeof items)[number]) => {
    const s = isStudent ? a.submissions?.[0] : undefined;
    if (s?.gradedAt) return [a.maxScore !== null ? `Puan: ${s.score}/${a.maxScore}` : "Değerlendirildi", "text-green-700 dark:text-green-400"];
    if (s) return ["Teslim edildi", "text-zinc-600 dark:text-zinc-400"];
    if (a.dueAt && a.dueAt < now) return ["Süresi geçti", "text-red-600 dark:text-red-400"];
    return ["Bekliyor", "text-amber-600 dark:text-amber-400"];
  };

  return (
    <>
      <PageTitle title={isStudent ? "Ödevlerim" : "Ödevler"} action={isStaff && groups.length > 0 ? <Link href="/odevler/takip" className={secondaryButtonClass}>📊 Takip tablosu</Link> : undefined} />
      {items.length === 0 ? (
        <Empty>Ödev yok.</Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((a) => {
            const [label, cls] = isStudent ? status(a) : [`${a._count.submissions}/${a.group?._count.members ?? "—"} teslim`, "text-zinc-500"];
            return (
              <li key={a.id}>
                <Link href={`/odevler/${a.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 transition hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-300">
                  <span>
                    <span className="font-medium">{a.title}</span>
                    {a.type === AssignmentType.PUZZLES && <span className="ml-2 rounded bg-zinc-100 px-1.5 py-0.5 text-xs dark:bg-zinc-800">Bulmaca</span>}
                    {a.type === AssignmentType.EXAM && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">Sınav</span>}
                    {a.type === AssignmentType.COURSE && <span className="ml-2 rounded bg-brand/10 px-1.5 py-0.5 text-xs text-brand">📚 Ders</span>}
                    <span className="block text-sm text-zinc-500">
                      {a.group?.name ?? "Tüm kulüp"}
                      {a.dueAt ? ` · Son: ${formatDate(a.dueAt, v.tz, false)} ${formatTime(a.dueAt, v.tz)}` : ""}
                      {a.maxScore !== null ? ` · ${a.maxScore} puan` : " · puansız"}
                    </span>
                  </span>
                  <span className={`text-sm font-medium ${cls}`}>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {isStaff && (v.role === Role.ADMIN || groups.length > 0) && (
        <Section title="Yeni ödev">
          <ActionForm action={createAssignmentAction} submitLabel="Ödev oluştur" className="grid gap-4 sm:grid-cols-2">
            <Field label="Başlık"><input name="title" required maxLength={300} className={inputClass} /></Field>
            <Field label="Sınıf">
              <select name="groupId" defaultValue={v.role === Role.ADMIN ? "" : groups[0]?.id} className={inputClass}>
                {v.role === Role.ADMIN && <option value="">Tüm kulüp</option>}
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Açıklama"><textarea name="description" rows={3} className={inputClass} /></Field>
            </div>
            <Field label="Tür" hint="Müfredat dersi vermek için: Müfredat → ders → Ödev olarak ver">
              <select name="type" defaultValue={AssignmentType.HOMEWORK} className={inputClass}>
                <option value={AssignmentType.HOMEWORK}>Ödev</option>
                <option value={AssignmentType.TASK}>Görev</option>
                <option value={AssignmentType.PUZZLES}>Bulmaca seti (bulmacaları sonra eklersin)</option>
                <option value={AssignmentType.EXAM}>Sınav · süreli bulmaca testi (soruları sonra eklersin)</option>
              </select>
            </Field>
            <Field label="Sınav süresi (dakika)" hint="Sadece sınav türünde: öğrenci başlayınca geri sayım başlar, tek hak">
              <input name="timeLimit" type="number" min={1} max={180} defaultValue={20} className={inputClass} />
            </Field>
            <Field label="En yüksek puan" hint="Boş bırakırsan puansız olur · sınavda puan = doğru soru sayısı">
              <input name="maxScore" type="number" min={1} max={1000} className={inputClass} />
            </Field>
            <Field label="Son tarih (isteğe bağlı)"><input name="dueDate" type="date" min={toDateKey(now, v.tz)} className={inputClass} /></Field>
            <Field label="Son saat"><input name="dueTime" type="time" defaultValue="23:59" className={inputClass} /></Field>
            <Field label="Ek dosya (isteğe bağlı)" hint="PDF, PNG, JPG, PGN, TXT · 8 MB">
              <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.pgn,.txt" className="text-sm" />
            </Field>
          </ActionForm>
        </Section>
      )}
    </>
  );
}
