// scripts/seed-level-openings.ts — Seviye açılışları: Turnuva (22.4) ve Uzman (22.3) dersleri.
// Çalıştır: npm run openings:levels                   → açılış kütüphanesi olan bütün kulüplere
//           npm run openings:levels -- --club <clubId>
//           npm run openings:levels -- --dry           → sadece doğrula, veritabanına yazmaz
// Kurallar:
//  - Aynı ad + aynı seviyede açılış varsa yeniden oluşturulmaz; bölümü yoksa bölümler eklenir
//    (Temel seviyede aynı adlı açılış olabilir, karışmaz; eğitmenin yazdıkları ezilmez).
//  - Hamleler chess.js ile doğrulanır; bir açılışın bölümlerinden biri hatalıysa o açılış hiç yazılmaz.
//  - "★" ile başlayan açıklama, öğrencinin rengindeki hamleyse "Sına" modunda yıldızlı hamle olur.

import { PrismaClient } from "@prisma/client";
import { parseChapterPgn } from "../lib/opening-chapter";
import { ChapterKind, OpeningLevel, Role } from "../lib/constants";
import { MASTER_OPENINGS, type SeedOpening } from "./master-openings-data";
import { ADVANCED_OPENINGS } from "./advanced-openings-data";

const prisma = new PrismaClient();

const SETS: { level: OpeningLevel; openings: SeedOpening[] }[] = [
  { level: OpeningLevel.ADVANCED, openings: ADVANCED_OPENINGS },
  { level: OpeningLevel.MASTER, openings: MASTER_OPENINGS },
];

function arg(name: string) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

type Built = { title: string; moves: string; comments: string; stars: string };

// Bölümleri doğrula ve kayda hazırla; hata varsa mesaj listesi döner
function build(o: SeedOpening): { ok: true; chapters: Built[] } | { ok: false; errors: string[] } {
  const side = o.color === "b" ? 1 : 0;
  const chapters: Built[] = [];
  const errors: string[] = [];
  for (const ch of o.chapters) {
    const r = parseChapterPgn(ch.pgn);
    if (!r.ok) { errors.push(`${ch.title}: ${r.error}`); continue; }
    const stars: number[] = [];
    const wrong: number[] = [];
    const comments = r.data.comments.map((c, k) => {
      if (!c.startsWith("★")) return c;
      const ply = k - 1; // comments[k] = k. yarım hamleden sonra
      (ply >= 0 && ply % 2 === side ? stars : wrong).push(ply);
      return c.replace(/^★\s*/, "");
    });
    if (wrong.length) errors.push(`${ch.title}: rakibin hamlesinde ★ (yarım hamle ${wrong.join(",")})`);
    chapters.push({ title: ch.title, moves: r.data.moves.join(" "), comments: JSON.stringify(comments), stars: stars.join(" ") });
  }
  return errors.length ? { ok: false, errors } : { ok: true, chapters };
}

async function main() {
  const dry = process.argv.includes("--dry");
  const built = SETS.flatMap(({ level, openings }) => openings.map((o) => ({ level, o, r: build(o) })));
  let bad = 0;
  for (const { o, r } of built) if (!r.ok) { bad++; for (const e of r.errors) console.error(`✗ ${o.name} / ${e}`); }
  if (dry) {
    for (const { level, openings } of SETS) console.log(`${level}: ${openings.length} açılış, ${openings.reduce((n, o) => n + o.chapters.length, 0)} bölüm`);
    console.log(bad ? `${bad} sorunlu açılış` : "Hepsi geçerli.");
    return;
  }

  // Hedef kulüpler: --club ya da açılış kütüphanesi olan kulüpler
  const clubArg = arg("--club");
  const clubIds = clubArg ? [clubArg] : (await prisma.opening.findMany({ select: { clubId: true }, distinct: ["clubId"] })).map((x) => x.clubId);

  let created = 0, filled = 0, skipped = 0;
  for (const clubId of clubIds) {
    const admin = await prisma.clubMember.findFirst({ where: { clubId, role: Role.ADMIN, isActive: true }, select: { userId: true } });
    if (!admin) { console.error(`✗ ${clubId}: kulüp yöneticisi yok, atlandı`); continue; }
    for (const { level, o, r } of built) {
      if (!r.ok) continue;
      const existing = await prisma.opening.findFirst({ where: { clubId, name: o.name, level }, select: { id: true, _count: { select: { chapters: true } } } });
      if (existing && existing._count.chapters > 0) { skipped++; continue; }
      const openingId = existing
        ? existing.id
        : (await prisma.opening.create({ data: { clubId, name: o.name, color: o.color, level, description: o.description, createdById: admin.userId }, select: { id: true } })).id;
      if (existing) filled++; else created++;
      await prisma.openingChapter.createMany({
        data: r.chapters.map((c, order) => ({ openingId, title: c.title, kind: ChapterKind.VARIANT, moves: c.moves, comments: c.comments, stars: c.stars, order })),
      });
    }
  }
  console.log(`Yeni açılış: ${created} · bölümü eklenen: ${filled} · atlanan (zaten vardı): ${skipped} · hatalı: ${bad}`);
}

main().finally(() => prisma.$disconnect());
