"use client";
// 3.2 Toplu öğrenci ekleme: Excel'den yapıştır veya CSV yükle → önizle → kaydet.
// Ayrıştırma tarayıcıda (önizleme için); sunucu kaydetmeden önce her satırı yeniden doğrular.

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { bulkAddStudents, type BulkState } from "../actions";
import { inputClass, primaryButtonClass } from "../../ui";

type Row = { name: string; birthYear: string; problem?: string };
const THIS_YEAR = new Date().getFullYear();

// Excel'den kopyalanan hücreler TAB ile, CSV virgül veya noktalı virgül ile ayrılır
function parse(text: string): Row[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows = lines.map((line) => {
    const sep = line.includes("\t") ? "\t" : line.includes(";") ? ";" : ",";
    const [name = "", birthYear = ""] = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
    return { name, birthYear };
  });
  // İlk satır başlık mı? ("Ad Soyad", "İsim" ...)
  if (rows[0] && /^(ad|ad soyad|adı soyadı|isim|name|öğrenci)/i.test(rows[0].name)) rows.shift();
  return rows.map((r) => {
    let problem: string | undefined;
    if (r.name.length < 2) problem = "Ad eksik";
    else if (r.birthYear && !(Number.isInteger(+r.birthYear) && +r.birthYear >= 1920 && +r.birthYear <= THIS_YEAR))
      problem = "Doğum yılı geçersiz";
    return { ...r, problem };
  });
}

export function BulkImport() {
  const [text, setText] = useState("");
  const rows = useMemo(() => parse(text), [text]);
  const problems = rows.filter((r) => r.problem).length;
  const [state, action, pending] = useActionState<BulkState, FormData>(bulkAddStudents, {});

  if (state.created) {
    return (
      <div className="mt-6">
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950/50 dark:text-green-300">
          {state.created.length} öğrenci eklendi. Şifreler bir daha gösterilmeyecek: bu listeyi yazdır veya kopyala.
          Öğrenciler ilk girişte kendi şifrelerini belirleyecek.
        </p>
        <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-900">
              <tr><th className="px-4 py-2">Ad soyad</th><th className="px-4 py-2">Kullanıcı adı</th><th className="px-4 py-2">Geçici şifre</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 font-mono dark:divide-zinc-800">
              {state.created.map((c) => (
                <tr key={c.username}><td className="px-4 py-2 font-sans">{c.name}</td><td className="px-4 py-2">{c.username}</td><td className="px-4 py-2">{c.password}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex gap-3 print:hidden">
          <button onClick={() => window.print()} className={primaryButtonClass}>Yazdır</button>
          <Link href="/uyeler" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-700">Üyelere dön</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 flex flex-col gap-4">
      <div className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        <p className="font-medium text-zinc-900 dark:text-zinc-100">Nasıl?</p>
        <p className="mt-1">
          Excel&apos;de <b>Ad Soyad</b> ve (isteğe bağlı) <b>Doğum yılı</b> sütunlarını seç, kopyala ve aşağıya yapıştır.
          Ya da bu iki sütunlu bir <b>.csv</b> dosyası yükle. Kullanıcı adları ve geçici şifreler otomatik üretilir.
        </p>
      </div>

      <input
        type="file"
        accept=".csv,.txt,text/csv"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file) setText(await file.text());
        }}
        className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-100 file:px-3 file:py-2 file:text-sm file:font-medium dark:file:bg-zinc-800"
      />
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        placeholder={"Ali Yılmaz\t2014\nZeynep Kaya\t2015"}
        className={`${inputClass} font-mono`}
      />

      {rows.length > 0 && (
        <>
          <div className="max-h-96 overflow-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-900">
                <tr><th className="px-4 py-2">#</th><th className="px-4 py-2">Ad soyad</th><th className="px-4 py-2">Doğum yılı</th><th className="px-4 py-2"></th></tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {rows.map((r, i) => (
                  <tr key={i} className={r.problem ? "bg-red-50 dark:bg-red-950/40" : ""}>
                    <td className="px-4 py-1.5 text-zinc-400">{i + 1}</td>
                    <td className="px-4 py-1.5">{r.name}</td>
                    <td className="px-4 py-1.5">{r.birthYear || "—"}</td>
                    <td className="px-4 py-1.5 text-red-600 dark:text-red-400">{r.problem}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form action={action} className="flex flex-wrap items-center gap-3">
            <input type="hidden" name="rows" value={JSON.stringify(rows.map(({ name, birthYear }) => ({ name, birthYear })))} />
            <button type="submit" disabled={pending || problems > 0} className={primaryButtonClass}>
              {pending ? "Kaydediliyor…" : `${rows.length} öğrenciyi kaydet`}
            </button>
            {problems > 0 && <span className="text-sm text-red-600 dark:text-red-400">{problems} satırda sorun var, düzelt.</span>}
            {state.error && <span className="text-sm text-red-600 dark:text-red-400">{state.error}</span>}
          </form>
        </>
      )}
    </div>
  );
}
