import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role, StarReason, StarReasonLabel } from "@/lib/constants";
import { isPeriod } from "@/lib/payments";
import { currentPeriod, getHonor, monthlyStarCounts, periodLabel, periodRange, rank, shiftPeriod, type Actor } from "@/lib/stars";
import { formatDate, toDateKey } from "@/lib/time";
import { ActionForm } from "../action-form";
import { Field, Loading, PageTitle, Section, inputClass, primaryButtonClass, secondaryButtonClass } from "../ui";
import { clearHonorAction, giveStarAction, setHonorAction, undoStarAction } from "./actions";

export const metadata: Metadata = { title: "Yıldızlar — Kare64" };
type Search = Promise<{ ay?: string; sinif?: string }>;
type Viewer = Actor & { name: string };

// 16.3 Motivasyon: eğitmen yıldız verir, aylık sıralama, ayın öğrencisi (yönetici seçer)
export default function StarsPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Stars searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Stars({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const { ay, sinif } = await searchParams;
  const now = currentPeriod(v.tz);
  const period = ay && isPeriod(ay) ? ay : now;
  const q = (p: string) => `/yildizlar?ay=${p}${sinif ? `&sinif=${sinif}` : ""}`;
  const honor = await getHonor(v.clubId, period);

  return (
    <>
      <PageTitle
        title="Yıldızlar"
        sub={periodLabel(period)}
        action={
          <div className="flex gap-2">
            <Link href={q(shiftPeriod(period, -1))} className={secondaryButtonClass}>← Önceki ay</Link>
            {period !== now && <Link href={q(shiftPeriod(period, 1))} className={secondaryButtonClass}>Sonraki ay →</Link>}
          </div>
        }
      />
      {honor && (
        <div className="mb-6 flex items-center gap-4 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          <span className="text-4xl" aria-hidden>🏅</span>
          <span>
            <span className="block text-xs font-medium uppercase tracking-wide text-amber-700 dark:text-amber-400">Ayın öğrencisi · {periodLabel(period)}</span>
            <span className="block text-xl font-semibold">{honor.student.name}</span>
            {honor.note && <span className="block text-sm text-zinc-600 dark:text-zinc-400">{honor.note}</span>}
          </span>
        </div>
      )}
      {(v.role === Role.ADMIN || v.role === Role.COACH) && <StaffView v={v} period={period} isCurrent={period === now} sinif={sinif} hasHonor={!!honor} />}
      {v.role === Role.STUDENT && <StudentView v={v} period={period} />}
      {v.role === Role.PARENT && <ParentView v={v} period={period} />}
    </>
  );
}

// ── Eğitmen / yönetici ─────────────────────────────
async function StaffView({ v, period, isCurrent, sinif, hasHonor }: { v: Viewer; period: string; isCurrent: boolean; sinif?: string; hasHonor: boolean }) {
  const db = await getClubDb();
  const isAdmin = v.role === Role.ADMIN;
  const [groups, activeStudents] = await Promise.all([
    db.group.findMany({
      where: isAdmin ? {} : { coachId: v.userId },
      select: { id: true, name: true, members: { select: { userId: true } } },
      orderBy: { name: "asc" },
    }),
    db.clubMember.findMany({
      where: { role: Role.STUDENT, isActive: true },
      select: { user: { select: { id: true, name: true } } },
    }),
  ]);
  // Yönetici varsayılan "Tüm kulüp"; eğitmen ilk sınıfı görür
  const selected = groups.find((g) => g.id === sinif) ?? (isAdmin ? null : groups[0] ?? null);
  if (!isAdmin && !selected) return <p className="text-sm text-zinc-500">Henüz sınıfın yok; yıldız vermek için bir sınıfa eğitmen olarak atanman gerekir.</p>;

  const inClass = selected ? new Set(selected.members.map((m) => m.userId)) : null;
  const students = activeStudents.map((m) => m.user).filter((u) => !inClass || inClass.has(u.id));
  const ids = students.map((s) => s.id);
  const [counts, recent] = await Promise.all([
    monthlyStarCounts(v.clubId, period, v.tz, ids),
    db.starAward.findMany({
      where: { createdAt: periodRange(period, v.tz), studentId: { in: ids } },
      select: { id: true, reason: true, note: true, createdAt: true, givenById: true, student: { select: { name: true } }, givenBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);
  const ranked = rank(students.map((s) => ({ id: s.id, name: s.name, stars: counts.get(s.id) ?? 0 })));
  const today = toDateKey(new Date(), v.tz);
  const tab = (id: string | null, label: string) => (
    <Link
      key={id ?? "all"}
      href={`/yildizlar?ay=${period}${id ? `&sinif=${id}` : ""}`}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium ${(selected?.id ?? null) === id ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"}`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {isAdmin && tab(null, "Tüm kulüp")}
        {groups.map((g) => tab(g.id, g.name))}
      </div>

      <Section title="Sıralama" hint={isCurrent ? "Öğrencinin yanındaki ⭐ Ver ile sebep seçip yıldız ver." : "Geçmiş ay: sadece görüntüleme."}>
        {ranked.length === 0 ? (
          <p className="text-sm text-zinc-500">Bu sınıfta öğrenci yok.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {ranked.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-2">
                <span className="w-6 text-right text-sm tabular-nums text-zinc-500">{r.stars > 0 ? r.rank : "–"}</span>
                <span className="min-w-0 flex-1 font-medium">{r.name}</span>
                <span className="tabular-nums text-amber-600 dark:text-amber-400">⭐ {r.stars}</span>
                {isCurrent && (
                  <details className="w-full sm:w-auto">
                    <summary className={`${secondaryButtonClass} cursor-pointer list-none text-center`}>⭐ Ver</summary>
                    <ActionForm action={giveStarAction.bind(null, r.id)} submitLabel="Yıldız ver" pendingLabel="Veriliyor…" resetOnSuccess className="mt-2 flex flex-wrap items-end gap-2" buttonClassName={primaryButtonClass}>
                      <Field label="Sebep">
                        <select name="reason" defaultValue={StarReason.ATTENDANCE} className={inputClass}>
                          {Object.values(StarReason).map((x) => <option key={x} value={x}>{StarReasonLabel[x]}</option>)}
                        </select>
                      </Field>
                      <Field label="Not (isteğe bağlı)">
                        <input name="note" maxLength={200} placeholder="Ör. Fil fedasını buldu" className={`${inputClass} w-56`} />
                      </Field>
                    </ActionForm>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {isAdmin && !selected && ranked.length > 0 && (
        <Section title="Ayın öğrencisi" hint={`${periodLabel(period)} için seç. Liste yıldız sırasına göre; istediğin öğrenciyi seçebilirsin. Seçilen öğrenci tüm kulübe panelde gösterilir.`}>
          <ActionForm action={setHonorAction.bind(null, period)} submitLabel={hasHonor ? "Değiştir" : "Seç"} className="flex flex-wrap items-end gap-2">
            <Field label="Öğrenci">
              <select name="studentId" className={inputClass}>
                {ranked.map((r) => <option key={r.id} value={r.id}>{r.name} (⭐ {r.stars})</option>)}
              </select>
            </Field>
            <Field label="Not (isteğe bağlı)">
              <input name="note" maxLength={300} placeholder="Ör. Bu ay her derse geldi" className={`${inputClass} w-64`} />
            </Field>
          </ActionForm>
          {hasHonor && (
            <ActionForm action={clearHonorAction.bind(null, period)} submitLabel="Seçimi kaldır" confirmText="Ayın öğrencisi seçimi kaldırılsın mı?" className="mt-3 flex" buttonClassName={secondaryButtonClass} />
          )}
        </Section>
      )}
      {isAdmin && selected && <p className="mt-3 text-sm text-zinc-500">Ayın öğrencisini “Tüm kulüp” sekmesinden seçebilirsin.</p>}

      <Section title="Bu ayın yıldızları" hint="Yanlışlıkla verdiğin yıldızı aynı gün içinde geri alabilirsin.">
        {recent.length === 0 ? (
          <p className="text-sm text-zinc-500">Henüz yıldız verilmedi.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {recent.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  ⭐ <span className="font-medium">{s.student.name}</span> · {StarReasonLabel[s.reason as StarReason] ?? s.reason}
                  {s.note && <span className="text-zinc-500"> — {s.note}</span>}
                  <span className="block text-xs text-zinc-500">{s.givenBy.name} · {formatDate(s.createdAt, v.tz, false)}</span>
                </span>
                {s.givenById === v.userId && toDateKey(s.createdAt, v.tz) === today && (
                  <ActionForm action={undoStarAction.bind(null, s.id)} submitLabel="Geri al" pendingLabel="…" className="flex" buttonClassName={secondaryButtonClass} />
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

// ── Öğrenci: kendi yıldızları + kendi sınıflarının sıralaması ──
async function StudentView({ v, period }: { v: Viewer; period: string }) {
  const db = await getClubDb();
  const [mine, groups] = await Promise.all([
    db.starAward.findMany({
      where: { studentId: v.userId, createdAt: periodRange(period, v.tz) },
      select: { id: true, reason: true, note: true, createdAt: true, givenBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    // Kural 1: GroupMember'a bu kulübün sınıfı üzerinden eriş
    db.group.findMany({
      where: { members: { some: { userId: v.userId } } },
      select: { id: true, name: true, members: { select: { user: { select: { id: true, name: true } } } } },
      orderBy: { name: "asc" },
    }),
  ]);
  const counts = await monthlyStarCounts(v.clubId, period, v.tz, [...new Set(groups.flatMap((g) => g.members.map((m) => m.user.id)))]);

  return (
    <>
      <div className="rounded-xl border border-zinc-200 p-5 text-center dark:border-zinc-800">
        <p className="text-5xl font-semibold tabular-nums">⭐ {mine.length}</p>
        <p className="mt-1 text-sm text-zinc-500">Bu ay kazandığın yıldız</p>
      </div>
      <StarList stars={mine} tz={v.tz} empty="Bu ay henüz yıldız kazanmadın. Derslere katıl, ödevlerini yap!" />
      {groups.map((g) => (
        <ClassRanking key={g.id} name={g.name} me={v.userId} rows={g.members.map((m) => ({ id: m.user.id, name: m.user.name, stars: counts.get(m.user.id) ?? 0 }))} />
      ))}
    </>
  );
}

// Sınıf sıralaması: ilk 10 + (dışındaysa) kendisi. Sebepler gösterilmez (sadece sayılar).
function ClassRanking({ name, me, rows }: { name: string; me: string; rows: { id: string; name: string; stars: number }[] }) {
  const ranked = rank(rows).filter((r) => r.stars > 0);
  const shown = ranked.filter((r, i) => i < 10 || r.id === me);
  return (
    <Section title={`${name} · sıralama`}>
      {shown.length === 0 ? (
        <p className="text-sm text-zinc-500">Bu ay sınıfta henüz yıldız yok.</p>
      ) : (
        <ol className="flex flex-col gap-1 text-sm">
          {shown.map((r) => (
            <li key={r.id} className={`flex justify-between rounded-md px-2 py-1 ${r.id === me ? "bg-amber-50 font-semibold dark:bg-amber-950/40" : ""}`}>
              <span><span className="inline-block w-6 tabular-nums text-zinc-500">{r.rank}.</span>{r.name}</span>
              <span className="tabular-nums">⭐ {r.stars}</span>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

// ── Veli: çocuklarının yıldızları ve sebepleri ──
async function ParentView({ v, period }: { v: Viewer; period: string }) {
  const db = await getClubDb();
  const children = await db.clubMember.findMany({
    where: { role: Role.STUDENT, user: { parentLinks: { some: { parentId: v.userId } } } },
    select: { user: { select: { id: true, name: true } } },
  });
  if (children.length === 0) return <p className="text-sm text-zinc-500">Bu kulüpte bağlı öğrenci yok.</p>;
  const stars = await db.starAward.findMany({
    where: { studentId: { in: children.map((c) => c.user.id) }, createdAt: periodRange(period, v.tz) },
    select: { id: true, studentId: true, reason: true, note: true, createdAt: true, givenBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      {children.map(({ user }) => {
        const own = stars.filter((s) => s.studentId === user.id);
        return (
          <Section key={user.id} title={`${user.name} · ⭐ ${own.length}`}>
            <StarList stars={own} tz={v.tz} empty="Bu ay henüz yıldız yok." bare />
          </Section>
        );
      })}
    </>
  );
}

function StarList({ stars, tz, empty, bare }: { stars: { id: string; reason: string; note: string | null; createdAt: Date; givenBy: { name: string } }[]; tz: string; empty: string; bare?: boolean }) {
  const body = stars.length === 0 ? (
    <p className="text-sm text-zinc-500">{empty}</p>
  ) : (
    <ul className="flex flex-col gap-2 text-sm">
      {stars.map((s) => (
        <li key={s.id}>
          ⭐ <span className="font-medium">{StarReasonLabel[s.reason as StarReason] ?? s.reason}</span>
          {s.note && <span className="text-zinc-600 dark:text-zinc-400"> — {s.note}</span>}
          <span className="block text-xs text-zinc-500">{s.givenBy.name} · {formatDate(s.createdAt, tz, false)}</span>
        </li>
      ))}
    </ul>
  );
  return bare ? body : <Section title="Yıldızlarım">{body}</Section>;
}
