import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "KVKK Aydınlatma Metni — Kare64" };

// 11.5 Aydınlatma metni (giriş yapmadan açılır).
// ŞABLONDUR: kulüp kendi unvanı/iletişim bilgisiyle doldurmalı ve bir hukukçuya kontrol ettirmeli.
export default function KvkkPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/giris" className="text-sm text-zinc-500 hover:underline">← Girişe dön</Link>
      <h1 className="mt-4 text-2xl font-semibold">Kişisel Verilerin Korunması — Aydınlatma Metni</h1>
      <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
        Bu metin bir şablondur. Kulüp, kendi bilgileriyle doldurup yayına almadan önce hukuki kontrolden geçirmelidir.
      </p>
      <div className="mt-6 flex flex-col gap-5 text-sm leading-relaxed [&_h2]:text-base [&_h2]:font-semibold">
        <section>
          <h2>1. Veri sorumlusu</h2>
          <p>6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) kapsamında veri sorumlusu, üyesi olduğunuz satranç kulübüdür ([Kulüp unvanı], [adres], [e-posta]).</p>
        </section>
        <section>
          <h2>2. İşlenen veriler</h2>
          <p>Kimlik (ad soyad, doğum yılı), hesap (kullanıcı adı, şifrenin geri çevrilemez özeti), eğitim faaliyeti (sınıf, ders yoklaması, ödev teslimleri, bulmaca denemeleri, oyun ve turnuva kayıtları, kulüp puanı, eğitmenin verdiği yıldızlar ve sebepleri), varsa aidat ödeme durumu ve veli–öğrenci bağlantısı. Gereğinden fazla veri toplanmaz; e-posta, telefon veya T.C. kimlik numarası istenmez.</p>
        </section>
        <section>
          <h2>3. Amaç ve hukuki sebep</h2>
          <p>Satranç eğitiminin yürütülmesi, derslerin ve devamın takibi, ödev ve turnuvaların düzenlenmesi, aidatların takibi. Hukuki sebep: üyelik sözleşmesinin ifası (KVKK m.5/2-c), veri sorumlusunun meşru menfaati (m.5/2-f) ve 18 yaşından küçükler için velinin açık rızası (m.5/1).</p>
        </section>
        <section>
          <h2>4. Aktarım</h2>
          <p>Veriler üçüncü kişilere satılmaz veya pazarlama amacıyla aktarılmaz. Sistem yalnızca kulübün yetkili kişileri (yönetici, eğitmen) ve ilgili veliler tarafından görülebilir. Barındırma hizmeti [sunucu sağlayıcısı, ülke] üzerinden sağlanır.</p>
        </section>
        <section>
          <h2>5. Saklama süresi</h2>
          <p>Üyelik süresince ve üyelik bitiminden sonra [süre] boyunca saklanır; sonrasında silinir veya anonim hale getirilir. Yedekler en fazla 14 gün tutulur.</p>
        </section>
        <section>
          <h2>6. Haklarınız (KVKK m.11)</h2>
          <p>Verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini veya silinmesini isteme, işlemenin amacını öğrenme ve itiraz etme haklarınız vardır. Talebinizi kulüp yönetimine iletebilirsiniz; silme talebinde hesabınızdaki kişisel veriler geri dönüşsüz olarak silinir (anonimleştirilir).</p>
        </section>
      </div>
    </main>
  );
}
