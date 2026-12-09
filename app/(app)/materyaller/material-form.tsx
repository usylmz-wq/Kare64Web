"use client";

import { useState } from "react";
import { ActionForm } from "../action-form";
import { Field, inputClass } from "../ui";
import { createMaterialAction } from "../duyurular/actions";

export function MaterialForm({ groups, allowClubWide }: { groups: { id: string; name: string }[]; allowClubWide: boolean }) {
  const [kind, setKind] = useState("link");
  return (
    <ActionForm action={createMaterialAction} submitLabel="Materyal ekle" pendingLabel="Yükleniyor…" resetOnSuccess>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Başlık"><input name="title" required maxLength={300} className={inputClass} /></Field>
        <Field label="Sınıf">
          <select name="groupId" defaultValue={allowClubWide ? "" : groups[0]?.id} className={inputClass}>
            {allowClubWide && <option value="">Tüm kulüp</option>}
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Açıklama (isteğe bağlı)"><input name="description" className={inputClass} /></Field>
      <div className="flex gap-4 text-sm">
        {[["link", "Bağlantı"], ["pgn", "PGN"], ["file", "Dosya"]].map(([k, label]) => (
          <label key={k} className="flex items-center gap-1.5">
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} /> {label}
          </label>
        ))}
      </div>
      {kind === "link" && <Field label="Bağlantı"><input name="url" type="url" placeholder="https://" className={inputClass} /></Field>}
      {kind === "pgn" && <Field label="PGN"><textarea name="pgn" rows={6} className={`${inputClass} font-mono`} placeholder='[Event "..."]&#10;1. e4 e5 2. Nf3 ...' /></Field>}
      {kind === "file" && (
        <Field label="Dosya" hint="PDF, PNG, JPG, PGN veya TXT · en fazla 8 MB">
          <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.pgn,.txt" className="text-sm" />
        </Field>
      )}
    </ActionForm>
  );
}
