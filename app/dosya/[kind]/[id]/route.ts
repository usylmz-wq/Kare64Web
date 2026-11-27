// GET /dosya/<tür>/<id> — yüklenen dosyayı indir (materyal, ödev eki, ödev teslimi).
// Dosyalar public/ dışında; burada oturum + kulüp + görünürlük kontrolü yapılır.

import { getSession } from "@/lib/auth";
import { getActiveClubForRoute } from "@/lib/route-auth";
import { contentWhere } from "@/lib/content";
import { canReadSubmission, findAssignment } from "@/lib/assignments";
import { dbForClub } from "@/lib/tenant-db";
import { readStoredFile } from "@/lib/storage";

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
};

export async function GET(_req: Request, ctx: { params: Promise<{ kind: string; id: string }> }) {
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

  const inline = file.type === "application/pdf" || file.type.startsWith("image/");
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
