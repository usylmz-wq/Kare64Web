"use client";
// Kulüp logosu seçici: önizleme + boyut uyarısı. Asıl kontrol (tür, boyut, içerik) sunucuda (lib/logo.ts).
import { useEffect, useState } from "react";

export function LogoInput({ currentUrl, clubName }: { currentUrl?: string | null; clubName?: string }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [remove, setRemove] = useState(false);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const shown = preview ?? (remove ? null : currentUrl ?? null);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 text-xs text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900">
        {/* eslint-disable-next-line @next/next/no-img-element -- yerel önizleme (blob:) */}
        {shown ? <img src={shown} alt={clubName ? `${clubName} logosu` : "Logo önizleme"} className="size-full object-contain" /> : "Logo"}
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Logo <span className="font-normal text-zinc-500">(isteğe bağlı)</span></span>
        <input
          type="file"
          name="logo"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setWarning(f && f.size > 1024 * 1024 ? "Dosya 1 MB'tan büyük; daha küçük bir resim seçin." : null);
            setPreview(f ? URL.createObjectURL(f) : null);
          }}
          className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-100 file:px-3 file:py-1.5 file:text-sm file:font-medium dark:file:bg-zinc-800"
        />
        <span className="text-xs text-zinc-500">PNG, JPG veya WebP · en fazla 1 MB · kare resim önerilir</span>
        {warning && <span className="text-xs text-red-600">{warning}</span>}
        {currentUrl && !preview && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" name="removeLogo" checked={remove} onChange={(e) => setRemove(e.target.checked)} /> Logoyu kaldır
          </label>
        )}
      </div>
    </div>
  );
}
