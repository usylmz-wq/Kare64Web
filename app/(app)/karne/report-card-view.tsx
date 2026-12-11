// 21.1 Karnenin görünümü (ekran + yazdırma). Veriyi page.tsx hazırlar.
import type { ReactNode } from "react";
import Link from "next/link";
import { RatingChart } from "@/components/rating-chart";
import { termLabel, type ReportCardData } from "@/lib/report-card";
import { NoteForm } from "./note-form";
import { PrintButton } from "./print-button";

const frame = "rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 print:break-inside-avoid print:shadow-none";
const card = `${frame} p-4`;

function Tile({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className={card}>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={card}>
      <h2 className="mb-2 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const MAX_TOURS = 5;
const pct = (n: number | null) => (n === null ? "—" : `%${n}`);

export function ReportCardView({
  data, club, term, studentId, canEdit, points, noteDate, certificates,
}: {
  data: ReportCardData;
  club: { name: string; logoUrl: string | null; color: string };
  term: string;
  studentId: string;
  canEdit: boolean;
  points: { rating: number; change: number; date: string }[];
  noteDate: string | null;
  certificates: { count: number; href: string };
}) {
  const diff = data.rating.end - data.rating.start;
  const coaches = [...new Set(data.groups.map((g) => g.coach).filter(Boolean))];
  return (
    <div className="flex flex-col gap-4 print:gap-3">
      {/* Başlık: kulüp rengiyle şerit */}
      <header className={`${frame} overflow-hidden`}>
        <div className="h-2" style={{ backgroundColor: club.color }} />
        <div className="flex flex-wrap items-center gap-4 p-5">
          {club.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- kulüp logoları dış adres olabilir
            <img src={club.logoUrl} alt="" className="size-14 rounded-lg object-cover" />
          ) : (
            <span className="grid size-14 place-items-center rounded-lg text-2xl text-white" style={{ backgroundColor: club.color }}>♞</span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">{club.name} · Gelişim karnesi</p>
            <h1 className="text-2xl font-bold">{data.name}</h1>
            <p className="text-sm text-zinc-500">
              {termLabel(term)}
              {data.groups.length > 0 && ` · ${data.groups.map((g) => g.name).join(", ")}`}
              {coaches.length > 0 && ` · Eğitmen: ${coaches.join(", ")}`}
            </p>
          </div>
          <PrintButton />
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 print:grid-cols-4">
        <Tile label="Derse devam" value={pct(data.attendance.rate)} sub={`${data.attendance.attended}/${data.attendance.total} ders${data.attendance.excused ? ` · ${data.attendance.excused} izinli` : ""}`} />
        <Tile label="Ödev" value={pct(data.assignments.rate)} sub={`${data.assignments.done}/${data.assignments.total} tamamlandı${data.assignments.avgScore !== null ? ` · not ort. %${data.assignments.avgScore}` : ""}`} />
        <Tile label="Bulmaca" value={data.puzzles.solved} sub={data.puzzles.total ? `${data.puzzles.total} deneme · %${data.puzzles.rate} başarı` : "deneme yok"} />
        <Tile
          label="Kulüp puanı"
          value={data.rating.end}
          sub={
            <span className={diff > 0 ? "text-emerald-600 dark:text-emerald-400" : diff < 0 ? "text-red-600 dark:text-red-400" : ""}>
              Dönem başı {data.rating.start} · {diff > 0 ? "+" : ""}{diff}
            </span>
          }
        />
      </div>

      <Box title="Kulüp puanı bu dönem">
        {points.length === 0 ? <p className="text-sm text-zinc-500">Bu dönem puanlı oyun yok.</p> : <div className="print:mx-auto print:w-3/4"><RatingChart points={points} start={data.rating.start} /></div>}
      </Box>

      <div className="grid gap-3 md:grid-cols-2 print:grid-cols-2">
        <Box title="Oyunlar ve turnuvalar">
          <p className="text-sm">
            {data.games.total === 0 ? "Bu dönem bitmiş oyun yok." : <>{data.games.total} oyun: <b>{data.games.win}</b> galibiyet, <b>{data.games.draw}</b> beraberlik, <b>{data.games.loss}</b> mağlubiyet</>}
          </p>
          {data.tournaments.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {data.tournaments.slice(0, MAX_TOURS).map((t) => (
                <li key={t.id} className="flex justify-between gap-2">
                  <span className="truncate">🏆 {t.name}</span>
                  <span className="shrink-0 tabular-nums text-zinc-500">{t.rank}. / {t.players} · {t.score} puan</span>
                </li>
              ))}
              {data.tournaments.length > MAX_TOURS && <li className="text-zinc-500">ve {data.tournaments.length - MAX_TOURS} turnuva daha</li>}
            </ul>
          )}
        </Box>
        <Box title="Çalışma ve ödüller">
          <ul className="flex flex-col gap-1 text-sm">
            <li>📚 Müfredat: <b>{data.learning.steps}</b> ders bölümü tamamlandı</li>
            <li>🎮 Öğrenme yolu: <b>{data.learning.levels}</b> seviye geçildi</li>
            <li>
              ⭐ <b>{data.stars.total}</b> yıldız
              {data.stars.byReason.length > 0 && <span className="text-zinc-500"> ({data.stars.byReason.map((r) => `${r.label} ${r.count}`).join(", ")})</span>}
            </li>
            <li>
              🎓 <b>{certificates.count}</b> sertifika <span className="text-zinc-500">(tüm zamanlar)</span>
              {certificates.count > 0 && <Link href={certificates.href} className="ml-2 text-brand hover:underline print:hidden">Gör →</Link>}
            </li>
          </ul>
        </Box>
      </div>

      <Box title="Eğitmen görüşü">
        {data.note ? (
          <div className="mb-3">
            <p className="whitespace-pre-line text-sm leading-relaxed">{data.note.text}</p>
            <p className="mt-2 text-xs text-zinc-500">— {data.note.author.name}{noteDate && `, ${noteDate}`}</p>
          </div>
        ) : (
          <p className="mb-3 text-sm text-zinc-500">{canEdit ? "Bu dönem için henüz görüş yazılmadı." : "Eğitmen bu dönem için henüz görüş yazmadı."}</p>
        )}
        {canEdit && <NoteForm studentId={studentId} term={term} text={data.note?.text ?? ""} />}
      </Box>

      {/* Sadece yazdırırken: imza alanı */}
      <div className="mt-8 hidden grid-cols-2 gap-10 text-center text-xs text-zinc-500 print:grid">
        <div className="border-t border-zinc-400 pt-1">Eğitmen</div>
        <div className="border-t border-zinc-400 pt-1">Veli</div>
      </div>
    </div>
  );
}
