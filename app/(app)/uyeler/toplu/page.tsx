import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { BulkImport } from "./bulk-import";

export const metadata: Metadata = { title: "Toplu öğrenci ekle — Kare64" };

export default function BulkPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/uyeler" className="text-sm text-zinc-500 hover:underline print:hidden">← Üyeler</Link>
      <h1 className="mt-3 text-2xl font-semibold">Toplu öğrenci ekle</h1>
      <Suspense fallback={<p className="mt-6 text-zinc-500">Yükleniyor…</p>}>
        <Guarded />
      </Suspense>
    </div>
  );
}

async function Guarded() {
  await requireRole([Role.ADMIN]);
  return <BulkImport />;
}
