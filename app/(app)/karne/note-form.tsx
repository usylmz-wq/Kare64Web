// 21.1 Eğitmen görüşü formu (yazdırırken gizlenir; yazdırılan sürümde metin görünür)
import { MAX_NOTE } from "@/lib/report-card";
import { ActionForm } from "../action-form";
import { inputClass } from "../ui";
import { saveReportNoteAction } from "./actions";

export function NoteForm({ studentId, term, text }: { studentId: string; term: string; text: string }) {
  return (
    <div className="print:hidden">
      <ActionForm action={saveReportNoteAction.bind(null, studentId, term)} submitLabel="Görüşü kaydet">
        <textarea
          name="text"
          rows={5}
          maxLength={MAX_NOTE}
          defaultValue={text}
          placeholder="Bu dönem öğrencinin gelişimi, güçlü yanları ve çalışması gereken konular… (boş bırakıp kaydedersen görüş silinir)"
          className={inputClass}
        />
      </ActionForm>
    </div>
  );
}
