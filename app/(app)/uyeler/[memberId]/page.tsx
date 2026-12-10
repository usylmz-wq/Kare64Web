import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getClubDb, getCurrentUser, requireRole } from "@/lib/auth";
import { Role, RoleLabel } from "@/lib/constants";
import { getFamilyLinks, getMember } from "@/lib/members";
import { ActionForm } from "../../action-form";
import { Field, StatusBadge, inputClass } from "../../ui";
import { addFamilyLink, anonymizeMemberAction, removeFamilyLink, resetMemberPassword, saveMember, setMemberActive } from "../actions";
import { isMinor } from "@/lib/kvkk";

export const metadata: Metadata = { title: "Üye — Kare64" };
type Params = Promise<{ memberId: string }>;

const secondaryBtn =
  "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-900";
const dangerBtn =
  "rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950";

export default function MemberPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/uyeler" className="text-sm text-zinc-500 hover:underline">← Üyeler</Link>
      <Suspense fallback={<p className="mt-6 text-zinc-500">Yükleniyor…</p>}>
        <MemberDetail params={params} />
      </Suspense>
    </div>
  );
}

async function MemberDetail({ params }: { params: Params }) {
  const club = await requireRole([Role.ADMIN]);
  const me = await getCurrentUser();
  const { memberId } = await params;
  const member = await getMember(club.clubId, memberId); // sadece bu kulübün üyesi bulunur
  if (!member) notFound();

  const isSelf = member.user.id === me.id;
  const family = await getFamilyLinks(club.clubId, member.user.id, member.role);
  const db = await getClubDb();
  const candidates =
    member.role === Role.STUDENT || member.role === Role.PARENT
      ? await db.clubMember.findMany({
          where: {
            role: member.role === Role.STUDENT ? Role.PARENT : Role.STUDENT,
            isActive: true,
            id: { notIn: family.map((x) => x.id) },
          },
          select: { id: true, user: { select: { name: true, username: true } } },
          orderBy: { user: { name: "asc" } },
        })
      : [];

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{member.user.name}</h1>
        <StatusBadge active={member.isActive} />
      </div>
      <p className="mt-1 text-sm text-zinc-500">
        {member.user.username} · {RoleLabel[member.role as Role]}
        {member.user.birthYear ? ` · ${member.user.birthYear} doğumlu` : ""}
        {member.user.mustChangePassword ? " · geçici şifre" : ""}
      </p>

      {isSelf ? (
        <p className="mt-6 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          Bu senin hesabın. Rolünü ve durumunu kendin değiştiremezsin.
        </p>
      ) : (
        <>
          <Section title="Rol">
            <ActionForm action={saveMember.bind(null, member.id)} submitLabel="Rolü kaydet" className="flex flex-wrap items-end gap-3" buttonClassName={secondaryBtn}>
              <select name="role" defaultValue={member.role} className={`${inputClass} w-48`}>
                {Object.values(Role).map((r) => <option key={r} value={r}>{RoleLabel[r]}</option>)}
              </select>
            </ActionForm>
          </Section>

          {/* 3.4 Şifre sıfırlama */}
          <Section title="Şifre sıfırla" hint="Boş bırakırsan rastgele geçici şifre üretilir. Kullanıcı ilk girişte değiştirmek zorunda kalır.">
            <ActionForm action={resetMemberPassword.bind(null, member.id)} submitLabel="Şifreyi sıfırla" className="flex flex-wrap items-end gap-3" buttonClassName={secondaryBtn} resetOnSuccess>
              <input name="password" placeholder="Geçici şifre (isteğe bağlı)" minLength={8} autoComplete="off" className={`${inputClass} w-64`} />
            </ActionForm>
          </Section>
        </>
      )}

      {/* 3.3 Veli – öğrenci */}
      {(member.role === Role.STUDENT || member.role === Role.PARENT) && (
        <Section title={member.role === Role.STUDENT ? "Velileri" : "Çocukları"}>
          {family.length === 0 ? (
            <p className="text-sm text-zinc-500">Bağlı kimse yok.</p>
          ) : (
            <ul className="mb-4 divide-y divide-zinc-200 dark:divide-zinc-800">
              {family.map((x) => {
                const [p, s] = member.role === Role.STUDENT ? [x.id, member.id] : [member.id, x.id];
                return (
                  <li key={x.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <Link href={`/uyeler/${x.id}`} className="hover:underline">
                      {x.user.name} <span className="text-zinc-500">({x.user.username})</span>
                    </Link>
                    <ActionForm action={removeFamilyLink.bind(null, p, s)} submitLabel="Bağlantıyı kaldır" className="flex items-center gap-2" buttonClassName={dangerBtn} confirmText="Bağlantı kaldırılsın mı?" />
                  </li>
                );
              })}
            </ul>
          )}
          {candidates.length > 0 && (
            <ActionForm action={addFamilyLink.bind(null, member.id, member.role)} submitLabel="Bağla" className="mt-3 flex flex-wrap items-end gap-3" buttonClassName={secondaryBtn}>
              <Field label={member.role === Role.STUDENT ? "Veli ekle" : "Çocuk ekle"}>
                <select name="otherId" className={`${inputClass} w-64`} defaultValue="">
                  <option value="" disabled>Seç…</option>
                  {candidates.map((c) => <option key={c.id} value={c.id}>{c.user.name} ({c.user.username})</option>)}
                </select>
              </Field>
            </ActionForm>
          )}
        </Section>
      )}

      {member.role === Role.STUDENT && isMinor(member.user.birthYear) && (
        <Section title="Veli onayı (KVKK)">
          {member.user.parentConsentAt ? (
            <p className="text-sm text-green-700 dark:text-green-400">✓ Veli onayı var ({member.user.parentConsentAt.toLocaleDateString("tr-TR")})</p>
          ) : (
            <p className="text-sm text-amber-700 dark:text-amber-400">Veli onayı henüz verilmedi. Velinin hesabı bu öğrenciye bağlıysa, veli kendi panelinden onay verebilir.</p>
          )}
        </Section>
      )}

      {!isSelf && (
        <Section title="Üyelik durumu" hint="Üye silinmez; pasif yapılır ve kulübe giriş yapamaz. Verileri korunur.">
          <ActionForm
            action={setMemberActive.bind(null, member.id, !member.isActive)}
            submitLabel={member.isActive ? "Üyeliği pasif yap" : "Üyeliği aktif yap"}
            buttonClassName={member.isActive ? dangerBtn : secondaryBtn}
            confirmText={member.isActive ? "Üyelik pasif yapılsın mı?" : undefined}
          />
        </Section>
      )}

      {!isSelf && (
        <Section title="Kişisel verileri sil (KVKK)" hint="Silme talebinde: ad, kullanıcı adı, doğum yılı ve ödev metinleri/dosyaları geri dönüşsüz silinir. Oyun ve yoklama kayıtları isimsiz kalır. Bu işlem GERİ ALINAMAZ.">
          <ActionForm
            action={anonymizeMemberAction.bind(null, member.id)}
            submitLabel="Kişisel verileri kalıcı olarak sil"
            buttonClassName={dangerBtn}
            confirmText={`${member.user.name} kişisel verileri kalıcı olarak silinecek. Bu işlem geri alınamaz. Emin misin?`}
          />
        </Section>
      )}
    </>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-1 text-sm text-zinc-500">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
