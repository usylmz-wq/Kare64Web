import type { Metadata } from "next";
import { Suspense } from "react";
import { getClubDb, getViewer } from "@/lib/auth";
import { prisma } from "@/lib/tenant-db";
import { Role } from "@/lib/constants";
import { canViewStudent } from "@/lib/badges";
import { brandColor } from "@/lib/brand";
import { certificateReason, findCertificate, isCertKind } from "@/lib/certificates";
import { formatDate } from "@/lib/time";
import { Loading, PageTitle } from "../../../ui";
import { PrintButton } from "../../../karne/print-button";

export const metadata: Metadata = { title: "Sertifika — Kare64" };
type Params = Promise<{ kind: string; id: string }>;
type Search = Promise<{ ogrenci?: string }>;

// 21.2 Yazdırılabilir sertifika (A4 yatay). Hak edilmemişse açılmaz (sunucu yeniden hesaplar).
export default function CertificatePage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <CertificateView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CertificateView({ params, searchParams }: { params: Params; searchParams: Search }) {
  const v = await getViewer();
  const { kind, id } = await params;
  const { ogrenci } = await searchParams;
  const studentId = ogrenci ?? v.userId;
  const notFound = <p className="text-sm text-zinc-500">Sertifika bulunamadı.</p>;
  if (!isCertKind(kind) || !(await canViewStudent(v, studentId))) return notFound;

  const db = await getClubDb();
  const [cert, member, club] = await Promise.all([
    findCertificate(v.clubId, studentId, kind, id),
    db.clubMember.findFirst({ where: { userId: studentId, role: Role.STUDENT }, select: { user: { select: { name: true } } } }),
    prisma.club.findUnique({ where: { id: v.clubId }, select: { name: true, logoUrl: true, primaryColor: true } }),
  ]);
  if (!cert || !member || !club) return notFound;
  const color = brandColor(club.primaryColor);
  const back = ogrenci ? `/sertifikalar?ogrenci=${ogrenci}` : "/sertifikalar";

  return (
    <>
      {/* Yazdırırken A4 yatay, kenar boşluğu yok */}
      <style>{"@page { size: A4 landscape; margin: 0; }"}</style>
      <div className="print:hidden">
        <PageTitle title="Sertifika" back={[back, "Sertifikalar"]} action={<PrintButton />} />
      </div>
      <div className="mx-auto aspect-[297/210] w-full max-w-5xl bg-white p-[2.5%] text-zinc-900 shadow-lg print:max-w-none print:shadow-none" style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
        <div className="flex h-full flex-col items-center justify-between rounded-sm border-[6px] p-[1.2%]" style={{ borderColor: color }}>
          <div className="flex h-full w-full flex-col items-center justify-between border-2 px-[6%] py-[4%] text-center" style={{ borderColor: color }}>
            <div className="flex flex-col items-center gap-2">
              {club.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- kulüp logoları dış adres olabilir
                <img src={club.logoUrl} alt="" className="size-16 rounded-lg object-cover" />
              ) : (
                <span className="grid size-16 place-items-center rounded-full text-3xl text-white" style={{ backgroundColor: color }}>♞</span>
              )}
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-zinc-500">{club.name}</p>
            </div>

            <div className="flex flex-col items-center gap-3">
              <h1 className="font-serif text-4xl font-bold uppercase tracking-[0.15em] sm:text-5xl" style={{ color }}>
                {cert.kind === "course" ? "Başarı Sertifikası" : "Derece Sertifikası"}
              </h1>
              <p className="text-base text-zinc-500">Bu sertifika</p>
              <p className="font-serif text-4xl italic sm:text-5xl">{member.user.name}</p>
              <div className="h-px w-2/3 bg-zinc-300" />
              <p className="max-w-2xl text-lg">{certificateReason(cert).line} verilmiştir.</p>
              {cert.kind === "tournament" && (
                <p className="text-5xl">{cert.rank === 1 ? "🥇" : cert.rank === 2 ? "🥈" : "🥉"}</p>
              )}
            </div>

            <div className="grid w-full grid-cols-3 items-end gap-8 text-sm">
              <div className="border-t border-zinc-400 pt-1 text-zinc-500">Eğitmen</div>
              <div className="text-zinc-600">{formatDate(cert.date, v.tz, false)}</div>
              <div className="border-t border-zinc-400 pt-1 text-zinc-500">Kulüp yöneticisi</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
