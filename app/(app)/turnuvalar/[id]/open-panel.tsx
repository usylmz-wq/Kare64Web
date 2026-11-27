// Faz 15: turnuvayı dışarıya açma paneli (eğitmen/yönetici): açık sayfa, misafir ekleme, başvurular
import Link from "next/link";
import { prisma } from "@/lib/tenant-db";
import { TournamentStatus } from "@/lib/constants";
import { ApplicationStatus } from "@/lib/tournament/open";
import { ActionForm } from "../../action-form";
import { Field, Section, dangerButtonClass, inputClass, secondaryButtonClass } from "../../ui";
import { addGuestAction, decideApplicationAction, deleteApplicationAction, publicSettingsAction } from "../actions";

type T = { id: string; isOnline: boolean; status: string; isPublic: boolean; showFullNames: boolean; publicNote: string | null };

export async function OpenPanel({ t }: { t: T }) {
  const apps = await prisma.tournamentApplication.findMany({ where: { tournamentId: t.id }, orderBy: [{ status: "asc" }, { createdAt: "asc" }] });
  const pending = apps.filter((a) => a.status === ApplicationStatus.PENDING);
  const canAddGuests = !t.isOnline && t.status === TournamentStatus.REGISTRATION;

  return (
    <Section title="Kulüp dışına açık turnuva" hint={t.isOnline ? "Online turnuvada sonuç sayfası herkese açılabilir; dışarıdan kayıt ve misafir oyuncu sadece yüz yüze turnuvalarda olur." : "Herkese açık sayfa: kulüp dışından başvuru alır, eşlendirme ve puan tablosunu girişsiz gösterir."}>
      <ActionForm action={publicSettingsAction.bind(null, t.id)} submitLabel="Ayarları kaydet" className="flex flex-col gap-3" buttonClassName={secondaryButtonClass}>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublic" defaultChecked={t.isPublic} className="size-4" /> Herkese açık sayfa{!t.isOnline && " ve dışarıdan kayıt"}</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showFullNames" defaultChecked={t.showFullNames} className="size-4" /> Açık sayfada tam ad göster (kapalıysa “Ali Y.” biçimi — çocuklar için önerilir)</label>
        <Field label="Açık sayfada görünecek bilgi" hint="Yer, saat, ödüller, kurallar, iletişim…">
          <textarea name="publicNote" rows={3} defaultValue={t.publicNote ?? ""} className={inputClass} />
        </Field>
      </ActionForm>
      {t.isPublic && (
        <p className="mt-3 text-sm">
          Açık sayfa: <Link href={`/t/${t.id}`} target="_blank" className="font-mono font-medium underline">/t/{t.id}</Link>
          <span className="text-zinc-500"> — bu bağlantıyı velilere ve diğer kulüplere gönderebilirsin.</span>
        </p>
      )}

      {canAddGuests && (
        <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <p className="mb-3 text-sm font-semibold">Misafir oyuncu ekle <span className="font-normal text-zinc-500">(hesabı olmayan, başka kulüpten oyuncu)</span></p>
          <ActionForm action={addGuestAction.bind(null, t.id)} submitLabel="Misafir ekle" resetOnSuccess className="grid gap-3 sm:grid-cols-4" buttonClassName={secondaryButtonClass}>
            <Field label="Ad soyad"><input name="name" required className={inputClass} /></Field>
            <Field label="Kulübü / okulu"><input name="clubName" className={inputClass} /></Field>
            <Field label="Doğum yılı"><input name="birthYear" type="number" min={1920} className={inputClass} /></Field>
            <Field label="UKD"><input name="ukdRating" type="number" min={0} max={3000} className={inputClass} /></Field>
          </ActionForm>
        </div>
      )}

      {apps.length > 0 && (
        <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <p className="mb-3 text-sm font-semibold">Başvurular ({pending.length} bekliyor)</p>
          <ul className="flex flex-col gap-2">
            {apps.map((a) => (
              <li key={a.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm ${a.status === ApplicationStatus.PENDING ? "border-amber-300 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20" : "border-zinc-200 dark:border-zinc-800"}`}>
                <span>
                  <span className="font-medium">{a.name}</span>
                  <span className="text-zinc-500"> · {[a.birthYear, a.clubName, a.ukdRating ? `UKD ${a.ukdRating}` : null].filter(Boolean).join(" · ")}</span>
                  <span className="block text-xs text-zinc-500">{a.parentName ? `Veli: ${a.parentName} · ` : ""}<a href={`tel:${a.phone}`} className="underline">{a.phone}</a>{a.email ? ` · ${a.email}` : ""}</span>
                </span>
                {a.status === ApplicationStatus.PENDING ? (
                  <span className="flex gap-2">
                    {canAddGuests && <ActionForm action={decideApplicationAction.bind(null, a.id, true)} submitLabel="Onayla" className="flex" buttonClassName="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white" />}
                    <ActionForm action={decideApplicationAction.bind(null, a.id, false)} submitLabel="Reddet" className="flex" buttonClassName={dangerButtonClass} />
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500">{a.status === ApplicationStatus.APPROVED ? "✓ Onaylandı" : "Reddedildi"}</span>
                    {a.status === ApplicationStatus.REJECTED && <ActionForm action={deleteApplicationAction.bind(null, a.id)} submitLabel="Sil" className="flex" buttonClassName={dangerButtonClass} confirmText="Başvuru ve kişisel bilgileri silinsin mi?" />}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
