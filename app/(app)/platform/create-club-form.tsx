"use client";

import { useActionState } from "react";
import { ClubPlan, ClubPlanLabel } from "@/lib/constants";
import { createClub, type FormState } from "./actions";
import { Field, FormMessage, inputClass, primaryButtonClass } from "../ui";
import { LogoInput } from "@/components/logo-input";

// Türkçe kulüp adından otomatik kısa ad önerisi: "Kadıköy Satranç" → "kadikoy-satranc"
function toSlug(s: string) {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  return s
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (c) => map[c])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export function CreateClubForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createClub, {});
  const v = state.values ?? {};

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Kulüp adı">
        <input
          name="name"
          required
          defaultValue={v.name}
          className={inputClass}
          onChange={(e) => {
            // Kısa ad alanı elle değiştirilmediyse addan otomatik doldur
            const slug = e.currentTarget.form?.elements.namedItem("slug") as HTMLInputElement | null;
            if (slug && slug.dataset.touched !== "1") slug.value = toSlug(e.currentTarget.value);
          }}
        />
      </Field>
      <Field label="Kısa ad (slug)" hint="Adreslerde kullanılır. Küçük harf, rakam, tire.">
        <input
          name="slug"
          required
          defaultValue={v.slug}
          className={inputClass}
          onInput={(e) => (e.currentTarget.dataset.touched = "1")}
        />
      </Field>
      <Field label="Şehir">
        <input name="city" defaultValue={v.city} className={inputClass} />
      </Field>
      <Field label="Plan">
        <select name="plan" defaultValue={v.plan ?? ClubPlan.TRIAL} className={inputClass}>
          {Object.values(ClubPlan).map((p) => (
            <option key={p} value={p}>
              {ClubPlanLabel[p]}
            </option>
          ))}
        </select>
      </Field>
      <div className="sm:col-span-2">
        <LogoInput />
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Oluşturuluyor…" : "Kulüp oluştur"}
        </button>
        <FormMessage error={state.error} />
      </div>
    </form>
  );
}
