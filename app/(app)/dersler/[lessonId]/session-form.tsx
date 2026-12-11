"use client";

// 23.3 Ders oturumu: yoklama + öğrenci değerlendirmesi + konu, tek ekranda; altta sabit "Taslağı kaydet / Dersi tamamla".
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { MARK_LEGEND, markIcons } from "@/lib/topic-marks";
import { assignTopicAction, reopenLessonAction, saveSessionAction } from "../actions";

type Mark = "done" | "last" | "planned" | null;
type Topic = { id: string; title: string; steps: number; mark: Mark; homeworkAt: string | null };
type Course = { id: string; title: string; isPrimary: boolean; isAssigned: boolean; topics: Topic[] };
type Row = { id: string; name: string; status: string | null; note: string };

const STATUS = [
  { v: "PRESENT", label: "Var", on: "bg-green-600 border-green-600 text-white", dot: "bg-green-500" },
  { v: "LATE", label: "Geç", on: "bg-amber-500 border-amber-500 text-white", dot: "bg-amber-500" },
  { v: "ABSENT", label: "Yok", on: "bg-red-600 border-red-600 text-white", dot: "bg-red-500" },
  { v: "EXCUSED", label: "İzinli", on: "bg-sky-600 border-sky-600 text-white", dot: "bg-sky-500" },
] as const;
const ATTENDED = ["PRESENT", "LATE"];
const box = "rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900";
const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-zinc-500";
const field = "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

