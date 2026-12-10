import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, requireRole } from "@/lib/auth";
import { Role, RoleLabel } from "@/lib/constants";
import { ActionForm } from "../action-form";
import { Field, StatusBadge, inputClass } from "../ui";
import { addMember } from "./actions";
import { isMinor } from "@/lib/kvkk";

export const metadata: Metadata = { title: "Üyeler — Kare64" };

type Search = Promise<{ q?: string; rol?: string; durum?: string }>;

// 3.1 Üye listesi (rol filtresi + arama) + üye ekleme
export default function MembersPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Üyeler</h1>
          <p className="mt-1 text-sm text-zinc-500">Kulübün öğrenci, eğitmen, veli ve yöneticileri</p>
        </div>
        <Link
          href="/uyeler/toplu"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Toplu öğrenci ekle
        </Link>
      </div>
      <Suspense fallback={<p className="mt-6 text-zinc-500">Yükleniyor…</p>}>
        <MemberList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MemberList({ searchParams }: { searchParams: Search }) {
  await requireRole([Role.ADMIN]);
  const db = await getClubDb();
  const { q = "", rol = "", durum = "aktif" } = await searchParams;
  const role = (Object.values(Role) as string[]).includes(rol) ? rol : undefined;
  const query = q.trim().slice(0, 100);

  const members = await db.clubMember.findMany({
    where: {
      role,
      isActive: durum === "pasif" ? false : durum === "tumu" ? undefined : true,
      user: query ? { OR: [{ name: { contains: query } }, { username: { contains: query } }] } : undefined,
    },
    select: {
      id: true,
      role: true,
      isActive: true,
      rating: true,
      user: { select: { name: true, username: true, mustChangePassword: true, birthYear: true, parentConsentAt: true } },
    },
    orderBy: [{ role: "asc" }, { user: { name: "asc" } }],
    take: 500,
  });

  return (
    <>
      {/* GET formu: filtreler adres çubuğuna yazılır (?q=...&rol=...) → sayfa paylaşılabilir/yenilenebilir */}
      <form method="get" className="mt-6 flex flex-wrap gap-2">
        <input name="q" defaultValue={query} placeholder="Ad veya kullanıcı adı ara" className={`${inputClass} max-w-xs`} />
        <select name="rol" defaultValue={rol} className={`${inputClass} w-auto`}>
          <option value="">Tüm roller</option>
          {Object.values(Role).map((r) => (
            <option key={r} value={r}>{RoleLabel[r]}</option>
          ))}
        </select>
        <select name="durum" defaultValue={durum} className={`${inputClass} w-auto`}>
          <option value="aktif">Aktif</option>
          <option value="pasif">Pasif</option>
          <option value="tumu">Tümü</option>
        </select>
        <button className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900">
          Filtrele
        </button>
      </form>

      <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900">
            <tr>
              <th className="px-4 py-3 font-medium">Ad soyad</th>
              <th className="px-4 py-3 font-medium">Kullanıcı adı</th>
              <th className="px-4 py-3 font-medium">Rol</th>
              <th className="px-4 py-3 text-right font-medium">Puan</th>
              <th className="px-4 py-3 font-medium">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {members.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-zinc-500">Sonuç yok.</td></tr>
            )}
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                <td className="px-4 py-2.5">
                  <Link href={`/uyeler/${m.id}`} className="font-medium hover:underline">{m.user.name}</Link>
                </td>
                <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400">
                  {m.user.username}
                  {m.user.mustChangePassword && (
                    <span className="ml-2 text-xs text-amber-600 dark:text-amber-400" title="Henüz kendi şifresini belirlemedi">geçici şifre</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  {RoleLabel[m.role as Role] ?? m.role}
                  {m.role === Role.STUDENT && isMinor(m.user.birthYear) && !m.user.parentConsentAt && (
                    <span className="ml-2 text-xs text-amber-600 dark:text-amber-400" title="KVKK: velinin açık rızası henüz alınmadı">veli onayı yok</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">{m.role === Role.STUDENT ? m.rating : "—"}</td>
                <td className="px-4 py-2.5"><StatusBadge active={m.isActive} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-500">{members.length} kişi</p>

      <section className="mt-8 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800">
        <h2 className="mb-4 font-semibold">Üye ekle</h2>
        <ActionForm action={addMember} submitLabel="Üye ekle" resetOnSuccess className="grid gap-4 sm:grid-cols-2">
          <Field label="Ad soyad"><input name="name" required className={inputClass} /></Field>
          <Field label="Rol">
            <select name="role" defaultValue={Role.STUDENT} className={inputClass}>
              {Object.values(Role).map((r) => <option key={r} value={r}>{RoleLabel[r]}</option>)}
            </select>
          </Field>
          <Field label="Kullanıcı adı" hint="Giriş için. Ör. ali.yilmaz">
            <input name="username" required autoCapitalize="none" className={inputClass} />
          </Field>
          <Field label="Geçici şifre" hint="En az 8 karakter. İlk girişte değiştirilecek.">
            <input name="password" required minLength={8} autoComplete="off" className={inputClass} />
          </Field>
          <Field label="Doğum yılı (isteğe bağlı)">
            <input name="birthYear" inputMode="numeric" className={inputClass} />
          </Field>
        </ActionForm>
      </section>
    </>
  );
}
