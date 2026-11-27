import type { Metadata } from "next";
import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { Loading, PageTitle } from "../../ui";
import { BoardEditor } from "./board-editor";

export const metadata: Metadata = { title: "Tahta düzenleyici — Kare64" };
type Search = Promise<{ fen?: string }>;

// 14.2 Tahta düzenleyici
export default function EditorPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Tahta düzenleyici" back={["/analiz", "Analiz"]} />
      <Suspense fallback={<Loading />}>
        <Editor searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Editor({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const { fen } = await searchParams;
  const ok = fen && /^[pnbrqkPNBRQK1-8/]+ [wb] [KQkq-]+ /.test(fen) ? fen : undefined;
  return <BoardEditor initialFen={ok} canMakePuzzle={v.role === Role.ADMIN || v.role === Role.COACH} />;
}
