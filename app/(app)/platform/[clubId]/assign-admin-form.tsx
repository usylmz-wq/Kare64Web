"use client";

import { useActionState, useState } from "react";
import { assignClubAdmin, type FormState } from "../actions";
import { Field, FormMessage, inputClass, primaryButtonClass } from "../../ui";

export function AssignAdminForm({ clubId }: { clubId: string }) {
  // bind: hangi kulübe atanacağını action'a sabitler (sunucuda yine kontrol edilir)
  const [state, action, pending] = useActionState<FormState, FormData>(
    assignClubAdmin.bind(null, clubId),
    {},
  );
  const [mode, setMode] = useState<"new" | "existing">(
    state.values?.mode === "existing" ? "existing" : "new",
  );
  const v = state.values ?? {};

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="mode" value={mode} />
      <div className="inline-flex w-fit rounded-lg border border-zinc-200 p-1 text-sm dark:border-zinc-800">
        {(
          [
            ["new", "Yeni kullanıcı"],
            ["existing", "Mevcut kullanıcı"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              mode === m
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {mode === "new" && (
          <Field label="Ad soyad">
            <input name="name" required defaultValue={v.name} className={inputClass} />
          </Field>
        )}
        <Field
          label="Kullanıcı adı"
          hint={mode === "existing" ? "Sistemde kayıtlı kullanıcının adı" : "Giriş yaparken kullanılacak"}
        >
          <input
            name="username"
            required
            autoCapitalize="none"
            defaultValue={v.username}
            className={inputClass}
          />
        </Field>
        {mode === "new" && (
          <Field label="Geçici şifre" hint="En az 8 karakter. Yöneticiye ilet.">
            <input
              name="password"
              type="text"
              required
              minLength={8}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Kaydediliyor…" : "Yönetici yap"}
        </button>
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}
