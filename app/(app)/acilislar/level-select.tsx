// 17.5 Açılış formlarında seviye seçimi (yeni + düzenle sayfası ortak kullanır)
import { OpeningLevel, OpeningLevelLabel } from "@/lib/constants";
import { Field, inputClass } from "../ui";

export function LevelSelect({ defaultValue }: { defaultValue: string }) {
  return (
    <Field label="Seviye">
      <select name="level" defaultValue={defaultValue} className={inputClass}>
        {Object.values(OpeningLevel).map((l) => (
          <option key={l} value={l}>{OpeningLevelLabel[l]}</option>
        ))}
      </select>
    </Field>
  );
}
