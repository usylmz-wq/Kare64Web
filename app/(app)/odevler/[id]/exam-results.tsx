// 21.3 Eğitmen: sınav sonuç tablosu (öğrenci × soru), sıralı
import { assignmentStudents } from "@/lib/assignments";
import { examResults } from "@/lib/exams";
import { Section } from "../../ui";

export async function ExamResults({ clubId, a, total }: { clubId: string; a: { id: string; groupId: string | null; timeLimitMin: number | null }; total: number }) {
  const [students, results] = await Promise.all([assignmentStudents(clubId, a.groupId), examResults(clubId, a.id)]);
  const rows = students
    .map((s) => ({ id: s.user.id, name: s.user.name, r: results.get(s.user.id) ?? null }))
    .sort((x, y) => (y.r?.finished ? y.r.score : -1) - (x.r?.finished ? x.r.score : -1) || (x.r?.usedSec ?? 1e9) - (y.r?.usedSec ?? 1e9) || x.name.localeCompare(y.name, "tr"));
  const finished = rows.filter((x) => x.r?.finished);
  const avg = finished.length ? (finished.reduce((t, x) => t + x.r!.score, 0) / finished.length).toFixed(1) : null;
  const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

  return (
    <Section
      title={`Sınav sonuçları (${finished.length}/${students.length} bitirdi)`}
      hint={`${total} soru · ${a.timeLimitMin ?? "?"} dk${avg ? ` · ortalama ${avg}/${total}` : ""} · eşit puanda kısa süre önde`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-zinc-500">
            <tr>
              <th className="py-1.5 pr-2">#</th>
              <th className="py-1.5 pr-4">Öğrenci</th>
              <th className="py-1.5 pr-4 text-right">Puan</th>
              <th className="py-1.5 pr-4 text-right">Süre</th>
              <th className="py-1.5">Sorular</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x, i) => (
              <tr key={x.id} className="border-t border-zinc-100 dark:border-zinc-800">
                <td className="py-1.5 pr-2 tabular-nums text-zinc-500">{x.r?.finished ? i + 1 : ""}</td>
                <td className="py-1.5 pr-4">{x.name}</td>
                <td className="py-1.5 pr-4 text-right font-semibold tabular-nums">
                  {x.r ? (x.r.finished ? `${x.r.score}/${total}` : <span className="font-normal text-amber-600">sürüyor</span>) : <span className="font-normal text-zinc-400">girmedi</span>}
                </td>
                <td className="py-1.5 pr-4 text-right tabular-nums text-zinc-500">{x.r?.usedSec != null ? fmt(x.r.usedSec) : ""}</td>
                <td className="py-1.5">
                  <span className="flex gap-0.5">
                    {x.r && Array.from({ length: total }, (_, k) => (
                      <span key={k} className={`size-3 rounded-sm ${x.r!.results[k] === "1" ? "bg-emerald-500" : x.r!.results[k] === "0" ? "bg-red-500" : "bg-zinc-200 dark:bg-zinc-700"}`} />
                    ))}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
