import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/tenant-db";
import { Role, parseClubSettings } from "@/lib/constants";
import { ActionForm } from "../action-form";
import { Field, inputClass } from "../ui";
import { saveClubSettings } from "./actions";
import { LogoInput } from "@/components/logo-input";

export const metadata: Metadata = { title: "Kulüp ayarları — Kare64" };

const FEATURE_LABELS = {
  liveGames: ["Canlı oyun", "Üyeler site üzerinden birbiriyle oynayabilir"],
  payments: ["Aidat takibi", "Aylık aidat ödemelerini takip et"],
  parentPortal: ["Veli paneli", "Veliler çocuklarının yoklama ve ödevlerini görebilir"],
  badges: ["Rozetler", "Öğrencilere başarı rozetleri ve liderlik tablosu"],
} as const;

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold">Kulüp ayarları</h1>
      <Suspense fallback={<p className="mt-6 text-zinc-500">Yükleniyor…</p>}>
        <SettingsForm />
      </Suspense>
    </div>
  );
}

async function SettingsForm() {
  const { clubId } = await requireRole([Role.ADMIN]);
  const club = await prisma.club.findUnique({ where: { id: clubId } });
  if (!club) return null;
  const settings = parseClubSettings(club.settings);

  return (
    <ActionForm action={saveClubSettings} submitLabel="Kaydet" className="mt-6 flex flex-col gap-6">
      <section className="grid gap-4 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 sm:grid-cols-2 dark:border-zinc-800">
        <Field label="Kulüp adı"><input name="name" required defaultValue={club.name} className={inputClass} /></Field>
        <Field label="Aylık aidat (₺)" hint="Boş bırakılabilir">
          <input name="monthlyFee" inputMode="decimal" defaultValue={club.monthlyFee?.toString() ?? ""} className={inputClass} />
        </Field>
        <div className="sm:col-span-2">
          <LogoInput currentUrl={club.logoUrl} clubName={club.name} />
        </div>
        <Field label="Kulüp rengi">
          <input name="primaryColor" type="color" defaultValue={club.primaryColor} className="h-10 w-20 cursor-pointer rounded-lg border border-zinc-300 dark:border-zinc-700" />
        </Field>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">Özellikler</h2>
        <div className="mt-3 flex flex-col gap-3">
          {Object.entries(FEATURE_LABELS).map(([key, [label, hint]]) => (
            <label key={key} className="flex items-start gap-3">
              <input type="checkbox" name={key} defaultChecked={!!settings[key as keyof typeof settings]} className="mt-1 size-4" />
              <span>
                <span className="block text-sm font-medium">{label}</span>
                <span className="block text-xs text-zinc-500">{hint}</span>
              </span>
            </label>
          ))}
        </div>
      </section>
    </ActionForm>
  );
}
