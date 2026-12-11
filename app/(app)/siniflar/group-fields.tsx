import { MAX_CAPACITY } from "@/lib/groups";
import { Field, inputClass } from "../ui";

// Sınıf oluşturma ve düzenleme formlarında ortak alanlar
// courses: sadece oluştururken (ders programı = ana müfredat, durum) · value: düzenlerken mevcut değerler
// levels: kulüpte kullanılan seviyeler (öneri listesi)
export function GroupFields({
  coaches,
  courses,
  levels = [],
  value,
}: {
  coaches: { id: string; name: string }[];
  courses?: { id: string; title: string }[];
  levels?: string[];
  value?: { name: string; level: string | null; description: string | null; coachId: string | null; capacity: number | null; isActive: boolean };
}) {
  return (
    <>
      <Field label="Sınıf"><input name="name" required defaultValue={value?.name} placeholder="Ör. Başlangıç Cumartesi 10.00" className={inputClass} /></Field>
      <Field label="Seviye">
        <input name="level" list="level-options" defaultValue={value?.level ?? ""} placeholder="Ör. Başlangıç, Orta, İleri" className={inputClass} />
        <datalist id="level-options">{levels.map((l) => <option key={l} value={l} />)}</datalist>
      </Field>
      <Field label="Kapasite" hint="Boş bırakırsan sınır yok">
        <input name="capacity" type="number" min={1} max={MAX_CAPACITY} defaultValue={value?.capacity ?? ""} className={inputClass} />
      </Field>
      <Field label="Eğitmen">
        <select name="coachId" defaultValue={value?.coachId ?? ""} className={inputClass}>
          <option value="">Atanmadı</option>
          {coaches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      {courses && (
        <Field label="Ders programı" hint="Ana müfredat; ek müfredatları Müfredat atama ekranından eklersin">
          <select name="primaryCourseId" defaultValue="" className={inputClass}>
            <option value="">Müfredat yok</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </Field>
      )}
      {courses && (
        <Field label="Durum">
          <select name="status" defaultValue="active" className={inputClass}>
            <option value="active">Aktif</option>
            <option value="passive">Pasif</option>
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
