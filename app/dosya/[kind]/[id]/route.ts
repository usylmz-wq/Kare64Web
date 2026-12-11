// GET /dosya/<tür>/<id> — yüklenen dosyayı indir (materyal, ödev eki, ödev teslimi).
// Dosyalar public/ dışında; burada oturum + kulüp + görünürlük kontrolü yapılır.

import { getSession } from "@/lib/auth";
import { getActiveClubForRoute } from "@/lib/route-auth";
import { contentWhere } from "@/lib/content";
import { canReadSubmission, findAssignment } from "@/lib/assignments";
import { dbForClub } from "@/lib/tenant-db";
import { readStoredFile } from "@/lib/storage";
import { Role } from "@/lib/constants";
import { findChapter } from "@/lib/openings";
import { stepHasAudio } from "@/lib/courses";

type Viewer = NonNullable<Awaited<ReturnType<typeof getActiveClubForRoute>>>;

// URL'deki tür → depolama klasörü + bu kişi bu kaydı görebilir mi?
const KINDS: Record<string, [string, (v: Viewer, id: string) => Promise<boolean>]> = {
  materyal: [
    "materials",
    async (v, id) =>
      !!(await dbForClub(v.clubId).material.findFirst({ where: { AND: [{ id }, await contentWhere(v)] }, select: { id: true } })),
  ],
  odev: ["assignments", async (v, id) => !!(await findAssignment(v, id))],
  teslim: ["submissions", (v, id) => canReadSubmission(v, id)],
  // 19.4 Açılış bölümünün ses kaydı: açılışları gören roller (veli değil), bölüm bu kulübün
  "acilis-ses": ["openingaudio", async (v, id) => v.role !== Role.PARENT && !!(await findChapter(v.clubId, id))?.audioName],
  // 20.2 Müfredat anlatım bölümünün ses kaydı
  "ders-ses": ["courseaudio", async (v, id) => v.role !== Role.PARENT && (await stepHasAudio(v.clubId, id))],
};

export async function GET(req: Request, ctx: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await ctx.params;
  const entry = KINDS[kind];
  if (!entry) return new Response("Bulunamadı", { status: 404 });

  const session = await getSession();
  if (!session) return new Response("Giriş gerekli", { status: 401 });
  const viewer = await getActiveClubForRoute(session);
  if (!viewer) return new Response("Yetkisiz", { status: 403 });
  if (!(await entry[1](viewer, id))) return new Response("Bulunamadı", { status: 404 });

  const file = await readStoredFile(entry[0], viewer.clubId, id);
  if (!file) return new Response("Dosya bulunamadı", { status: 404 });

  const inline = file.type === "application/pdf" || file.type.startsWith("image/") || file.type.startsWith("audio/");
  const base = {
    "Content-Type": file.type,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  };
  // Ses/video ileri sarma için tarayıcı parça ister (Range: bytes=başlangıç-bitiş) → 206
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  const size = file.data.length;
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    return new Response(new Uint8Array(file.data.subarray(start, end + 1)), {
      status: 206,
      headers: { ...base, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(new Uint8Array(file.data), {
    headers: {
      ...base,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    },
  });
}
