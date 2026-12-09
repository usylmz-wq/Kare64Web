import { Field, inputClass } from "../ui";

// Sınıf oluşturma ve düzenleme formlarında ortak alanlar
export function GroupFields({
  coaches,
  value,
}: {
  coaches: { id: string; name: string }[];
  value?: { name: string; level: string | null; description: string | null; coachId: string | null };
}) {
  return (
    <>
      <Field label="Sınıf adı"><input name="name" required defaultValue={value?.name} className={inputClass} /></Field>
      <Field label="Seviye" hint="Ör. Başlangıç, Orta, İleri">
        <input name="level" defaultValue={value?.level ?? ""} className={inputClass} />
      </Field>
      <Field label="Eğitmen">
        <select name="coachId" defaultValue={value?.coachId ?? ""} className={inputClass}>
          <option value="">— Eğitmen yok —</option>
          {coaches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Açıklama">
        <input name="description" defaultValue={value?.description ?? ""} className={inputClass} />
      </Field>
    </>
  );
}
