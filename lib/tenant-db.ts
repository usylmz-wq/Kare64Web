// lib/tenant-db.ts
// Kulüp verilerinin birbirine karışmasını engelleyen Prisma sarmalayıcısı.
//
// Kullanım (her istekte, giriş yapan kullanıcının aktif kulübüyle):
//   const db = dbForClub(session.clubId);
//   const groups = await db.group.findMany();          // otomatik: WHERE clubId = ...
//   await db.announcement.create({ data: { title, body, authorId } }); // clubId otomatik eklenir
//
// Not: findUnique/update/delete'e clubId eklenebilmesi Prisma 5+ gerektirir.

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// clubId kolonu zorunlu olan modeller
const TENANT_MODELS = new Set([
  "ClubMember",
  "Group",
  "Lesson",
  "Assignment",
  "Submission",
  "PuzzleAttempt",
  "PuzzleRun",
  "Tournament",
  "Game",
  "RatingHistory",
  "Announcement",
  "Material",
  "Payment",
  "StarAward",
  "MonthlyHonor",
  "Course",
  "Opening",
  "Simul",
  "CourseStepDone",
  "OpeningChapterResult",
  "ReportNote",
  "ExamAttempt",
]);
// Puzzle bilinçli olarak listede yok: clubId = null olan ortak havuzu da
// görmesi gerektiği için sorgularda elle şu filtre kullanılır:
//   where: { OR: [{ clubId }, { clubId: null }] }

const WHERE_OPS = new Set([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "findUnique",
  "findUniqueOrThrow",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "delete",
  "deleteMany",
]);

export function dbForClub(clubId: string) {
  if (!clubId) throw new Error("dbForClub: clubId boş olamaz");

  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!TENANT_MODELS.has(model)) return query(args);

          // Prisma'nın her model için farklı tipleri var; burada sadece where/data/create alanlarına dokunuyoruz
          type Row = Record<string, unknown>;
          const a = (args ?? {}) as { where?: Row; data?: Row | Row[]; create?: Row };

          if (WHERE_OPS.has(operation)) {
            a.where = { ...a.where, clubId };
          } else if (operation === "create") {
            a.data = { ...a.data, clubId };
          } else if (operation === "createMany") {
            const rows = Array.isArray(a.data) ? a.data : [a.data];
            a.data = rows.map((d) => ({ ...d, clubId }));
          } else if (operation === "upsert") {
            a.where = { ...a.where, clubId };
            a.create = { ...a.create, clubId };
          }

          return query(a as typeof args);
        },
      },
    },
  });
}

// Kullanıcının bu kulüpte hangi rolde olduğunu döner (yoksa null → erişim yok)
export async function getMembership(userId: string, clubId: string) {
  return prisma.clubMember.findUnique({
    where: { clubId_userId: { clubId, userId } },
  });
}
