"use client";

// 23.1 Müfredat atama panosu: üstte müfredat kartları, altta sınıf tablosu.
// Değişiklikler önce ekranda tutulur; "Kaydet" yalnızca değişen sınıfları sunucuya gönderir (yetki sunucuda).
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { saveCourseMatrixAction } from "../../siniflar/actions";

export type BoardCourse = { id: string; title: string; lessons: number; steps: number };
export type BoardGroup = { id: string; name: string; level: string | null; coach: string | null; students: number };
type Row = { ids: string[]; primary: string | null };
type Rows = Record<string, Row>;

const same = (a: Row, b: Row) => a.primary === b.primary && a.ids.length === b.ids.length && a.ids.every((x) => b.ids.includes(x));

function withCourse(r: Row, id: string): Row {
  if (r.ids.includes(id)) return r;
  return { ids: [...r.ids, id], primary: r.primary ?? id };
}
function withoutCourse(r: Row, id: string): Row {
  const ids = r.ids.filter((x) => x !== id);
  return { ids, primary: r.primary === id ? (ids[0] ?? null) : r.primary };
}

export function AssignBoard({ courses, groups, initial }: { courses: BoardCourse[]; groups: BoardGroup[]; initial: Rows }) {
  const [base, setBase] = useState<Rows>(initial);
  const [rows, setRows] = useState<Rows>(initial);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [coach, setCoach] = useState("");
  const [show, setShow] = useState<"all" | "none" | "changed">("all");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const row = (gid: string) => rows[gid] ?? { ids: [], primary: null };
  const dirty = groups.filter((g) => !same(row(g.id), base[g.id] ?? { ids: [], primary: null })).map((g) => g.id);
  const title = useMemo(() => new Map(courses.map((c) => [c.id, c.title])), [courses]);
  const coaches = [...new Set(groups.map((g) => g.coach).filter(Boolean))] as string[];

  // Kaydedilmemiş değişiklik varken sayfadan çıkarken uyar
  useEffect(() => {
    if (!dirty.length) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty.length]);

  const visible = groups.filter((g) => {
    if (q && !g.name.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr"))) return false;
    if (coach && g.coach !== coach) return false;
    if (show === "none" && row(g.id).ids.length) return false;
    if (show === "changed" && !dirty.includes(g.id)) return false;
    return true;
  });
  const countByCourse = (cid: string) => groups.filter((g) => row(g.id).ids.includes(cid)).length;

  const update = (gid: string, fn: (r: Row) => Row) => {
    setMsg(null);
    setRows((all) => ({ ...all, [gid]: fn(all[gid] ?? { ids: [], primary: null }) }));
  };

  // Kart tıklaması: seçili sınıfların hepsinde varsa çıkar, yoksa hepsine ekle
  const bulk = (cid: string) => {
    if (!selected.size) return;
    const ids = [...selected];
    const allHave = ids.every((gid) => row(gid).ids.includes(cid));
    setMsg(null);
    setRows((all) => {
      const next = { ...all };
      for (const gid of ids) next[gid] = (allHave ? withoutCourse : withCourse)(next[gid] ?? { ids: [], primary: null }, cid);
      return next;
    });
  };

  const save = () =>
    start(async () => {
      const fd = new FormData();
      for (const gid of dirty) {
        const r = row(gid);
        fd.append("g", gid);
        for (const id of r.ids) fd.append(`c:${gid}`, id);
        if (r.primary) fd.append(`p:${gid}`, r.primary);
      }
      const res = await saveCourseMatrixAction({}, fd);
      if (res.error) setMsg({ ok: false, text: res.error });
      else {
        setBase(rows);
        setMsg({ ok: true, text: `${dirty.length} sınıfın müfredatı kaydedildi.` });
      }
    });

  const allVisibleSelected = visible.length > 0 && visible.every((g) => selected.has(g.id));

  return (
    <div className="flex flex-col gap-4">
      {/* Başlık + kaydet */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/mufredat" className="text-sm text-zinc-500 hover:underline">← Müfredat</Link>
          <h1 className="mt-1 text-2xl font-bold">Müfredat atama</h1>
          <p className="text-sm text-zinc-500">Kulübünün müfredatlarını sınıflara dağıt. Bir sınıfın birden çok müfredatı olabilir; ★ ana müfredattır.</p>
        </div>
        <div className="flex items-center gap-2">
          {msg && <span className={`text-sm ${msg.ok ? "text-brand" : "text-red-600"}`}>{msg.text}</span>}
          <button type="button" disabled={!dirty.length || pending} onClick={() => { setRows(base); setMsg(null); }}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800">
            Vazgeç
          </button>
          <button type="button" disabled={!dirty.length || pending} onClick={save}
            className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-40">
            {pending ? "Kaydediliyor…" : `Değişiklikleri kaydet${dirty.length ? ` (${dirty.length})` : ""}`}
          </button>
        </div>
      </div>

      {/* Müfredat kartları */}
      <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="mb-2 text-xs text-zinc-500">
          {selected.size
            ? <>📌 <b>{selected.size} sınıf seçili</b>: bir karta tıkla → seçili sınıfların hepsine ekle (hepsinde varsa çıkar).</>
            : "Tablodan sınıf seçip bir karta tıklarsan o müfredat seçili sınıfların hepsine eklenir."}
        </p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
          {courses.map((c) => {
            const n = countByCourse(c.id);
            return (
              <li key={c.id}>
                <button type="button" onClick={() => bulk(c.id)} disabled={!selected.size}
                  className={`flex h-full w-full flex-col items-start rounded-lg border p-2.5 text-left transition enabled:hover:border-brand disabled:cursor-default ${n ? "border-brand ring-1 ring-brand" : "border-zinc-200 dark:border-zinc-800"}`}>
                  <span className="text-xs font-semibold leading-snug">{c.title}</span>
                  <span className="mt-0.5 text-[11px] text-zinc-500">{c.lessons} konu · {c.steps} bölüm</span>
                  <span className={`mt-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${n ? "bg-brand text-white" : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800"}`}>{n} sınıf</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Araç çubuğu */}
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 Sınıf ara…" aria-label="Sınıf ara"
          className="min-w-48 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900" />
        <select value={coach} onChange={(e) => setCoach(e.target.value)} aria-label="Eğitmen"
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900">
          <option value="">Tüm eğitmenler</option>
          {coaches.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={show} onChange={(e) => setShow(e.target.value as typeof show)} aria-label="Göster"
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900">
          <option value="all">Tüm sınıflar</option>
          <option value="none">Müfredatı olmayanlar</option>
          <option value="changed">Kaydedilmemiş değişiklikler</option>
        </select>
      </div>

      {/* Sınıf tablosu */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead className="border-b border-zinc-200 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
            <tr>
              <th className="w-10 px-3 py-3">
                <input type="checkbox" className="size-4" aria-label="Görünen sınıfların hepsini seç" checked={allVisibleSelected}
                  onChange={() => setSelected(allVisibleSelected ? new Set() : new Set(visible.map((g) => g.id)))} />
              </th>
              <th className="px-3 py-3 font-medium">Sınıf</th>
              <th className="px-3 py-3 font-medium">Eğitmen</th>
              <th className="w-1/2 px-3 py-3 font-medium">Müfredatlar</th>
              <th className="px-3 py-3 text-right font-medium">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {visible.map((g) => {
              const r = row(g.id);
              const changed = dirty.includes(g.id);
              const ordered = r.primary ? [r.primary, ...r.ids.filter((x) => x !== r.primary)] : r.ids;
              return (
                <tr key={g.id} className={selected.has(g.id) ? "bg-brand/5" : ""}>
                  <td className="px-3 py-3 align-top">
                    <input type="checkbox" className="mt-1 size-4" aria-label={`${g.name} seç`} checked={selected.has(g.id)}
                      onChange={() => setSelected((s) => { const n = new Set(s); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n; })} />
                  </td>
                  <td className="px-3 py-3 align-top">
                    <Link href={`/siniflar/${g.id}`} className="font-medium hover:underline">{g.name}</Link>
                    <span className="block text-xs text-zinc-500">{[g.level, `${g.students} öğrenci`].filter(Boolean).join(" · ")}</span>
                  </td>
                  <td className="px-3 py-3 align-top text-zinc-600 dark:text-zinc-400">{g.coach ?? "—"}</td>
                  <td className="px-3 py-2 align-top">
                    <CoursePicker courses={courses} row={r} label={r.ids.length === 0 ? "Müfredat seç…" : r.ids.length === 1 ? title.get(r.ids[0]) ?? "" : `${r.ids.length} müfredat`}
                      onToggle={(cid) => update(g.id, (x) => (x.ids.includes(cid) ? withoutCourse(x, cid) : withCourse(x, cid)))} />
                    {ordered.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {ordered.map((cid) => {
                          const isPrimary = cid === r.primary;
                          return (
                            <span key={cid} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${isPrimary ? "border-brand bg-brand font-medium text-white" : "border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"}`}>
                              <button type="button" title={isPrimary ? "Ana müfredat" : "Ana müfredat yap"} onClick={() => update(g.id, (x) => ({ ...x, primary: cid }))}
                                className={isPrimary ? "" : "text-zinc-400 hover:text-brand"}>★</button>
                              {title.get(cid)}
                              <button type="button" aria-label={`${title.get(cid)} kaldır`} onClick={() => update(g.id, (x) => withoutCourse(x, cid))}
                                className={`ml-0.5 hover:text-red-500 ${isPrimary ? "text-white/70" : "text-zinc-400"}`}>×</button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right align-top">
                    {changed ? (
                      <span className="rounded-full border border-amber-500 px-2 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">● değişti</span>
                    ) : r.ids.length ? (
                      <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{r.ids.length} müfredat</span>
                    ) : (
                      <span className="text-xs text-amber-600">atanmadı</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr><td colSpan={5} className="px-3 py-6 text-center text-sm text-zinc-500">Bu filtreye uyan sınıf yok.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-zinc-500">Pasif sınıflar burada görünmez. Ana müfredat kaldırılırsa sınıfın kalan ilk müfredatı ana olur.</p>
    </div>
  );
}

// Satırdaki açılır çoklu seçim
function CoursePicker({ courses, row, label, onToggle }: { courses: BoardCourse[]; row: Row; label: string; onToggle: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);
  const list = courses.filter((c) => !q || c.title.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr")));
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-left text-sm hover:border-brand dark:border-zinc-700 dark:bg-zinc-800/60">
        <span className={row.ids.length ? "font-medium" : "text-zinc-400"}>📚 {label}</span>
        <span className="text-xs text-zinc-400">{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="absolute left-0 right-0 z-20 mt-1 rounded-lg border border-zinc-200 bg-white p-2 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          {courses.length > 6 && (
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Müfredat ara…"
              className="mb-1.5 w-full rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900" />
          )}
          <ul className="max-h-64 overflow-y-auto">
            {list.map((c) => (
              <li key={c.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
                  <input type="checkbox" className="size-4" checked={row.ids.includes(c.id)} onChange={() => onToggle(c.id)} />
                  <span className="flex-1">{c.title}</span>
                  {row.primary === c.id && <span className="rounded-full bg-brand px-1.5 text-[11px] text-white">★ ana</span>}
                  <span className="text-xs text-zinc-400">{c.lessons} konu</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
