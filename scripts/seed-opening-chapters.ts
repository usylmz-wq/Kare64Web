// scripts/seed-opening-chapters.ts — Açılış kütüphanesindeki başlıklara anlatımlı bölümler (Faz 19 bölümleri).
// Çalıştır: npm run openings:chapters            → adı eşleşen bütün kulüp açılışlarına
//           npm run openings:chapters -- --club <clubId>
//           npm run openings:chapters -- --dry          → sadece doğrula, veritabanına yazmaz
// Kurallar:
//  - Zaten bölümü olan açılış atlanır (eğitmenin yazdıkları ezilmez, iki kez çalıştırmak çift kayıt yapmaz).
//  - Hamleler chess.js ile doğrulanır (parseChapterPgn); hatalı PGN atlanır ve yazdırılır.
//  - Açıklaması "★" ile başlayan hamle, öğrencinin rengindeyse "Sına" modunda yıldızlı hamle olur.

import { PrismaClient } from "@prisma/client";
import { parseChapterPgn } from "../lib/opening-chapter";
import { ChapterKind } from "../lib/constants";

const prisma = new PrismaClient();

type Chapter = { title: string; pgn: string };
const DATA: Record<string, Chapter[]> = {
  // ───────────── BEYAZ ─────────────
  "Beyaz Açılış - d4 - Benoni ve Benkö": [
    {
      title: "Modern Benoni — merkezi kilitle",
      pgn: `{Siyah 2...c5 ile merkezi zorlar. Beyaz d5'e ilerleyip alan avantajı alır.}
1. d4 Nf6 2. c4 c5 3. d5 {★ Piyonu ilerlet: d5 piyonu siyahın taşlarını sıkıştırır.} e6 4. Nc3 exd5 5. cxd5 {★ Taşla değil piyonla al: d5'te güçlü bir piyon kalır.} d6 6. e4 {Merkez tamamlandı: e4 ve d5 piyonları yan yana.} g6 7. Nf3 Bg7 8. Be2 O-O 9. O-O Re8 10. Nd2 {At c4'e gelip d6 piyonuna baskı yapacak.} Na6 11. f3 {e4 piyonunu sağlamlaştır. Beyazın planı e5 kırılması.}`,
    },
    {
      title: "Benkö Gambiti — piyonu al, sağlam oyna",
      pgn: `{Siyah b5 ile piyon verir; karşılığında a ve b hatlarında baskı ister.}
1. d4 Nf6 2. c4 c5 3. d5 b5 4. cxb5 {★ Gambiti kabul et: bir piyon öndesin.} a6 5. bxa6 Bxa6 6. Nc3 d6 7. e4 {★ Merkezi kur. Siyah filleri değiştirmek zorunda kalır.} Bxf1 8. Kxf1 {Rok hakkı gitti ama şah g2'ye yürüyecek.} g6 9. g3 Bg7 10. Kg2 {Şah güvende. Beyaz fazla piyonla rahat oynar.} O-O 11. Nf3 Nbd7`,
    },
  ],
  "Beyaz Açılış - d4 - Fianchetto (Kral Hint)": [
    {
      title: "Fiyanko sistemi — klasik ana hat",
      pgn: `{Beyaz fili g2'ye koyar. Bu fil uzun çaprazdan bütün oyun boyunca merkezi gözetir.}
1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 {★ Fiyanko başlıyor.} O-O 5. Bg2 d6 6. O-O Nbd7 7. Nc3 e5 8. e4 {★ Merkezi e4 ile tamamla.} c6 9. h3 {g4 karesini kontrol et, filin gelmesine izin verme.} Re8 10. Be3 {Merkez sağlam. Beyaz yavaş yavaş vezir kanadında genişler.}`,
    },
    {
      title: "Panno varyantı — siyah a6 ve b5 ister",
      pgn: `{Siyah atını c6'ya koyar ve vezir kanadında b5 kırılması hazırlar.}
1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 O-O 5. Bg2 d6 6. O-O Nc6 7. Nc3 a6 8. d5 {★ Atı kovala, merkezde yer kazan.} Na5 9. Nd2 {★ Atı c4'e getirmeden önce b3 için yol aç.} c5 10. Qc2 Rb8 11. b3 {a5'teki atın gidecek yeri azaldı. Beyazın yapısı çok sağlam.}`,
    },
  ],
  "Beyaz Açılış - d4 - Hollanda Savunması": [
    {
      title: "Leningrad'a karşı fiyanko",
      pgn: `{Siyah f5 ile e4 karesini kontrol eder. Beyaz da fiyanko ile karşılık verir.}
1. d4 f5 2. g3 {★ g2 fili siyahın e4 baskısını dengeler.} Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6 7. Nc3 Qe8 8. d5 {★ e6 karesini al, siyahın e5 planını zorlaştır.} Na6 9. Rb1 {b4-b5 ile vezir kanadında saldırı hazırlığı.}`,
    },
    {
      title: "Taş duvar (Stonewall) — kara kareli fili değiştir",
      pgn: `{Siyah d5, e6 ve f5 ile taş duvar kurar. Zayıf noktası e5 karesi ve kara kareli fil.}
1. d4 f5 2. g3 Nf6 3. Bg2 e6 4. Nf3 d5 5. O-O Bd6 6. c4 c6 7. b3 {★ Fil a3'e gelecek.} Qe7 8. Ba3 {★ Siyahın en iyi filini değiştir.} Bxa3 9. Nxa3 O-O 10. Nc2 {At e3 veya b4 üzerinden iyi karelere gider. e5 karesi beyazın.}`,
    },
  ],
  "Beyaz Açılış - d4 - London": [
    {
      title: "Londra — ...d5 kuruluşuna karşı",
      pgn: `{Londra sisteminde beyaz her rakibe karşı aynı yapıyı kurar: d4, Ff4, e3, c3.}
1. d4 d5 2. Bf4 {★ Fil zincirin dışına, piyonlar ilerlemeden çıkar.} Nf6 3. e3 e6 4. Nf3 c5 5. c3 {★ d4 piyonunu sağlamlaştır.} Nc6 6. Nbd2 Bd6 7. Bg3 {Fil değişimini kabul et: h hattı açılırsa beyaza yarar.} O-O 8. Bd3 b6 9. Ne5 {At merkezde güçlü.} Bb7 10. f4 {Ne5 desteklendi, şah kanadında saldırı hazır.}`,
    },
    {
      title: "Londra — Kral Hint kuruluşuna karşı",
      pgn: `{Siyah fiyanko yaparsa beyaz yine aynı sağlam yapıyı kurar.}
1. d4 Nf6 2. Bf4 g6 3. e3 Bg7 4. Nf3 O-O 5. Be2 d6 6. h3 {★ Fil için h2'de kaçış yeri.} Nbd7 7. O-O Qe8 8. c4 {Vezir kanadında yer kazan.} e5 9. Bh2 {★ Fili koru: e5 piyonuna baskı sürer.}`,
    },
  ],
  "Beyaz Açılış - d4 - Nimzo-Hint'e Karşı": [
    {
      title: "Rubinstein sistemi (4.e3)",
      pgn: `{Siyah Fb4 ile c3'teki atı bağlar. Beyaz sakin e3 ile gelişmeye devam eder.}
1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 {★ Sağlam ve esnek. Fil d3'e çıkacak.} O-O 5. Bd3 d5 6. Nf3 c5 7. O-O dxc4 8. Bxc4 Nbd7 9. Qe2 b6 10. Rd1 {★ Kale d hattına: merkez açılınca hazır.} cxd4 11. exd4 Bb7 {Beyazın tek piyonu var ama taşları çok aktif.}`,
    },
    {
      title: "Klasik sistem (4.Vc2)",
      pgn: `{Beyaz vezirle c3'ü korur. Fil atı alırsa beyaz piyon yapısını bozdurmaz.}
1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 {★ Piyon yapısı bozulmasın.} O-O 5. a3 Bxc3+ 6. Qxc3 {Çift fil beyazda.} b6 7. Bg5 Bb7 8. f3 {★ e4 karesini al.} h6 9. Bh4 d5 10. e3 {Beyaz e4 ile merkezi açmaya hazırlanır.}`,
    },
  ],
  "Beyaz Açılış - d4 - Seyrek Savunmalara Karşı": [
    {
      title: "Eski Hint'e karşı (1...d6)",
      pgn: `{Siyah d6, Ag4 ve e5 ile merkezde karşı oyun ister. Beyaz sakin kalır.}
1. d4 d6 2. Nf3 Bg4 3. c4 {★ Merkezde yer kazan.} Nd7 4. Nc3 e5 5. e3 Ngf6 6. Be2 Be7 7. h3 {★ Fili sor.} Bh5 8. O-O O-O 9. b3 {Fil b2'ye. Beyazın daha fazla alanı var.}`,
    },
    {
      title: "Englund Gambiti — tuzağa düşme",
      pgn: `{1...e5 ile siyah piyon verir ve tuzak kurar. Doğru savunmayı bil.}
1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Nc3 {★ 6.Fc3?? oynarsan 6...Fb4 7.Vd2 Fxc3 8.Vxc3 Vc1 mat olur! At ile kapat.} Bb4 7. Rb1 {★ Veziri kovala.} Qa3 8. Rb3 Qa5 9. e4 {Beyaz bir piyon önde ve çok daha iyi gelişmiş.}`,
    },
  ],
  "Beyaz Açılış - d4 - Vezir Gambiti": [
    {
      title: "Vezir Gambiti Reddi — ortodoks savunma",
      pgn: `{2.c4 ile beyaz d5 piyonunu çeker. Siyah e6 ile merkezi tutar.}
1. d4 d5 2. c4 {★ Vezir gambiti: c piyonu d5'e baskı yapar.} e6 3. Nc3 Nf6 4. Bg5 {★ Ata baskı: d5'in savunucusu bağlandı.} Be7 5. e3 O-O 6. Nf3 Nbd7 7. Rc1 {Kale c hattında, açılınca hazır.} c6 8. Bd3 dxc4 9. Bxc4 Nd5 10. Bxe7 Qxe7 11. O-O Nxc3 12. Rxc3 e5 {Siyah merkezi açtı. Beyazın taşları biraz daha aktif.}`,
    },
    {
      title: "Vezir Gambiti Kabulü — piyonu geri al",
      pgn: `{Siyah c4 piyonunu alır ama tutamaz. Beyaz önce gelişir, sonra piyonu geri alır.}
1. d4 d5 2. c4 dxc4 3. Nf3 Nf6 4. e3 {★ Fil c4'ü almaya hazır.} e6 5. Bxc4 {Piyon geri alındı.} c5 6. O-O a6 7. a4 {★ b5'i engelle.} Nc6 8. Qe2 cxd4 9. Rd1 Be7 10. exd4 O-O 11. Nc3 {Beyazın tek piyonu var ama taşları çok aktif.}`,
    },
  ],
  "Beyaz Açılış - e4 - Açık Sicilya": [
    {
      title: "Najdorf'a karşı İngiliz saldırısı",
      pgn: `{Açık Sicilya'da beyaz d4 ile merkezi açar ve hızlı gelişmeyle saldırır.}
1. e4 c5 2. Nf3 d6 3. d4 {★ Merkezi aç.} cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 {★ İngiliz saldırısı: Fe3, f3, Vd2 ve uzun rok.} e5 7. Nb3 Be6 8. f3 Be7 9. Qd2 O-O 10. O-O-O {Şahlar ters kanatlarda: kim önce saldırırsa.} Nbd7 11. g4 {Beyazın piyonları siyah şaha yürüyor.}`,
    },
    {
      title: "Sveshnikov'a karşı",
      pgn: `{Siyah e5 ile atı kovalar. Beyaz d5 karesini ele geçirmeye çalışır.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 6. Ndb5 {★ At d6'ya baskı yapar.} d6 7. Bg5 a6 8. Na3 b5 9. Bxf6 {★ d5'i savunan atı al.} gxf6 10. Nd5 {At d5'te çok güçlü. Siyahın piyon yapısı bozuldu.} f5`,
    },
  ],
  "Beyaz Açılış - e4 - Alapin": [
    {
      title: "Alapin — 2...Af6 hattı",
      pgn: `{2.c3 ile beyaz d4'ü piyonla destekler, Sicilya'nın keskin hatlarına girmez.}
1. e4 c5 2. c3 {★ d4 için hazırlık.} Nf6 3. e5 {★ Atı kovala.} Nd5 4. d4 cxd4 5. Nf3 Nc6 6. cxd4 d6 7. Bc4 Nb6 8. Bb3 dxe5 9. d5 {Atı kovala, merkezde yer kazan.} Na5 10. Nc3 {Beyaz hızlı gelişti, siyahın atı kenarda.}`,
    },
    {
      title: "Alapin — 2...d5 hattı",
      pgn: `{Siyah hemen merkezde çatışır. Vezir d5'e erken gelir.}
1. e4 c5 2. c3 d5 3. exd5 Qxd5 4. d4 {★ c3 olduğu için Ac3 ile vezir kovalanamaz, merkezi kur.} Nf6 5. Nf3 e6 6. Be2 Nc6 7. O-O cxd4 8. cxd4 Be7 9. Nc3 {★ Şimdi vezir kovalanıyor.} Qd6 10. Nb5 {At d6'daki veziri rahatsız ediyor.} Qd8 11. Bf4`,
    },
  ],
  "Beyaz Açılış - e4 - Fil Açılışı": [
    {
      title: "Fil Açılışı — sakin kuruluş",
      pgn: `{2.Fc4 ile fil f7'ye bakar. Beyaz esnek kalır, atını sonra çıkarır.}
1. e4 e5 2. Bc4 {★ f7 karesine baskı.} Nf6 3. d3 {★ e4'ü koru.} c6 4. Nf3 d5 5. Bb3 Bd6 6. Nc3 Nbd7 7. O-O O-O 8. Re1 Re8 9. exd5 Nxd5 10. Ne4 {At merkezde, d6'daki file baskı.}`,
    },
    {
      title: "Fil Açılışı — İtalyan'a geçiş",
      pgn: `{Siyah klasik gelişirse oyun yavaş İtalyan oyununa döner.}
1. e4 e5 2. Bc4 Nc6 3. Nf3 Nf6 4. d3 {★ Sağlam merkez.} Bc5 5. c3 {★ d4 hazırlığı.} d6 6. O-O O-O 7. Bb3 a6 8. Nbd2 Ba7 9. h3 {Ag4'ü engelle. Uzun bir manevra oyunu başlıyor.}`,
    },
  ],
  "Beyaz Açılış - e4 - Fransız'a Karşı": [
    {
      title: "İlerleme varyantı — ana hat",
      pgn: `{3.e5 ile beyaz alan kazanır. Siyah c5 ile d4'e saldırır.}
1. e4 e6 2. d4 d5 3. e5 {★ İlerleme: siyahın şah kanadı sıkışır.} c5 4. c3 {★ d4'ü piyonla koru.} Nc6 5. Nf3 Qb6 6. a3 {b4 ile yer kazanmak için.} c4 7. Nbd2 Na5 8. Be2 Bd7 9. O-O Ne7 10. Rb1 {b3 ile c4 piyonunu sorgula.}`,
    },
    {
      title: "İlerleme — 5...Fd7 ve Af5",
      pgn: `{Siyah atını f5'e getirip d4'e baskı kurar. Beyaz merkezi sağlam tutar.}
1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Bd7 6. Be2 Nge7 7. Na3 {★ At c2'ye gelip d4'ü korur.} cxd4 8. cxd4 Nf5 9. Nc2 {★ d4 piyonu iki taşla korunuyor.}`,
    },
  ],
  "Beyaz Açılış - e4 - İskandinav'a Karşı": [
    {
      title: "2...Vxd5 — veziri kovala",
      pgn: `{Siyah veziri erken çıkarır. Beyaz gelişirken veziri kovalayıp zaman kazanır.}
1. e4 d5 2. exd5 Qxd5 3. Nc3 {★ Tempo: vezir kaçmak zorunda.} Qa5 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5 7. Bd2 {Açık bağ: At oynarsa vezire saldırı.} e6 8. Qe2 Bb4 9. O-O-O {★ Uzun rok ve d hattında baskı.}`,
    },
    {
      title: "2...Af6 — piyonu geri al",
      pgn: `{Siyah piyonu atla geri almak ister. Beyaz merkezde yer kazanır.}
1. e4 d5 2. exd5 Nf6 3. d4 Nxd5 4. Nf3 g6 5. c4 {★ Atı kovala.} Nb6 6. Nc3 Bg7 7. h3 {Ag4'ü engelle.} O-O 8. Be3 {★ Güçlü merkez, rahat gelişme.}`,
    },
  ],
  "Beyaz Açılış - e4 - İspanyol": [
    {
      title: "Kapalı İspanyol — ana hat",
      pgn: `{3.Fb5 ile beyaz e5'i savunan ata baskı yapar. En köklü açılışlardan biri.}
1. e4 e5 2. Nf3 Nc6 3. Bb5 {★ İspanyol: e5'in savunucusuna baskı.} a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 {★ d4 hazırlığı, fil için c2'de kaçış.} O-O 9. h3 Na5 10. Bc2 c5 11. d4 {Merkez kuruldu. Uzun bir manevra oyunu.}`,
    },
    {
      title: "Değişim varyantı",
      pgn: `{Beyaz fili atla değiştirip siyahın piyon yapısını bozar ve oyun sonunu hedefler.}
1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 {★ Değişim.} dxc6 5. O-O f6 6. d4 exd4 7. Nxd4 c5 8. Nb3 Qxd1 9. Rxd1 {Vezirler gitti. Beyazın şah kanadı piyon çoğunluğu oyun sonunda avantaj.}`,
    },
  ],
  "Beyaz Açılış - e4 - Seyrek Savunmalara Karşı": [
    {
      title: "Pirc'e karşı 150 saldırısı",
      pgn: `{Siyah fiyanko yapar. Beyaz Fe3, Vd2 ve Fh6 ile siyahın filini değiştirmeye çalışır.}
1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 {★ Fil h6'ya gidecek.} Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 {★ Siyahın en iyi filini değiştir.} Bxh6 9. Qxh6 {Siyahın şahı zayıfladı. Rok yapamazsa merkezde kalır.}`,
    },
    {
      title: "Aljekin Savunması — modern varyant",
      pgn: `{Siyah atla e4'ü kışkırtır. Beyaz alanı alır ama aşırıya kaçmaz.}
1. e4 Nf6 2. e5 {★ Atı kovala.} Nd5 3. d4 d6 4. Nf3 Bg4 5. Be2 e6 6. O-O Be7 7. h3 Bh5 8. c4 {★ Atı tekrar kovala.} Nb6 9. Nc3 O-O 10. Be3 {Geniş merkez ve rahat gelişme.}`,
    },
  ],
  "Beyaz Açılış - e4 - Viyana": [
    {
      title: "Viyana Gambiti (3.f4)",
      pgn: `{2.Ac3 ile beyaz önce gelişir, sonra f4 ile saldırır.}
1. e4 e5 2. Nc3 {★ Viyana: d5 ve e4 kontrolü.} Nf6 3. f4 {★ Şah kanadında saldırı.} d5 4. fxe5 Nxe4 5. Nf3 Be7 6. d4 O-O 7. Bd3 f5 8. exf6 Bxf6 9. O-O {Açık f hattı beyazın.}`,
    },
    {
      title: "2...Fc5 — fili değiştir",
      pgn: `{Siyah fili c5'e koyup f2'ye bakar. Beyaz bu fili atla değiştirmeyi planlar.}
1. e4 e5 2. Nc3 Bc5 3. Nf3 d6 4. Na4 {★ Fili kovala.} Bb6 5. Nxb6 axb6 6. d4 {★ Çift fil beyazda, merkezi aç.} exd4 7. Qxd4 Nf6 8. Bg5`,
    },
  ],
  "Örnek: İtalyan Oyunu": [
    {
      title: "Sakin İtalyan (Giuoco Piano)",
      pgn: `{3.Fc4 ile fil f7'ye bakar. c3 ve d3 ile beyaz yavaş ama sağlam kurulur.}
1. e4 e5 2. Nf3 Nc6 3. Bc4 {★ İtalyan: fil f7'ye bakar.} Bc5 4. c3 {★ d4 için hazırlık.} Nf6 5. d3 d6 6. O-O O-O 7. Re1 a6 8. Bb3 Ba7 9. h3 h6 10. Nbd2 {At f1-g3 yoluyla şah kanadına gidecek.}`,
    },
    {
      title: "İki At Savunması — 4.Ag5",
      pgn: `{Siyah 3...Af6 ile e4'e saldırır. Beyaz 4.Ag5 ile f7'ye ikinci saldırıyı yapar.}
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 {★ f7'ye çifte saldırı.} d5 5. exd5 Na5 {5...Axd5?! oynarsa 6.Axf7 tehlikeli bir saldırı başlar.} 6. Bb5+ c6 7. dxc6 bxc6 8. Be2 h6 9. Nf3 e4 10. Ne5 {Beyaz bir piyon önde. Siyah gelişme üstünlüğü için oynar.}`,
    },
  ],
  "Örnek: Londra Sistemi": [
    {
      title: "...c5 ve Vb6'ya karşı",
      pgn: `{Siyah b2 piyonuna saldırırsa beyaz sakin kalır ve veziri c1'e getirir.}
1. d4 Nf6 2. Bf4 c5 3. e3 Qb6 4. Qc1 {★ b2 korundu.} Nc6 5. c3 d5 6. Nd2 Bf5 7. Ngf3 e6 8. Be2 {★ Londra yapısı tamamlandı, rok sırada.}`,
    },
    {
      title: "Simetrik kuruluş (...Ff5)",
      pgn: `{Siyah da fili f5'e çıkarırsa beyaz Fd3 ile filleri değiştirir.}
1. d4 d5 2. Bf4 Bf5 3. e3 e6 4. Bd3 {★ Fil değişimi teklif et.} Bxd3 5. Qxd3 c5 6. c3 {★ Merkez sağlam.} Nc6 7. Nd2 Nf6 8. Ngf3`,
    },
  ],

  // ───────────── SİYAH ─────────────
  "Örnek: Sicilya Najdorf": [
    {
      title: "6.Fg5 — keskin ana hat",
      pgn: `{Najdorf'ta siyah 5...a6 ile b5 karesini kontrol eder ve esnek kalır.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 {★ Najdorf: Ab5 ve Fb5 engellendi.} 6. Bg5 e6 {★ Atı destekle, merkezi tut.} 7. f4 Be7 8. Qf3 Qc7 9. O-O-O Nbd7 {Siyah b5 ile vezir kanadında karşı saldırı hazırlar.}`,
    },
    {
      title: "6.Fe2 — klasik kuruluş",
      pgn: `{Beyaz sakin gelişirse siyah e5 ile merkezde yer kazanır.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be2 e5 {★ Atı kovala, merkezde yer al.} 7. Nb3 Be7 8. O-O O-O 9. Be3 Be6 {★ d5 karesini kontrol et.}`,
    },
  ],
  "Siyah Açılış - Af3 - Reti": [
    {
      title: "Reti'ye karşı Slav kuruluşu",
      pgn: `{1.Af3 esnek bir hamle. Siyah d5, Af6, c6 ve Fg4 ile sağlam kurulur.}
1. Nf3 d5 {★ Merkezi al.} 2. g3 Nf6 3. Bg2 c6 4. O-O Bg4 {★ Fil zincirin dışına çıkar.} 5. d3 Nbd7 6. Nbd2 e5 7. e4 dxe4 8. dxe4 Bc5 {Siyahın taşları rahat gelişti.}`,
    },
    {
      title: "2.c4 d4 — alan kazan",
      pgn: `{Beyaz c4 ile d5'e saldırırsa siyah piyonu d4'e ilerletip alan kazanır.}
1. Nf3 d5 2. c4 d4 {★ İlerle, beyazın atını rahatsız et.} 3. e3 Nc6 4. exd4 Nxd4 {★ At merkezde.} 5. Nxd4 Qxd4 6. Nc3 e5 7. d3 Bc5 {Siyah merkezde güçlü ve f2'ye baskı yapıyor.}`,
    },
  ],
  "Siyah Açılış - c4 - İngiliz": [
    {
      title: "Ters Sicilya (1...e5)",
      pgn: `{1...e5 ile siyah, Sicilya'yı bir tempo eksiğiyle ama rahat oynar.}
1. c4 e5 {★ Merkezde yer al.} 2. Nc3 Nf6 3. g3 d5 {★ Merkezi aç.} 4. cxd5 Nxd5 5. Bg2 Nb6 6. Nf3 Nc6 7. O-O Be7 8. d3 O-O 9. a3 {Siyahın merkezi sağlam, gelişme tamam.}`,
    },
    {
      title: "Fiyankoya karşı 3...c6 ve e4",
      pgn: `{Beyaz fiyanko yaparsa siyah c6 ve e4 ile atını kovalar.}
1. c4 e5 2. g3 Nf6 3. Bg2 c6 {★ d5 hazırlığı.} 4. Nf3 e4 5. Nd4 d5 6. cxd5 Qb6 {★ d4'teki ata baskı.} 7. Nb3 cxd5 8. O-O Nc6 {Siyahın güçlü bir merkezi var.}`,
    },
  ],
  "Siyah Açılış - c4 - Kirpi": [
    {
      title: "Kirpi kuruluşu — sabır",
      pgn: `{Kirpide siyah piyonları altıncı sırada tutar (a6, b6, d6, e6) ve doğru anı bekler.}
1. c4 c5 2. Nf3 Nf6 3. g3 b6 4. Bg2 Bb7 {★ Uzun çaprazda karşı fil.} 5. O-O e6 6. Nc3 Be7 7. d4 cxd4 8. Qxd4 d6 9. Rd1 a6 {★ Kirpi dikenleri: b5 ve d5 sonra gelecek.} 10. b3 Nbd7 11. e4 Qc7 {Siyah b5 veya d5 kırılmasıyla açılmayı bekler.}`,
    },
    {
      title: "e4 kuruluşuna karşı",
      pgn: `{Beyaz e4 ile merkezi alırsa siyah d6 ve a6 ile kirpiyi kurar.}
1. c4 c5 2. Nc3 Nf6 3. g3 e6 4. Nf3 b6 5. Bg2 Bb7 6. O-O Be7 7. d4 cxd4 8. Qxd4 d6 {★ e5'i kontrol et.} 9. e4 a6 {★ b5 hazırlığı.} 10. Qe3 Nbd7`,
    },
  ],
  "Siyah Açılış - d4 - Benoni-Benkö": [
    {
      title: "Benkö Gambiti",
      pgn: `{Siyah bir piyon verir. Karşılığında a ve b hatları açılır, fiyanko fili uzun çaprazda güçlenir.}
1. d4 Nf6 2. c4 c5 3. d5 b5 {★ Benkö: piyonu ver.} 4. cxb5 a6 5. bxa6 g6 6. Nc3 Bxa6 {★ Fil a6'da aktif.} 7. Nf3 d6 8. g3 Bg7 9. Bg2 O-O 10. O-O Nbd7 {Kaleler a ve b hatlarına gelecek.}`,
    },
    {
      title: "Modern Benoni",
      pgn: `{Siyah merkezde piyon azlığını kabul eder, vezir kanadı çoğunluğuyla oynar.}
1. d4 Nf6 2. c4 c5 3. d5 e6 4. Nc3 exd5 5. cxd5 d6 6. Nf3 g6 {★ Fil g7'de çok güçlü.} 7. g3 Bg7 8. Bg2 O-O 9. O-O a6 10. a4 Re8 {★ e4'e baskı.} 11. Nd2 Nbd7`,
    },
  ],
  "Siyah Açılış - d4 - Grünfeld": [
    {
      title: "Değişim varyantı",
      pgn: `{Grünfeld'de siyah beyaza büyük bir merkez verir, sonra o merkeze saldırır.}
1. d4 Nf6 2. c4 g6 3. Nc3 d5 {★ Grünfeld.} 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 {★ Fil d4'e bakıyor.} 7. Nf3 c5 8. Be3 Qa5 9. Qd2 O-O 10. Rc1 cxd4 11. cxd4 Qxd2+ 12. Kxd2 Rd8 {d4 piyonu baskı altında.}`,
    },
    {
      title: "Rus sistemi (5.Vb3)",
      pgn: `{Beyaz veziri erken çıkarır. Siyah piyonu alıp hızla vezir kanadında oynar.}
1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Nf3 Bg7 5. Qb3 dxc4 6. Qxc4 O-O 7. e4 a6 {★ b5 hazırlığı.} 8. Be2 b5 {★ Veziri kovala.} 9. Qb3 c5 {Siyah merkezi zorluyor.}`,
    },
  ],
  "Siyah Açılış - d4 - Hollanda": [
    {
      title: "Leningrad Hollanda",
      pgn: `{Siyah f5 ve fiyanko ile şah kanadında oyun arar.}
1. d4 f5 {★ e4'ü kontrol et.} 2. g3 Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6 7. Nc3 Qe8 {★ Vezir e8'den h5'e veya f7'ye.} 8. d5 a5 {b4'ü engelle, a6 karesini ata hazırla.}`,
    },
    {
      title: "Staunton Gambiti'ne karşı",
      pgn: `{Beyaz 2.e4 ile piyon verir. Siyah piyonu alır ve sağlam gelişir.}
1. d4 f5 2. e4 fxe4 {★ Piyonu al.} 3. Nc3 Nf6 4. Bg5 e6 5. Nxe4 Be7 6. Bxf6 Bxf6 7. Nf3 O-O 8. Bd3 d5 {★ Merkezi kur.} 9. Ng3 c5`,
    },
  ],
  "Siyah Açılış - d4 - Kral Hint": [
    {
      title: "Klasik varyant — şah kanadı saldırısı",
      pgn: `{Kral Hint'te siyah beyaza merkezi bırakır, sonra f5 ile şah kanadında saldırır.}
1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 {★ Merkeze karşı vuruş.} 7. O-O Nc6 8. d5 Ne7 9. Ne1 Nd7 10. Nd3 f5 {★ Şah kanadı saldırısı başlıyor.} 11. Bd2 Nf6 12. f3 f4 {Siyahın piyonları g5-g4'e yürüyecek.}`,
    },
    {
      title: "Sämisch'e karşı ...c5",
      pgn: `{Beyaz f3 ile e4'ü korur. Siyah c5 gambitiyle karşı oyun bulur.}
1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. f3 O-O 6. Be3 c5 {★ Merkezi zorla.} 7. dxc5 dxc5 8. Qxd8 Rxd8 9. Bxc5 Nc6 {★ Siyah piyon karşılığı hızlı gelişme kazandı.}`,
    },
  ],
  "Siyah Açılış - d4 - Saf Slav": [
    {
      title: "Ana hat — 4...dxc4 ve Ff5",
      pgn: `{Slav'da siyah d5'i c6 ile korur ve beyaz kareli fili zincirin dışına çıkarır.}
1. d4 d5 2. c4 c6 {★ Slav: d5 sağlam.} 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 {★ Fil dışarıda.} 6. e3 e6 7. Bxc4 Bb4 8. O-O O-O 9. Qe2 Nbd7 {Siyahın yapısı çok sağlam.}`,
    },
    {
      title: "Değişim varyantı",
      pgn: `{Beyaz c4xd5 ile simetrik yapı kurar. Siyah aktif gelişip eşitliği korur.}
1. d4 d5 2. c4 c6 3. cxd5 cxd5 4. Nc3 Nf6 5. Bf4 Nc6 {★ d4'e baskı.} 6. e3 Bf5 {★ Simetri: fil aktif.} 7. Nf3 e6`,
    },
  ],
  "Siyah Açılış - d4 - Vezir Gambiti Kabulü": [
    {
      title: "Klasik varyant",
      pgn: `{Siyah c4 piyonunu alır ama tutmaya çalışmaz; zamanı gelişmeye ve c5'e harcar.}
1. d4 d5 2. c4 dxc4 {★ Gambiti kabul et.} 3. Nf3 Nf6 4. e3 e6 5. Bxc4 c5 {★ Merkeze saldır.} 6. O-O a6 7. dxc5 Qxd1 8. Rxd1 Bxc5 {Vezirler gitti, oyun eşit.}`,
    },
    {
      title: "3.e4 — merkez varyantı",
      pgn: `{Beyaz geniş merkez kurarsa siyah e5 ile hemen karşı vuruş yapar.}
1. d4 d5 2. c4 dxc4 3. e4 e5 {★ Merkeze karşı vuruş.} 4. Nf3 exd4 5. Bxc4 Nc6 6. O-O Be6 {★ Fil değişimi teklif et.} 7. Bxe6 fxe6 8. Qb3 Qd7 9. Qxb7 Rb8 10. Qa6 Nf6 {Siyah piyon karşılığı hızlı gelişti.}`,
    },
  ],
  "Siyah Açılış - d4 - Vezir Gambiti Reddi": [
    {
      title: "Tartakower varyantı",
      pgn: `{Siyah d5'i e6 ile korur ve beyaz kareli fili b7'ye fiyanko yapar.}
1. d4 d5 2. c4 e6 {★ Vezir gambiti reddi.} 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 h6 7. Bh4 b6 {★ Tartakower: fil b7'ye.} 8. Be2 Bb7 9. Bxf6 Bxf6 10. cxd5 exd5 {Siyahın çift fili ve sağlam merkezi var.}`,
    },
    {
      title: "Değişim varyantı",
      pgn: `{Beyaz cxd5 ile yapıyı belirler. Siyah c6 ve rahat gelişmeyle cevap verir.}
1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5 5. Bg5 c6 {★ d5 sağlam.} 6. Qc2 Be7 7. e3 Nbd7 8. Bd3 O-O 9. Nge2 Re8 {★ e4 karesini kontrol et.}`,
    },
  ],
  "Siyah Açılış - d4 - Yarı-Slav Üçgeni": [
    {
      title: "Meran varyantı",
      pgn: `{Yarı-Slav'da siyah c6, d5 ve e6 üçgenini kurar; sonra dxc4 ve b5 ile vezir kanadında genişler.}
1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 {★ Üçgen tamam.} 5. e3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5 {★ Meran: tempo kazan.} 8. Bd3 Bb7 9. O-O a6 10. e4 c5 {Siyah merkeze karşı vurdu.}`,
    },
    {
      title: "Noteboom varyantı",
      pgn: `{Siyah c4 piyonunu alır ve b5 ile tutmaya çalışır. Keskin bir hat.}
1. d4 d5 2. c4 e6 3. Nc3 c6 4. Nf3 dxc4 {★ Piyonu al.} 5. a4 Bb4 6. e3 b5 {★ Piyonu tut.} 7. Bd2 a5 8. axb5 Bxc3 9. Bxc3 cxb5 10. b3 Bb7 {Siyahın vezir kanadında iki geçer piyonu olabilir.}`,
    },
  ],
  "Siyah Açılış - Diğer - Seyrek İlk Hamleler": [
    {
      title: "1.b3'e karşı (Larsen)",
      pgn: `{Beyaz fili b2'ye fiyanko yapar. Siyah merkezi piyonlarla alır.}
1. b3 e5 {★ Merkezi al.} 2. Bb2 Nc6 {★ e5'i koru.} 3. e3 d5 4. Bb5 Bd6 5. Nf3 Qe7 6. c4 Nf6 7. cxd5 Nxd5 {Siyahın geniş bir merkezi var.}`,
    },
    {
      title: "1.f4'e karşı (Bird)",
      pgn: `{Beyaz f4 ile e5'i kontrol eder. Siyah d5 ve fiyanko ile sakin kurulur.}
1. f4 d5 {★ Merkez.} 2. Nf3 Nf6 3. e3 g6 4. Be2 Bg7 5. O-O O-O 6. d3 c5 {★ Vezir kanadında yer kazan.} 7. Qe1 Nc6`,
    },
  ],
  "Siyah Açılış - e4 - Açık Oyun": [
    {
      title: "İtalyan'a karşı sağlam kuruluş",
      pgn: `{1...e5 ile siyah merkezi paylaşır. İtalyan'a karşı aynı sakin yapıyı kurar.}
1. e4 e5 {★ Açık oyun.} 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 {★ e4'e baskı.} 5. d3 d6 6. O-O a6 7. Bb3 Ba7 8. h3 O-O 9. Re1 h6 {Fg5 bağı engellendi. Dengeli bir oyun.}`,
    },
    {
      title: "İskoç Oyunu'na karşı",
      pgn: `{Beyaz 3.d4 ile merkezi açar. Siyah hızlı gelişip e5 piyonuna saldırır.}
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 {★ e4'e saldır.} 5. Nxc6 bxc6 6. e5 Qe7 {★ Atı bağla.} 7. Qe2 Nd5 8. c4 Ba6 {c4 piyonu bağlandı, siyah aktif.}`,
    },
  ],
  "Siyah Açılış - e4 - Alapin": [
    {
      title: "2...d5 — vezirle al",
      pgn: `{c3 oynandığı için beyaz Ac3 ile veziri kovalayamaz. Siyah d5 ile hemen eşitler.}
1. e4 c5 2. c3 d5 {★ Merkezde hemen çatış.} 3. exd5 Qxd5 4. d4 Nf6 5. Nf3 Bg4 {★ Fil aktif.} 6. Be2 e6 7. O-O Nc6 8. Be3 cxd4 9. cxd4 Be7 10. Nc3 Qa5`,
    },
    {
      title: "2...Af6 — e5'e saldır",
      pgn: `{Siyah atla e4'e saldırır; beyaz e5 oynarsa at d5'e gider.}
1. e4 c5 2. c3 Nf6 {★ e4'e saldır.} 3. e5 Nd5 4. d4 cxd4 5. Nf3 e6 6. cxd4 d6 {★ e5 piyonuna baskı.} 7. Bc4 Nc6 8. O-O Be7 9. Qe2 O-O`,
    },
  ],
  "Siyah Açılış - e4 - Anti-Sicilya": [
    {
      title: "Rossolimo'ya karşı (3.Fb5)",
      pgn: `{Beyaz Açık Sicilya'ya girmek istemez. Siyah fiyanko ile esnek kalır.}
1. e4 c5 2. Nf3 Nc6 3. Bb5 g6 {★ Fiyanko.} 4. Bxc6 dxc6 {★ Merkeze doğru al: d hattı açıldı.} 5. d3 Bg7 6. h3 Nf6 7. Nc3 O-O 8. Be3 b6 {Siyahın çift fili var.}`,
    },
    {
      title: "Grand Prix saldırısına karşı",
      pgn: `{Beyaz f4 ile şah kanadına saldırmak ister. Siyah d5 ile merkezde karşılık verir.}
1. e4 c5 2. Nc3 Nc6 3. f4 g6 4. Nf3 Bg7 5. Bc4 e6 {★ c4 filinin çaprazını kapat.} 6. O-O Nge7 7. d3 d5 {★ Merkezde karşı vuruş.} 8. Bb3 O-O`,
    },
  ],
  "Siyah Açılış - e4 - Ejderha": [
    {
      title: "Yugoslav saldırısına karşı",
      pgn: `{Ejderhada siyahın fili g7'den uzun çaprazı kontrol eder. Şahlar ters kanatlarda, hız önemli.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 {★ Ejderha.} 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 {★ c hattında karşı saldırı.} 11. Bb3 Ne5 12. Kb1 Nc4 13. Bxc4 Rxc4 {Kale c4'te güçlü, c3'e baskı.}`,
    },
    {
      title: "Klasik varyant (6.Fe2)",
      pgn: `{Beyaz sakin oynarsa siyah rahat gelişir ve merkezde d5 kırılması arar.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be2 Bg7 7. O-O O-O 8. Be3 Nc6 9. Nb3 Be6 {★ d5 hazırlığı.} 10. f4 Na5 {★ At c4'e gelecek.}`,
    },
  ],
  "Siyah Açılış - e4 - Fransız": [
    {
      title: "İlerleme varyantına karşı",
      pgn: `{Fransız'da siyah e6 ve d5 ile sağlam kurulur, sonra c5 ile beyazın piyon zincirine saldırır.}
1. e4 e6 2. d4 d5 3. e5 c5 {★ Zincirin tabanına saldır.} 4. c3 Nc6 5. Nf3 Qb6 {★ d4'e üçlü baskı.} 6. a3 c4 7. Nbd2 Na5 8. Be2 Bd7 9. O-O Ne7 {Siyah vezir kanadında sağlam.}`,
    },
    {
      title: "Tarrasch varyantına karşı (3.Ad2)",
      pgn: `{Beyaz atını d2'ye koyar. Siyah c5 ile merkezi açar.}
1. e4 e6 2. d4 d5 3. Nd2 c5 {★ Merkezi aç.} 4. exd5 Qxd5 5. Ngf3 cxd4 6. Bc4 Qd6 7. O-O Nf6 8. Nb3 Nc6 9. Nbxd4 Nxd4 10. Nxd4 a6 {★ b5 hazırlığı. Siyahın yapısı sağlam.}`,
    },
  ],
  "Siyah Açılış - e4 - Fransız Winawer": [
    {
      title: "Zehirli piyon (7.Vg4)",
      pgn: `{Winawer'de siyah Fb4 ile atı bağlar. Keskin ve çift taraflı bir açılış.}
1. e4 e6 2. d4 d5 3. Nc3 Bb4 {★ Winawer: atı bağla.} 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7 7. Qg4 Qc7 {★ g7'yi feda et, karşılığında merkez.} 8. Qxg7 Rg8 9. Qxh7 cxd4 10. Ne2 Nbc6 11. f4 Bd7 {Siyahın şahı merkezde kalabilir ama karşı oyun güçlü.}`,
    },
    {
      title: "Pozisyonel hat (7.Af3)",
      pgn: `{Beyaz sakin gelişirse siyah vezir kanadında baskı kurar.}
1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7 7. Nf3 Qa5 {★ c3'e baskı.} 8. Bd2 Nbc6 9. a4 Bd7 10. Be2 c4 {★ Vezir kanadını kilitle.}`,
    },
  ],
  "Siyah Açılış - e4 - Hızlandırılmış Ejderha": [
    {
      title: "Maroczy bağına karşı",
      pgn: `{Siyah d6 oynamadan fiyanko yapar. Beyaz c4 ile Maroczy bağını kurarsa siyah sabırla oynar.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 {★ Hızlandırılmış Ejderha.} 5. c4 Bg7 6. Be3 Nf6 7. Nc3 O-O 8. Be2 d6 9. O-O Bd7 10. Qd2 Nxd4 11. Bxd4 Bc6 {★ e4 piyonuna baskı.}`,
    },
    {
      title: "5.Ac3 klasik hat",
      pgn: `{Beyaz c4 oynamazsa siyah d5 kırılmasını tek hamlede yapabilir.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. Nc3 Bg7 6. Be3 Nf6 7. Bc4 Qa5 {★ Vezir aktif, c3 bağlandı.} 8. O-O O-O 9. Bb3 d6 10. h3 Bd7`,
    },
  ],
  "Siyah Açılış - e4 - İskandinav": [
    {
      title: "3...Va5 ana hat",
      pgn: `{İskandinav'da siyah hemen d5 ile e4'e saldırır; vezir erken çıkar ama a5'te güvendedir.}
1. e4 d5 {★ İskandinav.} 2. exd5 Qxd5 3. Nc3 Qa5 {★ Vezir a5'te güvende.} 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5 7. Bd2 e6 8. Qe2 Bb4 9. O-O-O Nbd7 10. a3 Bxc3 11. Bxc3 Qc7`,
    },
    {
      title: "3...Vd6 hattı",
      pgn: `{Vezir d6'da merkezi gözetir. Siyah c6 ve Ff5 ile sağlam kurulur.}
1. e4 d5 2. exd5 Qxd5 3. Nc3 Qd6 {★ Modern Vd6.} 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5 {★ Fil zincirin dışında.} 7. O-O e6 8. Re1 Nbd7`,
    },
  ],
};

