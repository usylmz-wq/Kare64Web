import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { canViewStudent } from "@/lib/badges";
import { certificateReason, studentCertificates } from "@/lib/certificates";
import { formatDate } from "@/lib/time";
import { Loading, PageTitle } from "../ui";
import { StudentPicker } from "../karne/student-picker";

export const metadata: Metadata = { title: "Sertifikalar — Kare64" };
type Search = Promise<{ ogrenci?: string }>;

// 21.2 Sertifikalar: müfredatı bitiren / turnuvada ilk 3'e giren öğrencinin sertifikaları (otomatik)
export default function CertificatesPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Certificates searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Certificates({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const { ogrenci } = await searchParams;
  const studentId = ogrenci ?? (v.role === Role.STUDENT ? v.userId : null);
  if (!studentId) return <StudentPicker title="Sertifikalar" sub="Öğrenci seç" href={(id) => `/sertifikalar?ogrenci=${id}`} />;
  if (!(await canViewStudent(v, studentId))) return <p className="text-sm text-zinc-500">Öğrenci bulunamadı.</p>;

  const db = await getClubDb();
  const [member, list] = await Promise.all([
    db.clubMember.findFirst({ where: { userId: studentId }, select: { user: { select: { name: true } } } }),
    studentCertificates(v.clubId, studentId),
  ]);
  const own = studentId === v.userId;
  const q = own ? "" : `?ogrenci=${studentId}`;
  return (
    <>
      <PageTitle
        title={own ? "Sertifikalarım" : `Sertifikalar · ${member?.user.name ?? ""}`}
        sub="Bir müfredatın bütün derslerini bitirince ya da bir turnuvada ilk 3'e girince sertifika kazanılır."
        back={own ? undefined : ["/sertifikalar", "Öğrenci seç"]}
      />
      {list.length === 0 ? (
        <p className="text-sm text-zinc-500">Henüz sertifika yok.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((c) => (
            <li key={`${c.kind}-${c.id}`}>
              <Link
                href={`/sertifikalar/${c.kind}/${c.id}${q}`}
                className="flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-brand dark:border-zinc-800 dark:bg-zinc-900"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand/10 text-2xl">
                  {c.kind === "course" ? "🎓" : c.rank === 1 ? "🥇" : c.rank === 2 ? "🥈" : "🥉"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.title}</span>
                  <span className="block text-xs text-zinc-500">{certificateReason(c).short} · {formatDate(c.date, v.tz, false)}</span>
                </span>
                <span className="shrink-0 text-sm text-zinc-500">Aç →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
