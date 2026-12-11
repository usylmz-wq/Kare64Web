// scripts/seed-course-content.ts — Örnek müfredatların boş konularına bölümler (anlatım, soru, mini oyun).
// Çalıştır: npm run courses:content                 → adı eşleşen bütün kulüplerdeki boş konulara
//           npm run courses:content -- --club <id>  → tek kulüp
//           npm run courses:content -- --dry        → sadece doğrula, veritabanına yazmaz
//           npm run courses:content -- --replace "Anaokulu/Taşların adları"
//                                                  → o konunun bölümlerini silip yeniden yazar (dikkat!)
// Kurallar:
//  - Bölümü olan konu atlanır (eğitmenin yazdıkları ezilmez; iki kez çalıştırmak çift kayıt yapmaz).
//  - Her bölüm uygulamanın kendi kuralıyla doğrulanır (validateStep: pozisyon, hamleler, oyun ayarları);
//    hatalı bölüm varsa o konu hiç yazılmaz ve hata yazdırılır.
//  - Hamleler SAN yazılır, chess.js ile UCI'ye çevrilir.

import { Chess } from "chess.js";
import { prisma } from "../lib/tenant-db";
import { validateStep, type StepInput } from "../lib/courses";
import { illegalCheck } from "../lib/learn/types";
import { CONTENT, type ContentStep } from "./course-content-data";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

// SAN dizisini oyna → UCI. Hatalı hamlede açıklayıcı hata fırlatır.
function sanToUci(chess: Chess, san: string | undefined): string[] {
  const out: string[] = [];
  for (const m of (san ?? "").split(/\s+/).filter(Boolean)) {
    let mv;
    try {
      mv = chess.move(m);
    } catch {
      throw new Error(`oynanamayan hamle "${m}" (${chess.fen()})`);
    }
    out.push(mv.from + mv.to + (mv.promotion ?? ""));
  }
  return out;
}

// İçerik adımı → uygulamanın kaydettiği biçim (StepInput)
export function toInput(s: ContentStep): StepInput {
  if ("data" in s) return { type: s.type, title: s.title, text: s.text, fen: "", moves: "", data: JSON.stringify(s.data) };
  const chess = new Chess(s.fen ?? START_FEN);
  sanToUci(chess, s.pre);
  const fen = chess.fen();
  if (illegalCheck(fen)) throw new Error("sırası olmayan şah tehdit altında");
  const moves = sanToUci(chess, s.san);
  return { type: s.type, title: s.title, text: s.text, fen, moves: moves.join(" ") };
}

function prepare(key: string): StepInput[] {
  return CONTENT[key].map((s, i) => {
    let input: StepInput;
    try {
      input = toInput(s);
    } catch (e) {
      throw new Error(`${key} · ${i + 1}. bölüm "${s.title}": ${(e as Error).message}`);
    }
    const err = validateStep(input);
    if (err) throw new Error(`${key} · ${i + 1}. bölüm "${s.title}": ${err}`);
    return input;
  });
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes("--dry");
  const clubId = args.includes("--club") ? args[args.indexOf("--club") + 1] : null;
  const replace = new Set(args.flatMap((a, i) => (args[i - 1] === "--replace" ? [a] : [])));

  // 1) Önce bütün içeriği doğrula
  const prepared = new Map<string, StepInput[]>();
  let bad = 0;
  for (const key of Object.keys(CONTENT)) {
    try {
      prepared.set(key, prepare(key));
    } catch (e) {
      bad++;
      console.error("✗", (e as Error).message);
    }
  }
  console.log(`Doğrulama: ${prepared.size} konu hazır, ${bad} konuda hata.`);
  if (dry) return;

  // 2) Eşleşen konulara yaz (kulüp verisi: course.clubId üzerinden süzülür)
  let added = 0, skipped = 0;
  for (const [key, steps] of prepared) {
    const [courseTitle, lessonTitle] = key.split("/");
    const lessons = await prisma.courseLesson.findMany({
      where: { title: lessonTitle, course: { title: courseTitle, ...(clubId ? { clubId } : {}) } },
      select: { id: true, course: { select: { club: { select: { name: true } } } }, _count: { select: { steps: true } } },
    });
    for (const l of lessons) {
      const where = `${l.course.club.name} · ${key}`;
      if (l._count.steps > 0) {
        if (!replace.has(key)) {
          skipped++;
          console.log(`- atlandı (zaten ${l._count.steps} bölüm var): ${where}`);
          continue;
        }
        await prisma.courseStep.deleteMany({ where: { courseLessonId: l.id } }); // öğrenci ilerlemesi de silinir (Cascade)
        console.log(`! eski bölümler silindi: ${where}`);
      }
      await prisma.courseStep.createMany({
        data: steps.map((s, order) => ({
          courseLessonId: l.id, order, type: s.type, title: s.title, text: s.text || null,
          // Oyun bölümünde pozisyon ayarlardan gelir (uygulamadaki saveStep ile aynı)
          fen: s.data ? gameFen(s.data) : s.fen,
          moves: s.moves,
          data: s.data ?? null,
        })),
      });
      added++;
      console.log(`+ ${steps.length} bölüm: ${where}`);
    }
  }
  console.log(`Bitti: ${added} konu dolduruldu, ${skipped} konu atlandı.`);
}

function gameFen(data: string) {
  const d = JSON.parse(data);
  return d.fen ?? d.positions?.[0]?.fen ?? "8/8/8/8/8/8/8/8 w - - 0 1";
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
