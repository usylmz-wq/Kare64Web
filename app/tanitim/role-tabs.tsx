"use client";
// "Kimin için?" bölümü: dört rolün sekmeli anlatımı
import { useState } from "react";

const ROLES = [
  {
    id: "admin", label: "Kulüp yöneticisi", title: "Kulübü tek ekrandan yönetin",
    items: [
      "Öğrencileri Excel'den toplu ekleyin, kullanıcı adı ve şifreler otomatik oluşsun",
      "Sınıfları, eğitmenleri ve haftalık ders programını planlayın",
      "Aidat dönemlerini açın, kimin ödediğini ve borçluları anında görün",
      "Duyurularınızı tüm kulübe ya da tek bir sınıfa gönderin",
      "Devam raporları ve öğrenci ilerlemesiyle velilere net bilgi verin",
    ],
  },
  {
    id: "coach", label: "Eğitmen", title: "Derse odaklanın, takibi sisteme bırakın",
    items: [
      "Yoklamayı ders ekranında tek tıkla alın",
      "Ödev, bulmaca seti veya öğrenme yolu dünyası verin; kim teslim etti görün",
      "Kendi bulmacalarınızı ve seviyelerinizi oluşturun",
      "İsviçre ya da herkes herkesle turnuvayı birkaç tıkla eşlendirin",
      "Öğrencilerin canlı oyunlarını izleyin, oyunlarını Stockfish ile analiz edin",
    ],
  },
  {
    id: "student", label: "Öğrenci", title: "Oynayarak öğrenin, her gün gelişin",
    items: [
      "Adım adım öğrenme yolu: dünyalar, seviyeler ve yıldızlar",
      "Günün bulmacası, süreye karşı Bulmaca Yarışı ve arkadaşlarla Düello",
      "Kulüp arkadaşlarıyla canlı oyun ve kulüp puanı (ELO)",
      "Rozetler, liderlik tablosu ve kendi ilerleme grafiği",
      "Oynadığın oyunu analiz et, hatalarını gör",
    ],
  },
  {
    id: "parent", label: "Veli", title: "Çocuğunuzun gelişimini yakından izleyin",
    items: [
      "Derse devam durumu ve gelmediği dersler",
      "Ödevler: teslim etti mi, kaç puan aldı",
      "Turnuva sonuçları ve ilerleme sayfası",
      "Aidat durumu (kulüp açtıysa)",
      "KVKK: çocuğunuzun verileri için onay sizden alınır",
    ],
  },
];

export function RoleTabs() {
  const [active, setActive] = useState(ROLES[0].id);
  const role = ROLES.find((r) => r.id === active)!;
  return (
    <div>
      <div role="tablist" aria-label="Kullanıcı türü" className="mx-auto flex w-fit flex-wrap justify-center gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-900">
        {ROLES.map((r) => (
          <button
            key={r.id}
            role="tab"
            aria-selected={active === r.id}
            onClick={() => setActive(r.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${active === r.id ? "bg-white shadow-sm dark:bg-zinc-800" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"}`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mx-auto mt-8 max-w-2xl rounded-2xl border border-zinc-200 p-6 sm:p-8 dark:border-zinc-800">
        <h3 className="text-xl font-semibold">{role.title}</h3>
        <ul className="mt-5 flex flex-col gap-3">
          {role.items.map((t) => (
            <li key={t} className="flex gap-3 text-zinc-700 dark:text-zinc-300">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-600 text-xs text-white" aria-hidden>✓</span>
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
