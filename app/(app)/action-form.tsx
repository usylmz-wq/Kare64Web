"use client";
// Ortak form: Server Action'ı çağırır, sonucu (hata/başarı) gösterir.
// - Hata olursa kullanıcının yazdıkları SİLİNMEZ (React'in otomatik form sıfırlaması atlanır)
// - Başarılı olursa resetOnSuccess ile form temizlenir
// - JavaScript yüklenmeden de çalışır (action= özelliği)

import { useActionState, useEffect, useRef, startTransition, type ReactNode } from "react";
import { FormMessage, primaryButtonClass } from "./ui";

export type ActionState = { error?: string; success?: string; at?: number };
type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function ActionForm({
  action,
  submitLabel,
  pendingLabel = "Kaydediliyor…",
  children,
  className = "flex flex-col gap-4",
  buttonClassName = primaryButtonClass,
  resetOnSuccess = false,
  confirmText,
}: {
  action: Action;
  submitLabel: string;
  pendingLabel?: string;
  children?: ReactNode;
  className?: string;
  buttonClassName?: string;
  resetOnSuccess?: boolean;
  confirmText?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.success) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirmText && !window.confirm(confirmText)) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className={className}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClassName}>
          {pending ? pendingLabel : submitLabel}
        </button>
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}
