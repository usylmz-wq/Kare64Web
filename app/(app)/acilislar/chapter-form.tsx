// 19.1 Bölüm ekleme / düzenleme formu (açılış sayfası ve bölüm sayfası ortak kullanır)
import { ChapterKind, ChapterKindLabel } from "@/lib/constants";
import { ActionForm } from "../action-form";
import { Field, inputClass } from "../ui";
import { saveChapterAction } from "./actions";

const PGN_EXAMPLE = `{İngiliz açılışında siyah atla karşılık verir.}
1. c4 Nf6 2. Nc3 {Beyaz merkezi taşlarla değil, parçalarla kontrol eder.} e5 3. g3 {Fiyanko: fil g2'ye gelecek.}`;

export function ChapterForm({
  openingId, chapter,
}: {
  openingId: string;
  chapter?: { id: string; title: string; kind: string; pgn: string };
}) {
  return (
    <ActionForm
      action={saveChapterAction.bind(null, openingId, chapter?.id ?? null)}
      submitLabel={chapter ? "Bölümü kaydet" : "Bölüm ekle"}
      resetOnSuccess={!chapter}
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <Field label="Başlık">
          <input name="title" required maxLength={200} defaultValue={chapter?.title} placeholder="Ör. 1...Nf6 2.Nc3 — Fiyanko Sistemi (numara otomatik)" className={inputClass} />
        </Field>
        <Field label="Tür">
          <select name="kind" defaultValue={chapter?.kind ?? ChapterKind.VARIANT} className={inputClass}>
            {Object.values(ChapterKind).map((k) => (
              <option key={k} value={k}>{ChapterKindLabel[k]}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field
        label="Hamleler ve açıklamalar (PGN)"
        hint="Her hamleden sonra {süslü parantez} içine yazdığın açıklama, oynatıcıda o hamlede gösterilir ve sesli okunur. Yan varyantlar (parantez) atlanır."
      >
        <textarea name="pgn" required rows={8} defaultValue={chapter?.pgn} placeholder={PGN_EXAMPLE} className={`${inputClass} font-mono text-sm`} />
      </Field>
    </ActionForm>
  );
}
