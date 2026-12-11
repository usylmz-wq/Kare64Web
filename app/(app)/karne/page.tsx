import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { prisma } from "@/lib/tenant-db";
import { Role } from "@/lib/constants";
import { canViewStudent } from "@/lib/badges";
import { brandColor } from "@/lib/brand";
import { currentTerm, isTermKey, recentTerms, reportCard, termLabel } from "@/lib/report-card";
import { formatDate, toDateKey } from "@/lib/time";
import { Loading, PageTitle } from "../ui";
import { ReportCardView } from "./report-card-view";
import { StudentPicker } from "./student-picker";
import { studentCertificates } from "@/lib/certificates";

export const metadata: Metadata = { title: "Gelişim karnesi — Kare64" };
type Search = Promise<{ ogrenci?: string; donem?: string }>;

// 21.1 Gelişim karnesi: öğrencinin okul dönemi özeti + eğitmen görüşü. Yazdırılabilir.
// Öğrenci kendi karnesini, veli çocuğununkini, eğitmen sınıfındakileri, yönetici herkesinkini görür.
export default function ReportCardPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <ReportCard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ReportCard({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const { ogrenci, donem } = await searchParams;
  const term = donem && isTermKey(donem) ? donem : currentTerm(v.tz);
  const studentId = ogrenci ?? (v.role === Role.STUDENT ? v.userId : null);

  if (!studentId) return <StudentPicker title="Gelişim karnesi" sub={`${termLabel(term)} · öğrenci seç`} href={(id) => `/karne?ogrenci=${id}&donem=${term}`} />;
  if (!(await canViewStudent(v, studentId))) return <p className="text-sm text-zinc-500">Öğrenci bulunamadı.</p>;

  const [data, club, certs] = await Promise.all([
    reportCard(v.clubId, studentId, term, v.tz),
    prisma.club.findUnique({ where: { id: v.clubId }, select: { name: true, logoUrl: true, primaryColor: true } }),
    studentCertificates(v.clubId, studentId),
  ]);
  if (!data || !club) return <p className="text-sm text-zinc-500">Öğrenci bulunamadı.</p>;

  const staff = v.role === Role.ADMIN || v.role === Role.COACH;
  const terms = recentTerms(toDateKey(new Date(), v.tz));
  if (!terms.includes(term)) terms.push(term);
  const q = (t: string) => `/karne?${ogrenci ? `ogrenci=${ogrenci}&` : ""}donem=${t}`;

  return (
    <>
      <div className="print:hidden">
        <PageTitle
          title="Gelişim karnesi"
          back={staff || v.role === Role.PARENT ? ["/karne", "Öğrenci seç"] : undefined}
        />
        <div className="mb-6 flex flex-wrap gap-2 text-sm">
          {terms.map((t) => (
            <Link
              key={t}
              href={q(t)}
              className={`rounded-lg border px-3 py-1.5 ${t === term ? "border-brand bg-brand text-white" : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"}`}
            >
              {termLabel(t)}
            </Link>
          ))}
        </div>
      </div>
      <ReportCardView
        data={data}
        club={{ name: club.name, logoUrl: club.logoUrl, color: brandColor(club.primaryColor) }}
        term={term}
        studentId={studentId}
        canEdit={staff}
        points={data.rating.history.map((h) => ({ rating: h.rating, change: h.change, date: formatDate(h.createdAt, v.tz, false) }))}
        certificates={{ count: certs.length, href: studentId === v.userId ? "/sertifikalar" : `/sertifikalar?ogrenci=${studentId}` }}
        noteDate={data.note ? formatDate(data.note.updatedAt, v.tz, false) : null}
      />
    </>
  );
}