function arg(name: string) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

// --dry: veritabanına yazmadan bütün PGN'leri doğrula; yanlış renkteki ★ işaretlerini bildir
function dryRun() {
  let bad = 0;
  for (const [name, chapters] of Object.entries(DATA)) {
    const side = name.startsWith("Siyah") || name.includes("Najdorf") ? 1 : 0;
    for (const ch of chapters) {
      const r = parseChapterPgn(ch.pgn);
      if (!r.ok) { console.error(`✗ ${name} / ${ch.title}: ${r.error}`); bad++; continue; }
      const wrong = r.data.comments.flatMap((c, k) => (c.startsWith("★") && (k - 1) % 2 !== side ? [k - 1] : []));
      if (wrong.length) { console.error(`⚠ ${name} / ${ch.title}: yanlış renkte ★ (yarım hamle ${wrong.join(",")})`); bad++; }
    }
  }
  console.log(bad ? `${bad} sorunlu bölüm` : "Hepsi geçerli.");
}

async function main() {
  if (process.argv.includes("--dry")) return dryRun();
  const clubId = arg("--club");
  let added = 0, skipped = 0, failed = 0;
  for (const [name, chapters] of Object.entries(DATA)) {
    const openings = await prisma.opening.findMany({
      where: { name, ...(clubId ? { clubId } : {}) },
      select: { id: true, color: true, _count: { select: { chapters: true } } },
    });
    for (const o of openings) {
      if (o._count.chapters > 0) { skipped++; continue; }
      const side = o.color === "b" ? 1 : 0;
      for (const [order, ch] of chapters.entries()) {
        const r = parseChapterPgn(ch.pgn);
        if (!r.ok) { console.error(`✗ ${name} / ${ch.title}: ${r.error}`); failed++; continue; }
        const stars: number[] = [];
        const comments = r.data.comments.map((c, k) => {
          if (!c.startsWith("★")) return c;
          const ply = k - 1; // comments[k] = k. yarım hamleden sonra
          if (ply >= 0 && ply % 2 === side) stars.push(ply);
          return c.replace(/^★\s*/, "");
        });
        await prisma.openingChapter.create({
          data: { openingId: o.id, title: ch.title, kind: ChapterKind.VARIANT, moves: r.data.moves.join(" "), comments: JSON.stringify(comments), stars: stars.join(" "), order },
        });
        added++;
      }
    }
  }
  console.log(`Eklenen bölüm: ${added} · atlanan açılış (bölümü vardı): ${skipped} · hatalı: ${failed}`);
}

main().finally(() => prisma.$disconnect());
