"use client";

import { useActionState } from "react";
import { changePassword, type ChangePasswordState } from "./actions";
import { Field, FormMessage, inputClass, primaryButtonClass } from "../(app)/ui";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<ChangePasswordState, FormData>(changePassword, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Mevcut (geçici) şifre">
        <input name="current" type="password" autoComplete="current-password" required className={inputClass} />
      </Field>
      <Field label="Yeni şifre" hint="En az 8 karakter">
        <input name="next" type="password" autoComplete="new-password" required minLength={8} className={inputClass} />
      </Field>
      <Field label="Yeni şifre (tekrar)">
        <input name="confirm" type="password" autoComplete="new-password" required className={inputClass} />
      </Field>
      <FormMessage error={state.error} />
      <button type="submit" disabled={pending} className={`${primaryButtonClass} py-2.5`}>
        {pending ? "Kaydediliyor…" : "Şifreyi değiştir"}
      </button>
    </form>
  );
}
