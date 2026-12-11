import { MAX_CAPACITY } from "@/lib/groups";
import { Field, inputClass } from "../ui";

// Sınıf oluşturma ve düzenleme formlarında ortak alanlar
// courses: sadece oluştururken (ana müfredat seçimi) · value: düzenlerken mevcut değerler (aktif/pasif de görünür)
export function GroupFields({
  coaches,
  courses,
  value,
}: {
  coaches: { id: string; name: string }[];
  courses?: { id: string; title: string }[];
  value?: { name: string; level: string | null; description: string | null; coachId: string | null; capacity: number | null; isActive: boolean };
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
      <Field label="Kapasite" hint="En fazla öğrenci; boş bırakırsan sınır yok">
        <input name="capacity" type="number" min={1} max={MAX_CAPACITY} defaultValue={value?.capacity ?? ""} className={inputClass} />
      </Field>
      {courses && (
        <Field label="Ana müfredat" hint="Sonradan Müfredat atama ekranından değiştirebilirsin">
          <select name="primaryCourseId" defaultValue="" className={inputClass}>
            <option value="">— Şimdilik yok —</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </Field>
      )}
      <Field label="Açıklama">
        <input name="description" defaultValue={value?.description ?? ""} className={inputClass} />
      </Field>
      {value && (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="isActive" defaultChecked={value.isActive} className="size-4" />
          Sınıf aktif <span className="text-zinc-500">— pasif sınıf yeni ders ve ödev seçimlerinde görünmez; geçmişi korunur</span>
        </label>
      )}
    </>
  );
}