export function SessionForm(props: {
  lessonId: string;
  completedAt: string | null;
  completedLabel: string | null;
  courseLessonId: string | null;
  notes: string;
  rows: Row[];
  courses: Course[];
  nextId: string | null;
  groupSize: number;
  simul?: ReactNode; // sunucuda hazırlanan simultane formu (referanstaki sırayla içerikten önce)
}) {
  const { lessonId, courses } = props;
  const topicCourse = (tid: string | null) => courses.find((c) => c.topics.some((t) => t.id === tid))?.id;
  const [courseId, setCourseId] = useState(topicCourse(props.courseLessonId) ?? topicCourse(props.nextId) ?? courses.find((c) => c.isPrimary)?.id ?? courses[0]?.id ?? "");
  const [topicId, setTopicId] = useState<string>(props.courseLessonId ?? (props.completedAt ? "" : props.nextId) ?? "");
  const [notes, setNotes] = useState(props.notes);
  const [rows, setRows] = useState(props.rows);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const completed = !!props.completedAt;

  const snapshot = (t = topicId, n = notes, r = rows) => JSON.stringify([t, n, r.map((x) => [x.status, x.note])]);
  const [saved, setSaved] = useState(() => snapshot(props.courseLessonId ?? (props.completedAt ? "" : props.nextId) ?? "", props.notes, props.rows));
  const dirty = snapshot() !== saved;
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const course = courses.find((c) => c.id === courseId);
  const topic = useMemo(() => courses.flatMap((c) => c.topics).find((t) => t.id === topicId), [courses, topicId]);
  const counts = Object.fromEntries(STATUS.map((s) => [s.v, rows.filter((r) => r.status === s.v).length]));
  const attended = rows.filter((r) => r.status && ATTENDED.includes(r.status));
  const evaluated = attended.filter((r) => r.note.trim()).length;
  const unmarked = rows.filter((r) => !r.status).length;

  const setRow = (id: string, patch: Partial<Row>) => { setMsg(null); setRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r))); };

  const save = (complete: boolean) =>
    start(async () => {
      const res = await saveSessionAction(lessonId, { courseLessonId: topicId || null, notes, rows: rows.map((r) => ({ studentId: r.id, status: r.status, note: r.note })) }, complete);
      setMsg(res.error ? { ok: false, text: res.error } : { ok: true, text: res.success ?? "Kaydedildi." });
      if (!res.error) setSaved(snapshot());
    });
  const giveHomework = () =>
    start(async () => {
      if (!topicId) return;
      if (dirty) {
        const r = await saveSessionAction(lessonId, { courseLessonId: topicId, notes, rows: rows.map((x) => ({ studentId: x.id, status: x.status, note: x.note })) }, false);
        if (r.error) return setMsg({ ok: false, text: r.error });
        setSaved(snapshot());
      }
      const res = await assignTopicAction(lessonId, topicId);
      setMsg(res.error ? { ok: false, text: res.error } : { ok: true, text: "Konu sınıfa ödev olarak verildi (son tarih: 1 hafta sonra)." });
    });
  const reopen = () => start(async () => { const r = await reopenLessonAction(lessonId); setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: r.success ?? "" }); });

  const hint = msg
    ? msg.text
    : completed
      ? `Ders tamamlandı (${props.completedLabel}). Değişiklik yaparsan yeniden kaydet.`
      : unmarked
        ? `${unmarked} öğrencinin yoklaması işaretlenmedi.`
        : "Yoklama tamam: dersi tamamlayabilirsin. Değerlendirme notu isteğe bağlı.";

  return (
    <div className="flex flex-col gap-4 pb-2">
      {/* Özet */}
      <div className={`${box} flex flex-wrap items-center justify-between gap-4`}>
        <div className="flex flex-wrap items-center gap-2">
          {STATUS.map((s) => (
            <span key={s.v} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-2.5 py-1 text-xs dark:border-zinc-700">
              <span className={`size-2 rounded-full ${s.dot}`} />{s.label} <b className="tabular-nums">{counts[s.v]}</b>
            </span>
          ))}
          <span className={`ml-1 rounded-full px-2.5 py-1 text-xs font-medium ${completed ? "bg-green-600 text-white" : "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"}`}>
            {completed ? "✓ Tamamlandı" : "Taslak"}
          </span>
        </div>
        <div className="min-w-56 flex-1 sm:max-w-xs">
          <div className="flex justify-between text-xs text-zinc-500"><span>Değerlendirme</span><b className="tabular-nums">{evaluated}/{attended.length}</b></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div className="h-full bg-green-600 transition-all" style={{ width: `${attended.length ? (evaluated / attended.length) * 100 : 0}%` }} />
          </div>
        </div>
      </div>

      {props.simul}

      {/* Ders içeriği */}
      <section className={box}>
        <h2 className="mb-3 text-sm font-semibold">📖 Ders içeriği</h2>
        {courses.length === 0 ? (
          <p className="text-sm text-zinc-500">Henüz müfredat yok. <Link href="/mufredat" className="underline">Müfredat hazırla</Link></p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              <div>
                <span className={label}>Müfredat</span>
                <select value={courseId} onChange={(e) => { setCourseId(e.target.value); setTopicId(""); setMsg(null); }} className={field} aria-label="Müfredat">
                  {courses.some((c) => c.isAssigned) && (
                    <optgroup label="Bu sınıfın müfredatları">
                      {courses.filter((c) => c.isAssigned).map((c) => <option key={c.id} value={c.id}>{c.isPrimary ? "★ " : ""}{c.title}</option>)}
                    </optgroup>
                  )}
                  <optgroup label={courses.some((c) => c.isAssigned) ? "Diğer müfredatlar" : "Müfredatlar"}>
                    {courses.filter((c) => !c.isAssigned).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </optgroup>
                </select>
              </div>
              <div>
                <span className={label}>Konu</span>
                <div className="flex gap-2">
                  <select value={course?.topics.some((t) => t.id === topicId) ? topicId : ""} onChange={(e) => { setMsg(null); setTopicId(e.target.value); }} className={field} aria-label="Konu">
                    <option value="">— konu seç —</option>
                    {course?.topics.map((t, i) => (
                      <option key={t.id} value={t.id}>
                        {markIcons(t.mark, !!t.homeworkAt)}{t.mark || t.homeworkAt ? " " : ""}{i + 1}. {t.title}{t.id === props.nextId ? "  ▶ sıradaki" : ""}
                      </option>
                    ))}
                  </select>
                  {topicId && (
                    <Link href={`/sunum?ders=${topicId}&oturum=${lessonId}`} target="_blank" className="shrink-0 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
                      📺 Anlat
                    </Link>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-300">
                  {MARK_LEGEND.map(([icon, text]) => <span key={icon}>{icon} {text}</span>)}
                </div>
                {course && <p className="mt-1.5 text-xs text-zinc-500">{course.topics.length} konu · {course.topics.filter((t) => t.mark === "done" || t.mark === "last").length} işlendi</p>}
              </div>
              {topicId && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <button type="button" onClick={giveHomework} disabled={pending || !topic?.steps}
                    title={topic?.steps ? undefined : "Bu konuda henüz içerik (bölüm) yok; boş konu ödev verilemez"}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800">
                    📌 {topic?.homeworkAt ? "Tekrar ödev ver" : "Ödev olarak ver"}
                  </button>
                  {topic && !topic.steps && (
                    <span className="text-xs text-amber-600 dark:text-amber-400">
                      Bu konuda henüz içerik yok, ödev verilemez. <Link href={`/mufredat/ders/${topic.id}`} className="underline">İçerik ekle</Link>
                    </span>
                  )}
                  {topic?.homeworkAt && (
                    <span className="text-xs text-green-600 dark:text-green-400">
                      Ödev verildi · {new Date(topic.homeworkAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })} · {props.groupSize} öğrenci
                    </span>
                  )}
                </div>
              )}
            </div>
            <div>
              <span className={label}>Ne işledik</span>
              <textarea value={notes} onChange={(e) => { setMsg(null); setNotes(e.target.value); }} rows={6} maxLength={4000}
                placeholder="Bugün derste neler yaptınız? (sadece eğitmen ve yönetici görür)" className={field} />
            </div>
          </div>
        )}
      </section>

      {/* Yoklama ve değerlendirme */}
      <section className={box}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">👥 Yoklama ve değerlendirme</h2>
          {unmarked > 0 && (
            <button type="button" onClick={() => setRows((all) => all.map((r) => (r.status ? r : { ...r, status: "PRESENT" })))}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
              ✓ İşaretlenmemişleri “Var” yap
            </button>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="text-sm text-zinc-500">Sınıfta öğrenci yok.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {rows.map((r) => {
              return (
                <li key={r.id} className="grid gap-2 py-3 md:grid-cols-[12rem_auto_1fr] md:items-start">
                  <span className="pt-1.5 text-sm font-medium">{r.name}</span>
                  <div className="flex gap-1">
                    {STATUS.map((s) => (
                      <button key={s.v} type="button" aria-pressed={r.status === s.v} onClick={() => setRow(r.id, { status: s.v })}
                        className={`min-w-12 rounded-lg border px-2 py-1.5 text-xs font-medium transition ${r.status === s.v ? s.on : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"}`}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <textarea value={r.note} onChange={(e) => setRow(r.id, { note: e.target.value })} rows={1} maxLength={500}
                    placeholder={r.status && !ATTENDED.includes(r.status) ? "Not (isteğe bağlı)" : "Değerlendirme (isteğe bağlı): ne iyiydi, neye çalışmalı?"}
                    aria-label={`${r.name} değerlendirme`}
                    className={`${field} min-h-9 resize-y py-1.5`} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Sabit alt çubuk */}
      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
        <p className={`text-sm ${msg ? (msg.ok ? "text-green-600 dark:text-green-400" : "text-red-600") : "text-zinc-500"}`}>
          {!msg && !completed && unmarked ? "⚠ " : ""}{hint}
        </p>
        <div className="flex gap-2">
          {completed ? (
            <>
              <button type="button" onClick={reopen} disabled={pending}
                className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800">Taslağa çevir</button>
              <button type="button" onClick={() => save(true)} disabled={pending || !dirty}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50">{pending ? "Kaydediliyor…" : "Değişiklikleri kaydet"}</button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => save(false)} disabled={pending}
                className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800">{dirty ? "Taslağı kaydet" : "Kaydedildi"}</button>
              <button type="button" onClick={() => save(true)} disabled={pending}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50">{pending ? "Kaydediliyor…" : "✓ Dersi tamamla"}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
