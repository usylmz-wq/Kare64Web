import { redirect } from "next/navigation";

type Params = Promise<{ id: string }>;

// 18.1 önizleme → 20.1'den beri Eğitim kütüphanesinde (eski bağlantılar çalışsın)
export default async function CoursePreviewPage({ params }: { params: Params }) {
  const { id } = await params;
  redirect(`/kutuphane/${id}`);
}
