// scripts/advanced-openings-data.ts — 22.4 Turnuva seviyesi: her açılışta ana hat + rakibin sık seçtiği iki yol.
// Her açılış üç bölüm: ana hat + rakibin en önemli iki sapması.
// PGN: İngilizce SAN, {Türkçe açıklama}. "★" ile başlayan açıklama → öğrencinin hamlesiyse yıldızlı hamle.

import type { SeedOpening } from "./master-openings-data";


export const ADVANCED_OPENINGS: SeedOpening[] = [
  // ───────────── BEYAZ İLE OYNARKEN ─────────────
  {
    name: "İngiliz Açılışı", color: "w", description: "1.c4 repertuvarı: Ters Sicilya, simetrik hat, ...Af6-e6.",
    chapters: [
      { title: "1...e5: Ters Sicilya", pgn: `{1...e5'e karşı beyaz Sicilya'yı bir tempo fazlasıyla oynar. Siyah e4 ile atı kovalarsa f3 ile merkezi açarız.}
1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 {★ Fiyanko.} Bb4 5. Bg2 O-O 6. O-O e4 7. Ng5 {★ e4'e saldır.} Bxc3 8. bxc3 Re8 9. f3 {★ Merkezi aç.} exf3 10. Nxf3 d5 11. cxd5 Qxd5 12. Nd4 {Ad4 merkezde, f hattı açık; çift fil uzun vadede beyazın.}` },
      { title: "1...c5: simetrik hat", pgn: `{Simetrik İngiliz'de iki taraf da fiyanko yapar. Beyazın planı vezir kanadında b4 ile alan almaktır.}
1. c4 c5 2. Nf3 Nc6 3. Nc3 g6 4. g3 Bg7 5. Bg2 e6 6. O-O Nge7 7. d3 O-O 8. Bd2 {★ Kale b1'e, b4 hazırlığı.} d5 9. a3 b6 10. Rb1 Bb7 11. b4 {★ Vezir kanadını aç. Plan: bxc5, Va4; b hattı beyazın.}` },
      { title: "1...Af6 2...e6: Vezir Gambiti'ne geçiş", pgn: `{Siyah e6-d5 ile kurulursa d4 oynayıp Vezir Gambiti yapısına geçeriz. Ff4 sistemi sade ve etkilidir.}
1. c4 Nf6 2. Nc3 e6 3. Nf3 d5 4. d4 {★ Vezir Gambiti yapısı.} Be7 5. Bf4 {★ Fil dışarıda.} O-O 6. e3 c5 7. dxc5 Bxc5 8. a3 Nc6 9. Qc2 Qa5 10. Rd1 Rd8 11. Nd2 {Plan: Fe2, O-O, Ab3; d5'teki piyon baskı altında.}` },
    ],
  },
  {
    name: "Benoni ve Benkö'ye Karşı", color: "w", description: "Benoni'de e5 kırılması, Benkö'ye karşı iki sistem.",
    chapters: [
      { title: "Modern Benoni: klasik sistem", pgn: `{Benoni'de beyazın merkez çoğunluğu var. Ad2-c4 manevrası d6'ya baskı yapar ve e5 kırılmasını hazırlar.}
1. d4 Nf6 2. c4 c5 3. d5 {★ Alan.} e6 4. Nc3 exd5 5. cxd5 d6 6. e4 g6 7. Nf3 Bg7 8. Be2 O-O 9. O-O Re8 10. Nd2 {★ At c4'e gidecek.} Nbd7 11. a4 {★ b5'i engelle.} Ne5 12. Qc2 a6 13. Re1 Rb8 {Plan: Af1, Ac4; f4 ile Ae5'i kovalayıp e5.}` },
      { title: "Benkö'yü reddet: 4.Af3", pgn: `{Benkö gambitini almak zorunda değiliz. 4.Af3 ve a4 ile siyahın vezir kanadı oyununu durdururuz.}
1. d4 Nf6 2. c4 c5 3. d5 b5 4. Nf3 {★ Gambiti reddet.} Bb7 5. a4 {★ b5'i sorgula.} b4 6. Nbd2 e6 7. e4 {★ Merkez.} exd5 8. exd5 Bd6 9. Bd3 O-O 10. O-O {Plan: Ac4, Fg5; b4 piyonu ileride ama siyahın vezir kanadı kilitli.}` },
      { title: "Benkö'yü kabul: fiyanko sistemi", pgn: `{Gambiti alırsak piyonu korumak için sağlam kurulup merkezde e4-e5 ile oynarız.}
1. d4 Nf6 2. c4 c5 3. d5 b5 4. cxb5 {★ Piyonu al.} a6 5. bxa6 g6 6. Nc3 Bxa6 7. Nf3 d6 8. g3 {★ Fiyanko: şah güvenli.} Bg7 9. Bg2 Nbd7 10. O-O O-O 11. Qc2 {★ b2'yi koru, e4 hazırlığı.} Qa5 12. Rd1 Rfb8 {Plan: Fd2, Kab1; doğru anda e4-e5. Fazla piyonu sonoyuna taşı.}` },
    ],
  },
  {
    name: "Kral Hint'e Karşı Fiyanko", color: "w", description: "Kral Hint'e karşı g3 sistemi: üç ana kurulum.",
    chapters: [
      { title: "Klasik ...e5", pgn: `{Siyah e5 ile merkezde oynarsa e4 ile cevap veririz. exd4 sonrası d6 piyonu siyahın zayıf noktasıdır.}
1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 O-O 5. Bg2 d6 6. O-O Nbd7 7. Nc3 e5 8. e4 {★ Merkezde alan.} exd4 9. Nxd4 Re8 10. h3 {★ Ag4 ve Fg4'ü engelle.} a6 11. Re1 Rb8 12. Rb1 {Plan: Fe3, Vc2, b4; d6 hedef.}` },
      { title: "Panno: ...Ac6 ve ...a6", pgn: `{Panno'da siyah b5 kırılmasını hazırlar. d5 ile atı kenara kovalarız, Ad2 ile c4'ü koruruz.}
1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 O-O 5. Bg2 d6 6. O-O Nc6 7. Nc3 a6 8. d5 {★ Atı kovala.} Na5 9. Nd2 {★ c4'ü koru, büyük çaprazı aç.} c5 10. Qc2 Rb8 11. b3 b5 12. Bb2 bxc4 13. bxc4 Bh6 14. f4 {★ Kara kareleri kapat. Plan: Kab1, e4; a5'teki at oyun dışında.}` },
      { title: "Grünfeld kurulumu ...d5", pgn: `{Siyah d5 ile Grünfeld tarzı oynarsa merkezi d5 ile ileri iter, e4 ile tamamlarız.}
1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 d5 5. cxd5 Nxd5 6. Bg2 O-O 7. O-O Nb6 8. Nc3 Nc6 9. e3 {★ d4'ü sağlamlaştır.} Re8 10. d5 {★ Atı kovala.} Na5 11. Nd4 Bd7 12. e4 {★ Büyük merkez. Plan: Fe3, b3; siyahın atları kenarda.}` },
    ],
  },
  {
    name: "Hollanda'ya Karşı", color: "w", description: "Hollanda'ya karşı fiyanko: Leningrad, Stonewall, klasik.",
    chapters: [
      { title: "Leningrad", pgn: `{Leningrad'a karşı d5 ile alan alır, vezir kanadında b4 ile oynarız.}
1. d4 f5 2. g3 {★ Fiyanko.} Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6 7. Nc3 Qe8 8. d5 {★ e6 ve c6 karelerini al.} Na6 9. Rb1 {★ b4 hazırlığı.} c5 10. dxc6 bxc6 11. b4 Rb8 12. a3 {Plan: Vd3, Fb2; siyahın c6 piyonu zayıf.}` },
      { title: "Stonewall", pgn: `{Stonewall'da e5 karesi zayıftır. Atı oraya koyar, Fb2-a3 ile kara kareli filleri değişmeye çalışırız.}
1. d4 f5 2. g3 Nf6 3. Bg2 e6 4. Nf3 d5 5. O-O Bd6 6. c4 c6 7. b3 {★ Fil b2 veya a3'e.} Qe7 8. Bb2 O-O 9. Ne5 {★ Zayıf karede at.} b6 10. Nd2 Bb7 11. Rc1 Nbd7 12. Ndf3 {★ e5'i destekle. Plan: Ad3, Fa3.}` },
      { title: "Klasik ...e6 ve ...Fe7", pgn: `{Klasik Hollanda'da siyah e6-d6 ile esnek kurulur. Beyazın ana fikri e4 kırılmasıdır.}
1. d4 f5 2. g3 Nf6 3. Bg2 e6 4. Nf3 Be7 5. O-O O-O 6. c4 d6 7. Nc3 Qe8 8. b3 {★ Fil b2'ye.} a5 9. Bb2 Na6 10. e4 {★ Merkezi aç.} fxe4 11. Nxe4 {Plan: Ve2, Kae1; e6 ve f hattı.}` },
    ],
  },
  {
    name: "London Sistemi", color: "w", description: "London repertuvarı: ...d5, ...g6 ve ...c5-Vb6'ya karşı.",
    chapters: [
      { title: "...d5 ve ...e6", pgn: `{Ana kurulum: d4-e3-c3 üçgeni, Ff4, Fd3, Ae5 ve f4 ile şah kanadı saldırısı.}
1. d4 d5 2. Bf4 {★ London.} Nf6 3. e3 e6 4. Nf3 Bd6 5. Bg3 {★ Fil değişimine izin ver.} O-O 6. Nbd2 c5 7. c3 Nc6 8. Bd3 b6 9. Ne5 {★ Merkezde at.} Bb7 10. f4 Ne7 11. Qf3 Nf5 12. Bf2 {Plan: g4, Vh3; f hattı ve şah kanadı.}` },
      { title: "Kral Hint kurulumuna karşı", pgn: `{Siyah g6-Fg7 kurarsa h3 ile filimizi koruruz, c4 ile vezir kanadında alan alırız.}
1. d4 Nf6 2. Bf4 g6 3. e3 Bg7 4. Nf3 O-O 5. Be2 d6 6. h3 {★ Fili Ah5'ten koru.} Nbd7 7. O-O Qe8 8. c4 {★ Alan.} e5 9. Bh2 {★ e5'e baskı.} e4 10. Nfd2 Qe7 11. Nc3 {Plan: Vc2, b4-b5; e4 piyonu hedef.}` },
      { title: "...c5 ve ...Vb6", pgn: `{Siyah Vb6 ile b2'ye baskı yaparsa Vb3 ile karşılık veririz. c4 sonrası vezir kanadını b3 ile kırarız.}
1. d4 d5 2. Bf4 c5 3. e3 Nc6 4. c3 Qb6 5. Qb3 {★ b2'yi koru.} c4 6. Qc2 Bf5 7. Qc1 e6 8. Nd2 {★ b3 ve e4 hazırlığı.} Nf6 9. Ngf3 Be7 10. Be2 O-O 11. O-O {Plan: b3 ile c4 zincirini kır, e4 kırılması.}` },
    ],
  },
  {
    name: "Nimzo-Hint'e Karşı", color: "w", description: "Nimzo ve Vezir Hint'e karşı repertuvar.",
    chapters: [
      { title: "Rubinstein 4.e3", pgn: `{4.e3 sağlam ve esnektir: önce gelişir, sonra a3 ile çift fil kazanırız.}
1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 {★ Rubinstein.} O-O 5. Bd3 d5 6. Nf3 c5 7. O-O dxc4 8. Bxc4 Nc6 9. a3 {★ Fili sorgula.} Ba5 10. Qd3 {★ Kd1 hazırlığı.} a6 11. Rd1 b5 12. Ba2 c4 13. Qe2 {Plan: e4, Fb1; merkez beyazın.}` },
      { title: "Klasik 4.Vc2", pgn: `{4.Vc2 katlı piyonu önler. Çift fil kazanır, sonra merkezi kurarız.}
1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 {★ Katlı piyon yok.} O-O 5. a3 Bxc3+ 6. Qxc3 {★ Çift fil.} d5 7. Nf3 dxc4 8. Qxc4 b6 9. Bg5 Ba6 10. Qc2 h6 11. Bh4 Nbd7 12. e3 {Plan: Fe2, O-O, Kfd1; çift fil uzun vadede avantaj.}` },
      { title: "Vezir Hint'e karşı 3.Af3 b6", pgn: `{3.Af3'te siyah Vezir Hint oynayabilir. g3 ve b3 ile sağlam kurulur, merkezde e4 ile oynarız.}
1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 {★ Fiyanko.} Ba6 5. b3 {★ c4'ü koru.} Bb4+ 6. Bd2 Be7 7. Bg2 c6 8. Bc3 d5 9. Nbd2 Nbd7 10. O-O O-O 11. Re1 c5 12. e4 {★ Merkez kırılması. Plan: exd5, Ae5.}` },
    ],
  },
  {
    name: "1.d4: Seyrek Savunmalara Karşı", color: "w", description: "1.d4'e seyrek cevaplar: ...d6, İngiliz savunması, Chigorin.",
    chapters: [
      { title: "1...d6: Pirc kurulumuna karşı", pgn: `{Siyah d6-g6 ile kurulursa e4 ile büyük merkez alır, Fe3-Vd2 ile uzun rok ve saldırı kurarız.}
1. d4 d6 2. e4 {★ Büyük merkez.} Nf6 3. Nc3 g6 4. Be3 {★ Fh6 fikri.} c6 5. Qd2 b5 6. f3 Nbd7 7. g4 {★ Şah kanadında alan.} h6 8. Nge2 Bg7 9. h4 {Plan: Ag3, O-O-O; h5 ile şah kanadını aç.}` },
      { title: "İngiliz savunması 1...e6 2...b6", pgn: `{Siyah b6-Fb7 ile e4'ü baskılar. a3 ile Fb4'ü engeller, d5 ile filin çaprazını kapatırız.}
1. d4 e6 2. c4 b6 3. a3 {★ Fb4'ü engelle.} Bb7 4. Nc3 f5 5. d5 {★ Çaprazı kapat.} Nf6 6. g3 Na6 7. Bg2 Nc5 8. Nh3 {★ At f4'e.} a5 9. O-O Be7 10. Be3 {Plan: Af4, Vc2; e6 karesine baskı.}` },
      { title: "Chigorin 2...Ac6", pgn: `{Chigorin'de siyah taşlarla oynar, çift fili verir. Beyaz merkezi tutar, çift fil ve f4 ile ilerler.}
1. d4 d5 2. c4 Nc6 3. Nf3 {★ Sade gelişme.} Bg4 4. cxd5 Bxf3 5. gxf3 {★ Çift fil.} Qxd5 6. e3 e5 7. Nc3 Bb4 8. Bd2 Bxc3 9. bxc3 Qd6 10. Rb1 b6 11. f4 {★ Merkezi aç. Plan: Fg2, c4; filler açık oyunda güçlü.}` },
    ],
  },
  {
    name: "Vezir Gambiti", color: "w", description: "Vezir Gambiti repertuvarı: VGR, Slav, VGK.",
    chapters: [
      { title: "VGR: değişme varyantı", pgn: `{Değişme varyantında Carlsbad yapısı doğar. Beyaz atını e2'ye koyup f3-e4 merkez planını uygular.}
1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 {★ Yapıyı belirle.} exd5 5. Bg5 Be7 6. e3 c6 7. Qc2 Nbd7 8. Bd3 O-O 9. Nge2 {★ f3 için yol.} Re8 10. O-O Nf8 11. f3 {★ e4 hazırlığı.} Be6 12. Rad1 {Plan: Fxf6, e4; merkez çoğunluğu beyazın.}` },
      { title: "Slav: 4.e3 ve Ah4", pgn: `{Slav'da siyahın filini Ah4 ile kovalayıp değişiriz. Çift fil ve sağlam merkez beyazın olur.}
1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. e3 {★ Sağlam.} Bf5 5. Nc3 e6 6. Nh4 {★ İyi fili kovala.} Bg6 7. Nxg6 hxg6 8. Bd3 Nbd7 9. O-O Bd6 10. h3 dxc4 11. Bxc4 O-O {Çift fil beyazın. Plan: e4, Fe3; h hattı siyahın tek kazancı.}` },
      { title: "VGK: 3.e4", pgn: `{Vezir Gambiti Kabulü'ne 3.e4 ile cevap verip merkezi hemen alırız.}
1. d4 d5 2. c4 dxc4 3. e4 {★ Merkez.} e5 4. Nf3 exd4 5. Bxc4 Bb4+ 6. Nbd2 Nc6 7. O-O Nf6 8. e5 {★ Atı kovala.} Nd5 9. Nb3 O-O 10. Nbxd4 {Piyonu geri aldık; taşlar aktif. Plan: Ve2, Kd1; e5 piyonu alan verir.}` },
    ],
  },
  {
    name: "Sicilya'ya Karşı: Açık Sistem", color: "w", description: "Açık Sicilya repertuvarı: Najdorf, Klasik, Taimanov.",
    chapters: [
      { title: "Najdorf: İngiliz saldırısı", pgn: `{Najdorf'a karşı Fe3-f3-Vd2-O-O-O ve g4-g5. Taraflar zıt kanatlarda yarışır.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 {★ İngiliz saldırısı.} e6 7. f3 b5 8. g4 {★ Şah kanadı saldırısı.} h6 9. Qd2 Nbd7 10. O-O-O Bb7 11. h4 b4 12. Na4 d5 13. Bh3 {★ e6'ya baskı. Plan: g5, exd5; açık hatlar beyazın.}` },
      { title: "Klasik Sicilya: Richter-Rauzer", pgn: `{Rauzer'de Fg5 ile siyahın şah kanadını bozarız. Uzun rok sonrası f4 ve e5 ile merkezi açarız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 Nc6 6. Bg5 {★ Rauzer.} e6 7. Qd2 a6 8. O-O-O Bd7 9. f4 b5 10. Bxf6 {★ Yapıyı boz.} gxf6 11. Kb1 Qb6 12. Nxc6 Bxc6 13. Qe1 {Plan: f5, Fd3; siyahın şahı merkezde kalır.}` },
      { title: "Taimanov / Kan: 6.Fe3", pgn: `{Taimanov'a karşı da İngiliz saldırısı kurulumu iyi çalışır.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6 5. Nc3 Qc7 6. Be3 {★ İngiliz saldırısı kurulumu.} a6 7. Qd2 Nf6 8. O-O-O {★ Uzun rok.} Bb4 9. f3 Ne5 10. Nb3 b5 11. Qe1 Be7 12. f4 Nc4 13. Bd4 {Plan: e5, Fxc4; şah kanadında piyon ilerlemesi.}` },
    ],
  },
  {
    name: "Sicilya'ya Karşı: Alapin (2.c3)", color: "w", description: "2.c3 repertuvarı: ...Af6, ...d5, ...e6.",
    chapters: [
      { title: "2...Af6", pgn: `{2...Af6'ya karşı e5 ile atı kovalar, d4 ile merkez kurarız. İzole piyon yapısı çıkabilir.}
1. e4 c5 2. c3 {★ Alapin.} Nf6 3. e5 {★ Atı kovala.} Nd5 4. d4 cxd4 5. Nf3 e6 6. cxd4 b6 7. Nc3 Nxc3 8. bxc3 Qc7 9. Bd3 {★ Şah kanadına bakan fil.} Bb7 10. O-O d6 11. Re1 {Plan: Ag5 veya Vg4; e5 piyonu siyahın şahını sıkıştırır.}` },
      { title: "2...d5 4...Ac6", pgn: `{2...d5'te siyah vezirle alır. Ac3 ile tempo kazanır, sağlam gelişiriz.}
1. e4 c5 2. c3 d5 3. exd5 Qxd5 4. d4 Nc6 5. Nf3 Bg4 6. Be2 cxd4 7. cxd4 e6 8. Nc3 {★ Tempo.} Qd7 9. Be3 Nf6 10. O-O Be7 11. a3 {★ Ab4'ü engelle. Plan: Vb3, Kad1, d5 kırılması.}` },
      { title: "2...e6: Fransız yapısı", pgn: `{2...e6 3.d4 d5 Fransız benzeri yapı verir. Değişip izole piyona karşı oynar ya da aktif taşlarla baskı kurarız.}
1. e4 c5 2. c3 e6 3. d4 d5 4. exd5 exd5 5. Nf3 Nc6 6. Bb5 {★ Ac6'ya baskı.} Bd6 7. dxc5 Bxc5 8. O-O Nge7 9. Nbd2 O-O 10. Nb3 {★ d4 karesine.} Bb6 11. Re1 {Plan: Abd4, Fe3; d5 izole piyon hedef.}` },
    ],
  },
  {
    name: "Fil Açılışı", color: "w", description: "2.Fc4 repertuvarı: sağlam d3 kurulumu.",
    chapters: [
      { title: "2...Af6 3.d3 c6", pgn: `{Siyah c6-d5 ile merkez kurarsa filimizi b3'e çekip Fg5 ile baskı kurarız.}
1. e4 e5 2. Bc4 {★ Fil Açılışı.} Nf6 3. d3 c6 4. Nf3 d5 5. Bb3 {★ Fil güvende.} Bb4+ 6. c3 Bd6 7. Bg5 {★ İğne.} h6 8. Bh4 Nbd7 9. Nbd2 Qe7 10. O-O {Plan: Ke1, d4; siyahın merkezi baskı altında.}` },
      { title: "2...Fc5", pgn: `{2...Fc5'e karşı İtalyan yapısına geçeriz: c3, d3, Ad2-f1-g3.}
1. e4 e5 2. Bc4 Bc5 3. d3 c6 4. Nf3 d6 5. O-O Nf6 6. Bb3 O-O 7. c3 Bb6 8. Nbd2 Re8 9. Re1 Nbd7 10. Nf1 {★ At g3'e. Plan: Ag3, h3, d4.}` },
      { title: "2...Af6 3.d3 Ac6", pgn: `{Siyah Ac6 ile oynarsa yapı Giuoco Pianissimo'ya döner.}
1. e4 e5 2. Bc4 Nf6 3. d3 Nc6 4. Nf3 Bc5 5. c3 {★ d4 hazırlığı.} d6 6. O-O O-O 7. Bb3 a6 8. Nbd2 Ba7 9. h3 Ne7 10. Re1 Ng6 11. Nf1 {Plan: Ag3, Fe3; d4 kırılması.}` },
    ],
  },
  {
    name: "Fransız'a Karşı", color: "w", description: "Fransız'a karşı repertuvar: İlerleme, Steinitz, Winawer.",
    chapters: [
      { title: "İlerleme 3.e5", pgn: `{İlerlemede alan alırız. Siyah d4'e baskı yaparsa a3-b4 ile vezir kanadında karşılık veririz.}
1. e4 e6 2. d4 d5 3. e5 {★ Alan.} c5 4. c3 Nc6 5. Nf3 Qb6 6. a3 {★ b4 hazırlığı.} c4 7. Nbd2 Na5 8. Rb1 {★ b3 ile c4 zincirini kır.} Bd7 9. Be2 Ne7 10. O-O Nf5 11. Re1 {Plan: Af1, g4; şah kanadında alan.}` },
      { title: "Steinitz 3.Ac3 Af6 4.e5", pgn: `{4.e5 Afd7 5.f4 ile merkezi tutarız. Siyah c5 ile vurursa açılan hatlarda gelişme üstünlüğümüz önemlidir.}
1. e4 e6 2. d4 d5 3. Nc3 Nf6 4. e5 {★ Steinitz.} Nfd7 5. f4 {★ e5'i destekle.} c5 6. Nf3 Nc6 7. Be3 a6 8. Qd2 b5 9. dxc5 Bxc5 10. Bxc5 Nxc5 11. Qf2 Qb6 12. Bd3 {Plan: O-O, Ae2-d4; kara kareler beyazın.}` },
      { title: "Winawer: 7.Vg4 zehirli piyon", pgn: `{Winawer'de 7.Vg4 en keskin yoldur: g7'yi alır, siyahın şahını merkezde tutarız.}
1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7 7. Qg4 {★ g7'ye saldır.} Qc7 8. Qxg7 Rg8 9. Qxh7 cxd4 10. Ne2 Nbc6 11. f4 Bd7 12. Qd3 dxc3 13. Nxc3 {Plan: Ab5, h4; ileri h piyonu beyazın kozu.}` },
    ],
  },
  {
    name: "İskandinav'a Karşı", color: "w", description: "İskandinav'a karşı: ...Va5, ...Vd6, ...Af6.",
    chapters: [
      { title: "3...Va5", pgn: `{Vezir a5'teyse Fd2 ve Ad5 fikirleriyle tempo kazanır, uzun rok yaparız.}
1. e4 d5 2. exd5 Qxd5 3. Nc3 {★ Tempo.} Qa5 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5 7. Bd2 e6 8. Qe2 {★ Uzun rok hazırlığı.} Bb4 9. O-O-O Nbd7 10. a3 Bxc3 11. Bxc3 Qc7 12. Ne5 {Plan: g4, d5 kırılması; gelişme farkı beyazın.}` },
      { title: "3...Vd6", pgn: `{Vd6'da g3-Fg2 kurulumu sağlamdır; Ae5 ile Fg4'ü sorgularız.}
1. e4 d5 2. exd5 Qxd5 3. Nc3 Qd6 4. d4 Nf6 5. Nf3 a6 6. g3 {★ Fiyanko.} Bg4 7. Bg2 Nc6 8. O-O O-O-O 9. Ne5 {★ Fili ve atı sorgula. Plan: Fe3, Ve1; siyahın şahına b hattından saldırı.}` },
      { title: "2...Af6", pgn: `{2...Af6'da d4 ve c4 ile merkez alırız. Atlar kovalanır, beyazın alanı artar.}
1. e4 d5 2. exd5 Nf6 3. d4 Nxd5 4. Nf3 g6 5. c4 {★ Atı kovala.} Nb6 6. Nc3 Bg7 7. h3 {★ Fg4'ü engelle.} O-O 8. Be3 Nc6 9. Qd2 e5 10. d5 Ne7 11. g4 {★ Şah kanadında alan. Plan: O-O-O, h4-h5.}` },
    ],
  },
  {
    name: "İspanyol Açılışı", color: "w", description: "İspanyol repertuvarı: Kapalı, Marshall'a karşı, Berlin.",
    chapters: [
      { title: "Kapalı İspanyol: Zaitsev", pgn: `{Kapalı İspanyol'un ana hattı. Beyaz merkezi korur, Ad2-f1-g3 ile şah kanadına geçer.}
1. e4 e5 2. Nf3 Nc6 3. Bb5 {★ İspanyol.} a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 {★ Fg4'ü engelle.} Bb7 10. d4 Re8 11. Nbd2 Bf8 12. a4 {★ Vezir kanadını sorgula.} h6 13. Bc2 {Plan: Fd3, Af1-g3; a hattı.}` },
      { title: "Marshall'a karşı 8.a4", pgn: `{Siyah Marshall gambitine hazırsa 8.a4 ile vezir kanadına baskı yapıp gambitten kaçınırız.}
1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 O-O 8. a4 {★ Anti-Marshall.} b4 9. d3 d6 10. a5 {★ Vezir kanadında alan.} Be6 11. Nbd2 Rb8 12. Bc4 {Plan: Af1, c3; b4 piyonu ileride ama hedef.}` },
      { title: "Berlin: 4.d3", pgn: `{Berlin sonoyunundan kaçmak için 4.d3 oynarız: sakin ama zengin bir orta oyun.}
1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. d3 {★ Sonoyunu engelle.} Bc5 5. c3 O-O 6. O-O d6 7. h3 a6 8. Ba4 Ba7 9. Re1 Ne7 10. Nbd2 Ng6 11. Nf1 {Plan: Ag3, Fe3, d4.}` },
    ],
  },
  {
    name: "İtalyan Açılışı", color: "w", description: "İtalyan repertuvarı: Pianissimo, İki At, 5.d4.",
    chapters: [
      { title: "Giuoco Pianissimo", pgn: `{Yavaş İtalyan: c3-d3, a4 ile alan, Ad2-f1-g3 manevrası ve doğru anda d4.}
1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 {★ Pianissimo.} d6 6. O-O a6 7. a4 {★ Alan.} Ba7 8. Re1 O-O 9. h3 h6 10. Nbd2 Re8 11. b4 Be6 12. Bxe6 Rxe6 13. Nf1 {Plan: Ag3, Fe3, d4.}` },
      { title: "İki At savunması: 4.d3", pgn: `{3...Af6'ya karşı 4.d3 ile sağlam oynarız. Siyah Aa5 ile filimizi kovalarsa a2'ye çekeriz.}
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 {★ Sağlam.} Be7 5. O-O O-O 6. Re1 d6 7. a4 Na5 8. Ba2 {★ Fil güvende.} c5 9. c3 Be6 10. Bxe6 fxe6 11. Nbd2 {Plan: Af1-g3, b4; e6 piyonu zayıf.}` },
      { title: "Giuoco Piano: 4.c3 5.d4", pgn: `{Keskin yol: c3 ve d4 ile merkezi hemen kurarız.}
1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 {★ Merkez.} exd4 6. e5 {★ Atı kovala.} d5 7. Bb5 Ne4 8. cxd4 Bb6 9. Nc3 O-O 10. Be3 Bg4 11. Qc2 {Plan: O-O-O veya Fd3; e5 piyonu alan verir.}` },
    ],
  },
  {
    name: "Sicilya'ya Karşı: Kapalı Sistem", color: "w", description: "Kapalı Sicilya: ...Ac6, ...d6, ...e6'ya karşı.",
    chapters: [
      { title: "2...Ac6 3.g3", pgn: `{Kapalı Sicilya'nın ana kurulumu: g3-Fg2, d3, Fe3-Vd2 ve f4-f5.}
1. e4 c5 2. Nc3 {★ Kapalı Sicilya.} Nc6 3. g3 g6 4. Bg2 Bg7 5. d3 d6 6. f4 {★ Şah kanadı.} e6 7. Nf3 Nge7 8. O-O O-O 9. Be3 b6 10. g4 {★ Piyon fırtınası.} f5 11. Qe1 Bb7 12. Qh4 {★ Vezir saldırıya. Plan: f5, Fh6.}` },
      { title: "2...d6 3.f4", pgn: `{Siyah d6 oynarsa f4 ve Fb5 ile Grand Prix tarzı kurarız.}
1. e4 c5 2. Nc3 d6 3. f4 {★ Grand Prix.} Nc6 4. Nf3 g6 5. Bb5 {★ Ac6'ya baskı.} Bd7 6. O-O Bg7 7. d3 Nf6 8. Bxc6 Bxc6 9. Qe1 {★ Vezir h4'e.} O-O 10. Kh1 {Plan: Vh4, f5, Fh6.}` },
      { title: "2...e6: Açık Sicilya'ya geçiş", pgn: `{2...e6'ya karşı Af3 ve d4 ile Açık Sicilya'ya geçmek pratik bir seçimdir.}
1. e4 c5 2. Nc3 e6 3. Nf3 {★ Esnek.} Nc6 4. d4 {★ Merkezi aç.} cxd4 5. Nxd4 Qc7 6. Be3 a6 7. Qd2 Nf6 8. O-O-O Bb4 9. f3 {Taimanov'a geçtik. Plan: g4, a3; İngiliz saldırısı fikirleri.}` },
    ],
  },
  {
    name: "Karo-Kann'a Karşı", color: "w", description: "Karo-Kann'a karşı: İlerleme, Klasik, 4...Ad7.",
    chapters: [
      { title: "İlerleme: Kısa sistemi", pgn: `{İlerlemede sakin gelişir, Ab3-e1-d3 manevrasıyla siyahın şah kanadı genişlemesine karşılık veririz.}
1. e4 c6 2. d4 d5 3. e5 {★ Alan.} Bf5 4. Nf3 e6 5. Be2 Nd7 6. O-O h6 7. Nbd2 Ne7 8. Nb3 {★ c5'i kontrol et.} g5 9. Ne1 {★ At d3'e.} Bg7 10. Nd3 {Plan: f4 ile şah kanadını aç; c5 karesi beyazın.}` },
      { title: "Klasik 4...Ff5", pgn: `{Klasik'te h4-h5 ile fili sıkıştırır, uzun rok yapıp alan avantajıyla oynarız.}
1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 {★ Fili kovala.} Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 {★ Fili hapset.} Bh7 9. Bd3 Bxd3 10. Qxd3 Ngf6 11. Bf4 e6 12. O-O-O Be7 13. Kb1 O-O 14. Ne4 {Plan: Axf6, Ve2-e5; h5 piyonu siyahın şahını sıkıştırır.}` },
      { title: "4...Ad7: 5.Ag5", pgn: `{4...Ad7'ye karşı 5.Ag5 ile f7 ve e6'ya baskı yaparız.}
1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7 5. Ng5 {★ f7'ye baskı.} Ngf6 6. Bd3 e6 7. N1f3 Bd6 8. Qe2 {★ e6'ya baskı.} h6 9. Ne4 Nxe4 10. Qxe4 Qc7 11. O-O b6 12. Qg4 {Plan: Ke1, c4; siyahın şahı rok yapmakta zorlanır.}` },
    ],
  },
  {
    name: "Sicilya'ya Karşı: Fb5 Sistemleri", color: "w", description: "Fb5 sistemleri: ...g6, ...e6 ve 2...d6.",
    chapters: [
      { title: "Rossolimo 3...g6", pgn: `{Fxc6 ile siyahın yapısını bozar, h3-Fe3-Vd2-Fh6 ile kara kareli fili değişiriz.}
1. e4 c5 2. Nf3 Nc6 3. Bb5 {★ Rossolimo.} g6 4. Bxc6 {★ Yapıyı boz.} dxc6 5. d3 Bg7 6. h3 Nf6 7. Nc3 O-O 8. Be3 b6 9. Qd2 e5 10. Bh6 Qd6 11. Bxg7 Kxg7 {Plan: Ah2-g4, f4; siyahın katlı piyonları sonoyunda zayıf.}` },
      { title: "Rossolimo 3...e6", pgn: `{3...e6'da da Fxc6 sonrası b3-Fb2 ve e5 ile siyahın taşlarını sıkıştırırız.}
1. e4 c5 2. Nf3 Nc6 3. Bb5 e6 4. Bxc6 bxc6 5. d3 Ne7 6. b3 {★ Fil b2'ye.} d6 7. e5 {★ Atı kovala.} Ng6 8. exd6 Bxd6 9. Bb2 O-O 10. Nbd2 e5 11. O-O {Plan: Ac4, Ke1; c5 ve c6 katlı piyonları hedef.}` },
      { title: "Moskova 3.Fb5+ Ad7", pgn: `{2...d6 3.Fb5+ Ad7'de d4 ile merkezi açar, filimizi değişip at manevrasıyla d5'e yöneliriz.}
1. e4 c5 2. Nf3 d6 3. Bb5+ {★ Moskova.} Nd7 4. d4 Nf6 5. Nc3 cxd4 6. Qxd4 e5 7. Qd3 h6 8. Nd2 {★ At c4'e.} a6 9. Bxd7+ Bxd7 10. Nc4 Be6 11. Ne3 {★ d5 karesine. Plan: O-O, Aed5.}` },
    ],
  },
  {
    name: "1.e4: Seyrek Savunmalara Karşı", color: "w", description: "Pirc, Alekhine ve Nimzowitsch savunmalarına karşı.",
    chapters: [
      { title: "Pirc: 150 saldırısı", pgn: `{Pirc'e karşı Fe3-Vd2 ile Fh6 değişimini hedefleriz; uzun rok ve h piyonu saldırısı.}
1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 {★ 150 saldırısı.} Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 {★ Fili değiş.} Bxh6 9. Qxh6 Bb7 {Plan: h4-h5, O-O-O; siyahın şahı zayıf kara karelerde.}` },
      { title: "Alekhine: modern 4.Af3", pgn: `{Alekhine'de e5 ile atı kovalar, Af3 ile sade gelişiriz. Alan beyazın.}
1. e4 Nf6 2. e5 {★ Atı kovala.} Nd5 3. d4 d6 4. Nf3 {★ Modern sistem.} Bg4 5. Be2 e6 6. O-O Be7 7. h3 Bh5 8. c4 Nb6 9. Nc3 O-O 10. Be3 d5 11. c5 Bxf3 12. Bxf3 Nc4 13. b3 Nxe3 14. fxe3 {Plan: b4-b5, e4 ile merkez; çift fil yok ama alan beyazın.}` },
      { title: "Nimzowitsch 1...Ac6", pgn: `{1...Ac6'ya karşı Af3 ve d4 ile sade merkez kurar, d5 ile atı kovalarız.}
1. e4 Nc6 2. Nf3 {★ Sade gelişme.} d6 3. d4 Nf6 4. Nc3 Bg4 5. Be2 e6 6. O-O Be7 7. h3 Bh5 8. Be3 O-O 9. d5 {★ Atı kovala.} exd5 10. exd5 Bxf3 11. Bxf3 Ne5 12. Be2 {Plan: f4, Fd4; çift fil beyazın.}` },
    ],
  },
  {
    name: "Viyana Açılışı", color: "w", description: "Viyana repertuvarı: ...Af6, ...Ac6, ...Fc5.",
    chapters: [
      { title: "2...Af6 3.f4", pgn: `{Viyana gambiti: f4 ile e5'i sorgular, f hattını açarız.}
1. e4 e5 2. Nc3 {★ Viyana.} Nf6 3. f4 {★ Gambit.} d5 4. fxe5 Nxe4 5. Nf3 Be7 6. d4 O-O 7. Bd3 f5 8. exf6 Bxf6 9. O-O Nc6 10. Nxe4 dxe4 11. Bxe4 Nxd4 12. Nxd4 Bxd4+ 13. Kh1 {Plan: c3, Vh5; f hattı beyazın.}` },
      { title: "2...Ac6 3.Fc4", pgn: `{Fc4 ile f7'ye bakar, f4 ile şah kanadında oynarız.}
1. e4 e5 2. Nc3 Nc6 3. Bc4 Nf6 4. d3 Na5 5. Nge2 {★ At g3'e gidebilir.} Nxc4 6. dxc4 Bc5 7. O-O d6 8. Na4 {★ Fili değiş.} Bb6 9. Nxb6 axb6 10. f4 {★ f hattı. Plan: Ag3, f5.}` },
      { title: "2...Fc5 3.Af3", pgn: `{2...Fc5'e karşı Af3 ve d4 ile merkezi açıp gelişme farkıyla oynarız.}
1. e4 e5 2. Nc3 Bc5 3. Nf3 d6 4. d4 {★ Merkez.} exd4 5. Nxd4 Nf6 6. Bg5 {★ İğne.} h6 7. Bh4 O-O 8. Be2 Re8 9. O-O Bxd4 10. Qxd4 Nc6 11. Qd3 {Plan: f4, Kad1; merkez beyazın.}` },
    ],
  },

  // ───────────── SİYAH İLE OYNARKEN ─────────────
  {
    name: "Reti'ye Karşı", color: "b", description: "Reti'ye karşı: 2.c4 c6, 2.c4 d4, 2.g3.",
    chapters: [
      { title: "2.c4 c6: Slav kurulumu", pgn: `{Reti'ye karşı d5-c6 sağlamdır; fil f5'e çıkar, sonra e6.}
1. Nf3 d5 2. c4 c6 {★ Slav üçgeni.} 3. b3 Nf6 4. g3 Bf5 {★ Fil dışarıda.} 5. Bg2 e6 6. Bb2 Nbd7 7. O-O h6 {★ Fil için kaçış karesi.} 8. d3 Be7 9. Nbd2 O-O 10. a3 a5 {Plan: Fh7, Vb6; e5 ile merkez.}` },
      { title: "2.c4 d4: alan", pgn: `{2...d4 ile alan alırız. Beyaz e4 ile piyonu sorgularsa geçerken alarak merkezi açarız.}
1. Nf3 d5 2. c4 d4 {★ Alan.} 3. g3 Nc6 4. d3 e5 {★ Merkezi destekle.} 5. Bg2 Nf6 6. O-O Bd6 7. e4 dxe3 8. Bxe3 O-O 9. Nc3 h6 {Plan: Fe6, Vd7; d3 piyonu geri kaldı.}` },
      { title: "2.g3: Fg4 sistemi", pgn: `{2.g3'e karşı c6 ve Fg4 ile sağlam kurulur, e5 ile merkez alırız.}
1. Nf3 d5 2. g3 Nf6 3. Bg2 c6 4. O-O Bg4 {★ Fil aktif.} 5. d3 Nbd7 6. Nbd2 e5 {★ Merkez.} 7. e4 dxe4 8. dxe4 Be7 9. h3 Bh5 10. Qe1 O-O {Plan: Vc7, Kfe8; merkez dengede.}` },
    ],
  },
  {
    name: "İngiliz'e Karşı", color: "b", description: "1.c4'e karşı: Ters Ejderha, 2.g3 c6, simetrik.",
    chapters: [
      { title: "Ters Ejderha", pgn: `{1...e5 ve d5 ile Ejderha'nın tersini kurarız. f5 ile şah kanadında oynarız.}
1. c4 e5 {★ Ters Sicilya.} 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 d5 {★ Merkez.} 5. cxd5 Nxd5 6. Bg2 Nb6 7. O-O Be7 8. d3 O-O 9. Be3 Be6 10. Rc1 f5 {★ Şah kanadında alan. Plan: Ff6, Vd7; e4 ilerlemesi.}` },
      { title: "2.g3 c6: merkez", pgn: `{2.g3'e karşı c6 ve d5 ile merkezi tamamlar, e4 ile atı kovalarız.}
1. c4 e5 2. g3 c6 {★ d5 hazırlığı.} 3. Nf3 e4 {★ Atı kovala.} 4. Nd4 d5 5. cxd5 Qxd5 6. Nc2 Nf6 7. Nc3 Qh5 8. d3 exd3 9. exd3 Bd6 10. Bg2 O-O {Plan: Fg4, Ka6-c5; d3 piyonu zayıf.}` },
      { title: "1...c5: simetrik kurulum", pgn: `{Simetrik İngiliz'de d5 ile değişip Ac7 ve e5 ile Maroczy yapısı kurarız.}
1. c4 c5 2. Nf3 Nf6 3. Nc3 Nc6 4. g3 d5 {★ Merkezi aç.} 5. cxd5 Nxd5 6. Bg2 Nc7 {★ At c7'de: d5 ve e6'ya bakar.} 7. O-O e5 {★ Maroczy yapısı.} 8. d3 Be7 9. Nd2 Bd7 10. Nc4 f6 {Plan: O-O, b6; merkez sağlam.}` },
    ],
  },
  {
    name: "Kirpi Sistemi", color: "b", description: "Kirpi repertuvarı: klasik, 7.Ke1, Mikenas.",
    chapters: [
      { title: "Klasik Kirpi", pgn: `{a6-b6-d6-e6 yapısı: sabırla bekler, b5 ya da d5 ile patlarız.}
1. c4 c5 2. Nf3 Nf6 3. Nc3 e6 4. g3 b6 {★ Fil b7'ye.} 5. Bg2 Bb7 6. O-O Be7 7. d4 cxd4 8. Qxd4 d6 {★ Kirpi.} 9. b3 a6 10. Rd1 Nbd7 11. Bb2 O-O 12. e4 Qb8 {★ Vezir b8'de: b5 ve d5 kırılmalarına destek.}` },
      { title: "7.Ke1: erken ...d5", pgn: `{Beyaz d4 yerine Ke1-e4 oynarsa d5 ile merkezi hemen açarız.}
1. c4 c5 2. Nf3 Nf6 3. Nc3 e6 4. g3 b6 5. Bg2 Bb7 6. O-O Be7 7. Re1 d5 {★ Merkezi aç.} 8. cxd5 Nxd5 9. e4 Nxc3 10. bxc3 O-O 11. d4 cxd4 12. cxd4 Nc6 {★ d4'e baskı. Plan: Kc8, Fb4.}` },
      { title: "Mikenas 3.e4", pgn: `{3.e4'e karşı c5 ile Sicilya tarzı oynarız. Beyaz e5 ile atı kovalarsa d4 açılınca piyonu alırız.}
1. c4 Nf6 2. Nc3 e6 3. e4 c5 {★ Merkeze vur.} 4. e5 Ng8 5. Nf3 Nc6 6. d4 cxd4 7. Nxd4 Nxe5 {★ Piyonu al.} 8. Ndb5 a6 9. Nd6+ Bxd6 10. Qxd6 f6 11. Be3 Ne7 {Siyah piyon fazlası; kara kareler zayıf ama sağlam. Plan: Af5, b6.}` },
    ],
  },
  {
    name: "Benoni ve Benkö Gambiti", color: "b", description: "Benkö gambiti ve Modern Benoni repertuvarı.",
    chapters: [
      { title: "Benkö kabul", pgn: `{Benkö'de bir piyon karşılığında a ve b hatları açılır; taşlarımız vezir kanadında uzun süre baskı yapar.}
1. d4 Nf6 2. c4 c5 3. d5 b5 {★ Benkö.} 4. cxb5 a6 {★ Hatları aç.} 5. bxa6 g6 6. Nc3 Bxa6 7. e4 Bxf1 8. Kxf1 d6 9. Nf3 Bg7 10. g3 O-O 11. Kg2 Nbd7 12. Re1 Qa5 {★ Plan: Kfb8, Ab6; a2 ve b2 hedef.}` },
      { title: "Benkö reddi 4.Af3", pgn: `{Beyaz gambiti reddedip b6 ile piyonu geri verirse rahat gelişip b hattını kullanırız.}
1. d4 Nf6 2. c4 c5 3. d5 b5 4. Nf3 g6 {★ Fiyanko.} 5. cxb5 a6 6. b6 d6 7. Nc3 Nbd7 8. e4 Bg7 9. Be2 Qxb6 {★ Piyonu geri al.} 10. O-O O-O {Plan: Kb8, Ae8-c7; b hattı siyahın.}` },
      { title: "Modern Benoni: ...b5 fedası", pgn: `{h3-Fd3 sistemine karşı keskin b5 fedası: e4 piyonu düşer, taşlar aktifleşir.}
1. d4 Nf6 2. c4 c5 3. d5 e6 4. Nc3 exd5 5. cxd5 d6 6. e4 g6 7. Nf3 Bg7 8. h3 O-O 9. Bd3 b5 {★ Feda.} 10. Bxb5 Nxe4 {★ Merkez piyonu düştü.} 11. Nxe4 Qa5+ 12. Nfd2 Qxb5 13. Nxd6 Qa6 14. N6c4 {Plan: Ad7, Fb7; beyazın şahı merkezde.}` },
    ],
  },
  {
    name: "Grünfeld Savunması", color: "b", description: "Grünfeld repertuvarı: Değişme, Rus, Ff4.",
    chapters: [
      { title: "Değişme: 7.Fc4", pgn: `{Değişme varyantında beyazın merkezine c5, Ac6 ve Fg4 ile saldırırız.}
1. d4 Nf6 2. c4 g6 3. Nc3 d5 {★ Grünfeld.} 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Bc4 c5 {★ Merkeze vur.} 8. Ne2 Nc6 9. Be3 O-O 10. O-O Bg4 {★ e2'yi bağla.} 11. f3 Na5 12. Bd3 cxd4 13. cxd4 Be6 {Plan: Fc4, Kc8; d4 hedef.}` },
      { title: "Rus sistemi 5.Vb3", pgn: `{Rus sisteminde Fg4 ve Afd7-b6 ile vezire tempo kazanır, d4'e baskı kurarız.}
1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Nf3 Bg7 5. Qb3 dxc4 6. Qxc4 O-O 7. e4 Bg4 {★ Smyslov sistemi.} 8. Be3 Nfd7 {★ At b6'ya.} 9. Qb3 Nb6 10. Rd1 Nc6 11. d5 Ne5 {Plan: Axf3, c6; merkez sorgulanır.}` },
      { title: "4.Ff4 sistemi", pgn: `{4.Ff4'e karşı c5 ile hemen vururuz. Va5 ile c3'e baskı yapıp piyonu geri alırız.}
1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Bf4 Bg7 5. e3 c5 {★ Merkeze vur.} 6. dxc5 Qa5 {★ c3'e baskı.} 7. Rc1 dxc4 8. Bxc4 O-O 9. Nf3 Qxc5 10. Bb3 Nc6 11. O-O Qa5 {Plan: Fg4, Kad8; aktif taşlar.}` },
    ],
  },
  {
    name: "Hollanda Savunması", color: "b", description: "Hollanda repertuvarı: Leningrad, Stonewall, 2.Fg5.",
    chapters: [
      { title: "Leningrad", pgn: `{Leningrad'da Ve8, Aa6-c5 ve e5 ile oynarız. f5 piyonu e4'ü kontrol eder.}
1. d4 f5 {★ Hollanda.} 2. g3 Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6 7. Nc3 Qe8 {★ Vezir h5'e gidebilir.} 8. d5 a5 9. Nd4 Na6 10. e4 fxe4 11. Nxe4 Nxe4 12. Bxe4 Nc5 {★ At aktif.} 13. Bg2 Bd7 {Plan: Vf7, e5.}` },
      { title: "Stonewall", pgn: `{c6-d5-e6-f5 duvarı: e4 karesine at, kötü fili b7'den oyuna sokarız.}
1. d4 e6 2. c4 f5 3. g3 Nf6 4. Bg2 d5 {★ Stonewall.} 5. Nf3 c6 6. O-O Bd6 7. b3 Qe7 {★ Fa3'e karşı.} 8. a4 O-O 9. Ba3 b6 10. Bxd6 Qxd6 11. Na3 Bb7 {★ Kötü fil oyuna girdi. Plan: Abd7, Ae4.}` },
      { title: "2.Fg5 sapması", pgn: `{2.Fg5'e karşı g6 ve Fg7 ile Leningrad yapısına geçeriz.}
1. d4 f5 2. Bg5 g6 {★ Fiyanko.} 3. Nd2 Bg7 4. c3 Nf6 5. e3 d6 6. Ngf3 O-O 7. Be2 Nc6 8. O-O e5 {★ Merkez kırılması. Plan: h6, Ve8.}` },
    ],
  },
  {
    name: "Kral Hint Savunması", color: "b", description: "Kral Hint repertuvarı: Klasik, Sämisch, Averbakh.",
    chapters: [
      { title: "Klasik: Bayonet 9.b4", pgn: `{Beyaz b4 ile vezir kanadında hızlı oynarsa Ah5 ve f5 ile şah kanadında karşılık veririz.}
1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 {★ Merkez.} 7. O-O Nc6 8. d5 Ne7 9. b4 Nh5 {★ f5 için yol.} 10. Re1 f5 {★ Saldırı.} 11. Ng5 Nf6 12. Bf3 c6 {Plan: h6, Ah5-f4; merkezi sorgula.}` },
      { title: "Sämisch 5.f3", pgn: `{Sämisch'te e5 ve Ah5 ile f5 kırılmasını hazırlarız.}
1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. f3 O-O 6. Be3 e5 {★ Merkez.} 7. d5 Nh5 {★ f5 hazırlığı.} 8. Qd2 f5 9. O-O-O Nd7 10. Bd3 Ndf6 {Plan: a6, b5; beyazın şahına vezir kanadında saldırı.}` },
      { title: "Averbakh 6.Fg5", pgn: `{Averbakh'ta c5 ile Benoni yapısına geçer, Ff5 ile aktif oynarız.}
1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Be2 O-O 6. Bg5 c5 {★ Merkeze vur.} 7. d5 h6 8. Be3 e6 9. h3 exd5 10. exd5 Re8 {★ e hattı.} 11. Nf3 Bf5 {★ Fil aktif. Plan: Ae4, Vb6.}` },
    ],
  },
  {
    name: "Slav Savunması", color: "b", description: "Slav repertuvarı: 5.Ae5, Değişme, 4.e3.",
    chapters: [
      { title: "4...dxc4 5.a4 Ff5 6.Ae5", pgn: `{6.Ae5 hattında siyah Fb4 ve fil fedası ile keskin oyun alır.}
1. d4 d5 2. c4 c6 {★ Slav.} 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. Ne5 e6 7. f3 Bb4 8. e4 Bxe4 {★ Fil fedası.} 9. fxe4 Nxe4 10. Bd2 Qxd4 11. Nxe4 Qxe4+ 12. Qe2 Bxd2+ 13. Kxd2 Qd5+ 14. Kc2 Na6 {Üç piyon fil karşılığında; beyazın şahı açıkta.}` },
      { title: "Değişme Slav", pgn: `{Değişmede simetrik yapı vardır. Aktif gelişir, Fg4 ve Kc8 ile c hattını kullanırız.}
1. d4 d5 2. c4 c6 3. cxd5 cxd5 4. Nc3 Nf6 5. Bf4 Nc6 6. e3 a6 {★ Ab5'i engelle.} 7. Bd3 Bg4 {★ Fil aktif.} 8. Nge2 e6 9. O-O Be7 10. Rc1 O-O {Plan: Fh5-g6, Kc8.}` },
      { title: "4.e3 Ff5", pgn: `{4.e3'te Ff5 ile filimizi dışarı çıkarırız. Ah4 gelirse Fg6 ile değişime izin veririz; h hattı açılır.}
1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. e3 Bf5 {★ Fil dışarıda.} 5. Nc3 e6 6. Nh4 Bg6 7. Nxg6 hxg6 {★ h hattı açıldı.} 8. Bd3 Nbd7 9. O-O Bd6 10. h3 dxc4 11. Bxc4 O-O {Plan: e5 ile merkezi aç.}` },
    ],
  },
  {
    name: "Vezir Gambiti Kabulü", color: "b", description: "VGK repertuvarı: klasik, 3.e4, 3.e3.",
    chapters: [
      { title: "Klasik: 7.dxc5 sonoyunu", pgn: `{Klasik VGK'da beyaz vezirleri değişirse sağlam sonoyununda b5-Fb7 ile rahat oynarız.}
1. d4 d5 2. c4 dxc4 {★ VGK.} 3. Nf3 Nf6 4. e3 e6 5. Bxc4 c5 {★ Merkeze vur.} 6. O-O a6 7. dxc5 Qxd1 8. Rxd1 Bxc5 9. Kf1 b5 {★ Vezir kanadında alan.} 10. Be2 Bb7 11. Nbd2 Nbd7 {Eşit sonoyun; şah e7'de güvenli.}` },
      { title: "3.e4 e5", pgn: `{3.e4'e karşı e5 ile hemen merkeze vururuz.}
1. d4 d5 2. c4 dxc4 3. e4 e5 {★ Karşı vuruş.} 4. Nf3 exd4 5. Bxc4 Bb4+ {★ Tempo.} 6. Nbd2 Nc6 7. O-O Nf6 8. e5 Nd5 9. Nb3 O-O 10. Nbxd4 Nxd4 11. Nxd4 Nb6 12. Bb3 {Plan: c5 ile d4'teki atı kovala, Fe6 ile geliş.}` },
      { title: "3.e3 e5", pgn: `{3.e3'e de e5 ile cevap veririz; izole piyon yapısı beyazda kalır.}
1. d4 d5 2. c4 dxc4 3. e3 e5 {★ Merkeze vur.} 4. Bxc4 exd4 5. exd4 Nf6 6. Nf3 Be7 7. O-O O-O 8. h3 Nbd7 9. Nc3 Nb6 {★ d5 karesine.} 10. Bb3 c6 {Plan: Abd5, Fe6; d4 izole piyon.}` },
    ],
  },
  {
    name: "Vezir Gambiti Reddi", color: "b", description: "VGR repertuvarı: Tartakower, değişme, Katalan.",
    chapters: [
      { title: "Tartakower: 8.Fe2", pgn: `{Tartakower'de b6-Fb7 ile kurulur, asılı piyonlarla dinamik oynarız.}
1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 h6 7. Bh4 b6 {★ Tartakower.} 8. Be2 Bb7 9. Bxf6 Bxf6 10. cxd5 exd5 11. b4 c5 {★ Asılı piyonlar.} 12. bxc5 bxc5 13. Rb1 Bc6 {Plan: Ad7, Kb8; c4 veya d4 ile ilerle.}` },
      { title: "Değişme varyantı", pgn: `{Değişme varyantında Ff5 ile iyi filimizi değişiriz; Vf3 gelirse vezirleri de değişip sonoyuna gideriz.}
1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5 5. Bg5 c6 6. e3 Bf5 {★ Fil dışarıda.} 7. Qf3 Bg6 8. Bxf6 Qxf6 9. Qxf6 gxf6 10. Nf3 Nd7 11. Nh4 Be7 {Çift fil siyahın; katlı f piyonu e5'i kontrol eder.}` },
      { title: "Katalan", pgn: `{Katalan'da c4'ü alır, Fd7-c6 ile piyonu tutmaya çalışırız.}
1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 5. Nf3 O-O 6. O-O dxc4 {★ Açık Katalan.} 7. Qc2 a6 8. a4 Bd7 {★ Fil c6'ya.} 9. Qxc4 Bc6 10. Bg5 a5 {★ b4 karesi. Plan: Aa6-b4, Fd5.}` },
    ],
  },
  {
    name: "Yarı-Slav ve Üçgen", color: "b", description: "Yarı-Slav: Meran, Marshall gambiti, Moskova.",
    chapters: [
      { title: "Meran: 8...Fd6", pgn: `{Meran'da b5 ile genişler, e5 ile merkezi açarız.}
1. d4 d5 2. c4 c6 3. Nc3 e6 {★ Üçgen.} 4. Nf3 Nf6 5. e3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5 {★ Tempo.} 8. Bd3 Bd6 9. O-O O-O 10. Qc2 Bb7 11. e4 e5 {★ Merkez kırılması.} 12. dxe5 Nxe5 13. Nxe5 Bxe5 {Plan: Ve7, Kad8; eşit ve aktif.}` },
      { title: "Marshall gambiti 4.e4", pgn: `{Üçgende beyaz 4.e4 ile piyon feda edebilir. Piyonu alır, şahımızı dikkatle korumaya hazırlanırız.}
1. d4 d5 2. c4 e6 3. Nc3 c6 4. e4 dxe4 5. Nxe4 Bb4+ {★ Tempo.} 6. Bd2 Qxd4 {★ Piyonu al.} 7. Bxb4 Qxe4+ 8. Be2 Na6 {★ At b4'ü sorgular. Plan: Ae7, O-O; piyon fazlası siyahın.}` },
      { title: "Moskova / Anti-Moskova 5.Fg5 h6", pgn: `{5.Fg5 h6 6.Fh4'te c4'ü alır, g5-b5 ile piyonu koruruz: keskin oyun.}
1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. Bg5 h6 6. Bh4 dxc4 {★ Piyonu al.} 7. e4 g5 {★ Fili kovala.} 8. Bg3 b5 {★ c4'ü koru.} 9. Be2 Bb7 10. O-O Nbd7 {Plan: Fg7, Ve7; c5 kırılması.}` },
    ],
  },
  {
    name: "Seyrek İlk Hamlelere Karşı", color: "b", description: "1.b3, 1.f4, 1.g3'e karşı sağlam cevaplar.",
    chapters: [
      { title: "1.b3 Larsen", pgn: `{1.b3'e karşı e5 ile merkezi alır, Ac6 ve d5 ile sade geliştiririz.}
1. b3 e5 {★ Merkez.} 2. Bb2 Nc6 {★ e5'i koru.} 3. e3 d5 4. Bb5 Bd6 5. Nf3 Qe7 6. c4 Nf6 7. cxd5 Nxd5 8. Nc3 Nxc3 9. Bxc3 O-O {Plan: f5, Fd7; merkez siyahın.}` },
      { title: "1.f4 Bird", pgn: `{Bird'e karşı d5 ve fiyanko: e4 karesini beyaza bırakmayız.}
1. f4 d5 2. Nf3 g6 {★ Fiyanko.} 3. e3 Bg7 4. Be2 Nf6 5. O-O O-O 6. d3 c5 {★ Vezir kanadında alan.} 7. Qe1 Nc6 8. Qh4 Re8 {Plan: e5 kırılması; beyazın e3 piyonu geride.}` },
      { title: "1.g3 / Kral Hint ataği", pgn: `{1.g3'e d5-c6 ve Fg4 ile cevap verir, e5 ile merkezi tamamlarız.}
1. g3 d5 2. Bg2 Nf6 3. Nf3 c6 {★ Sağlam.} 4. O-O Bg4 5. d3 Nbd7 6. Nbd2 e5 {★ Merkez.} 7. e4 dxe4 8. dxe4 Bc5 9. h3 Bh5 10. Qe1 O-O {Plan: Ke8, a5; merkez dengede.}` },
    ],
  },
  {
    name: "1.e4 e5: Açık Oyunlar", color: "b", description: "1.e4 e5 repertuvarı: İspanyol, İtalyan, İskoç.",
    chapters: [
      { title: "İspanyol: Chigorin", pgn: `{Kapalı İspanyol'da Aa5-c5 ile vezir kanadında alan alır, Vc7 ile e5'i koruruz.}
1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 {★ Fili sorgula.} 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Na5 {★ Chigorin.} 10. Bc2 c5 11. d4 Qc7 12. Nbd2 cxd4 13. cxd4 Nc6 14. Nb3 a5 {★ Vezir kanadında karşı oyun.}` },
      { title: "İtalyan: 4.c3 5.d4", pgn: `{Beyaz c3-d4 ile merkez kurarsa d5 ile vurur, Ae4 ile aktif oynarız.}
1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 {★ e4'e baskı.} 5. d4 exd4 6. e5 d5 {★ Merkez kırılması.} 7. Bb5 Ne4 {★ At aktif.} 8. cxd4 Bb6 9. Nc3 O-O 10. Be3 Bg4 {Plan: f6 ile e5'i sorgula.}` },
      { title: "İskoç 3.d4", pgn: `{İskoç'ta Fc5 ve Vf6 ile d4'teki ata baskı yaparız.}
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 {★ d4'e baskı.} 5. Be3 Qf6 {★ İkinci baskı.} 6. c3 Nge7 7. Bc4 O-O 8. O-O Bb6 9. Nc2 d6 10. Bxb6 axb6 {★ a hattı açıldı. Plan: Ae5, Fe6.}` },
    ],
  },
  {
    name: "Alapin'e Karşı (2.c3)", color: "b", description: "2.c3'e karşı: ...Af6, ...d5, ...e6.",
    chapters: [
      { title: "2...Af6", pgn: `{2...Af6 3.e5 Ad5 sonrası d4 karesini açar, izole piyona karşı oynarız.}
1. e4 c5 2. c3 Nf6 {★ e4'e baskı.} 3. e5 Nd5 4. d4 cxd4 5. Nf3 e6 6. cxd4 b6 {★ Fil b7'ye.} 7. Nc3 Nxc3 8. bxc3 Qc7 9. Bd3 Bb7 10. O-O d6 {★ e5'i sorgula.} 11. Re1 Nd7 {Plan: Fe7, dxe5.}` },
      { title: "2...d5", pgn: `{2...d5 ile merkezi aç, Ac6 ve Fg4 ile d4'e baskı yap.}
1. e4 c5 2. c3 d5 {★ Merkez.} 3. exd5 Qxd5 4. d4 Nc6 5. Nf3 Bg4 {★ d4'e baskı.} 6. Be2 cxd4 7. cxd4 e6 8. Nc3 Qd7 9. Be3 Nf6 10. O-O Be7 11. a3 O-O {Plan: Kfd8, Ad5; izole piyon hedef.}` },
      { title: "2...e6", pgn: `{2...e6 ve d5 ile Fransız benzeri yapı. Aktif taşlarla oynarız.}
1. e4 c5 2. c3 e6 3. d4 d5 {★ Merkez.} 4. exd5 exd5 5. Nf3 Nc6 6. Bb5 Bd6 7. dxc5 Bxc5 8. O-O Nge7 9. Nbd2 O-O 10. Nb3 Bb6 11. Re1 Bg4 {★ Fil aktif. Plan: Vd6, Kad8.}` },
    ],
  },
  {
    name: "Anti-Sicilya Sistemlerine Karşı", color: "b", description: "Grand Prix, Smith-Morra, Rossolimo'ya karşı.",
    chapters: [
      { title: "Grand Prix: 5.Fc4", pgn: `{5.Fc4'e karşı e6 ve Age7 ile f5'i engeller, Aa5 ile fili değişiriz.}
1. e4 c5 2. Nc3 Nc6 3. f4 g6 4. Nf3 Bg7 5. Bc4 e6 {★ Fili kapat.} 6. f5 Nge7 7. fxe6 dxe6 8. d3 b6 9. O-O Bb7 10. Qe1 Na5 {★ Fili değiş.} 11. Bb3 Nxb3 12. axb3 O-O {Plan: Ac6, Vd7; çift fil siyahın.}` },
      { title: "Smith-Morra gambiti", pgn: `{Gambiti alırız. d6-e6 ya da d6-e5 ile sağlam kurulur, piyon fazlasını koruruz.}
1. e4 c5 2. d4 cxd4 3. c3 dxc3 {★ Gambiti al.} 4. Nxc3 Nc6 5. Nf3 d6 6. Bc4 e6 7. O-O Nf6 8. Qe2 Be7 9. Rd1 e5 {★ Merkezi kapat.} 10. h3 O-O 11. Be3 Be6 {★ Fili değiş. Piyon fazlası siyahın.}` },
      { title: "Rossolimo 3.Fb5", pgn: `{Rossolimo'ya karşı fiyanko ve e5 ile kara kareleri kontrol ederiz.}
1. e4 c5 2. Nf3 Nc6 3. Bb5 g6 {★ Fiyanko.} 4. O-O Bg7 5. Re1 e5 {★ Merkezi kapat.} 6. Bxc6 dxc6 7. d3 Qe7 8. a3 a5 9. Nbd2 Nf6 10. Nc4 Nd7 {Plan: O-O, f6; çift fil siyahın.}` },
    ],
  },
  {
    name: "Sicilya: Ejderha", color: "b", description: "Ejderha repertuvarı: Yugoslav 9.O-O-O, Klasik, 6.Fc4.",
    chapters: [
      { title: "Yugoslav 9.O-O-O d5", pgn: `{9.O-O-O'ya karşı d5 ile merkezi hemen açar, büyük çaprazı kullanırız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 {★ Ejderha.} 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. O-O-O d5 {★ Merkez kırılması.} 10. exd5 Nxd5 11. Nxc6 bxc6 12. Bd4 e5 13. Bc5 Re8 {★ Plan: Fe6, Vc7; b hattından saldırı.}` },
      { title: "Klasik 6.Fe2", pgn: `{Sakin Fe2'ye karşı Fe6-Vc8 ile beyaz kareleri kontrol ederiz.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be2 Bg7 7. O-O O-O 8. Be3 Nc6 9. Nb3 Be6 {★ d5 ve c4.} 10. f4 Qc8 11. h3 Bc4 {★ Fil değişimi.} 12. Bd3 Bxd3 13. cxd3 e6 {Plan: Ae7, d5.}` },
      { title: "6.Fc4 hattı", pgn: `{6.Fc4'te sade gelişir, Aa5 ile filin çaprazını sorgularız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Bc4 Bg7 7. h3 O-O 8. O-O Nc6 9. Be3 Bd7 10. Bb3 Na5 {★ Fili değişmeye hazır. Plan: Kc8, Ac4.}` },
    ],
  },
  {
    name: "Fransız Savunması", color: "b", description: "Fransız repertuvarı: İlerleme, Tarrasch, Klasik.",
    chapters: [
      { title: "İlerleme 5...Fd7", pgn: `{İlerlemede Fd7, Age7-f5 ile d4'e baskı yaparız.}
1. e4 e6 2. d4 d5 3. e5 c5 {★ Zincirin tabanına.} 4. c3 Nc6 5. Nf3 Bd7 6. Be2 Nge7 7. Na3 cxd4 8. cxd4 Nf5 {★ d4'e baskı.} 9. Nc2 Qb6 10. O-O Be7 {Plan: O-O, f6; zinciri iki taraftan sorgula.}` },
      { title: "Tarrasch 3...Af6", pgn: `{Tarrasch'ta Af6 sonrası c5 ve f6 ile merkezi açarız.}
1. e4 e6 2. d4 d5 3. Nd2 Nf6 4. e5 Nfd7 5. Bd3 c5 {★ Merkeze vur.} 6. c3 Nc6 7. Ne2 cxd4 8. cxd4 f6 {★ İkinci kırılma.} 9. exf6 Nxf6 10. Nf3 Bd6 11. O-O Qc7 {Plan: O-O, e5; aktif taşlar.}` },
      { title: "Klasik 4.Fg5 Fe7", pgn: `{Klasik'te Fe7 ile iğneyi çözer, c5 ve Ac6 ile d4'e baskı yaparız.}
1. e4 e6 2. d4 d5 3. Nc3 Nf6 4. Bg5 Be7 {★ İğneyi çöz.} 5. e5 Nfd7 6. Bxe7 Qxe7 7. f4 O-O 8. Nf3 c5 {★ Merkeze vur.} 9. Qd2 Nc6 10. dxc5 Nxc5 11. Bd3 f6 {★ e5'i sorgula.}` },
    ],
  },
  {
    name: "Fransız: Winawer", color: "b", description: "Winawer repertuvarı: 7.Vg4 Şf8, 7.Af3, Değişme.",
    chapters: [
      { title: "7.Vg4 Şf8", pgn: `{7...Şf8 ile g7'yi korumadan şahı yana çekeriz; vezir kanadında Va5-a4 ile oynarız.}
1. e4 e6 2. d4 d5 3. Nc3 Bb4 {★ Winawer.} 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7 7. Qg4 Kf8 {★ Şah f8'e.} 8. Nf3 Qa5 9. Bd2 Qa4 {★ c2'ye baskı.} 10. Rc1 c4 11. h4 Nbc6 {Plan: h5, Fd7; vezir kanadı kilitli.}` },
      { title: "7.Af3", pgn: `{Sakin 7.Af3'te Abc6, Va5 ve c4 ile vezir kanadını kilitleriz.}
1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7 7. Nf3 Nbc6 {★ d4'e baskı.} 8. a4 Qa5 {★ c3'e baskı.} 9. Qd2 Bd7 10. Be2 c4 11. O-O f6 {★ e5'i sorgula.}` },
      { title: "Değişme 4.exd5", pgn: `{Değişmede simetrik yapı; aktif gelişip beyaz kareli fili değişiriz.}
1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. exd5 exd5 5. Bd3 Nc6 {★ d4'e baskı.} 6. Ne2 Nge7 7. O-O Bf5 {★ Fil değişimi.} 8. Bxf5 Nxf5 9. Qd3 Qd7 {Plan: O-O-O veya O-O; eşit.}` },
    ],
  },
  {
    name: "Sicilya: Hızlandırılmış Ejderha", color: "b", description: "Hızlandırılmış Ejderha: Maroczy, 5.Ac3, 5.Axc6.",
    chapters: [
      { title: "Maroczy: Gurgenidze 7...Ag4", pgn: `{Maroczy bağında 7...Ag4 ile taş değişip alan sıkıntısını çözeriz.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. c4 Bg7 6. Be3 Nf6 7. Nc3 Ng4 {★ Fili değiş.} 8. Qxg4 Nxd4 9. Qd1 e5 {★ At d4'te sağlam.} 10. Bd3 O-O 11. O-O d6 {Plan: Fe6, f5; kara kareler siyahın.}` },
      { title: "5.Ac3 7.Fc4 Va5", pgn: `{Beyaz c4 oynamazsa Va5 ile c3'e baskı yapar, d5 ile merkezi açarız.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. Nc3 Bg7 6. Be3 Nf6 7. Bc4 Qa5 {★ c3'e baskı.} 8. O-O O-O 9. Bb3 d6 10. h3 Bd7 11. f4 Nxd4 12. Bxd4 Bc6 {★ e4'e baskı.}` },
      { title: "5.Axc6 bxc6", pgn: `{5.Axc6'ya bxc6 ile cevap verir, merkeze doğru alırız; b hattı açılır.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. Nxc6 bxc6 {★ Merkeze doğru al.} 6. Bd3 Bg7 7. O-O d6 8. c4 Nf6 9. Nc3 O-O 10. h3 Nd7 {★ At c5'e. Plan: Kb8, Ac5.}` },
    ],
  },
  {
    name: "İskandinav Savunması", color: "b", description: "İskandinav repertuvarı: Va5, Vd6, Portekiz.",
    chapters: [
      { title: "3...Va5 4...Ff5", pgn: `{Va5'te fil önce f5'e çıkar, sonra c6 ve e6 ile sağlam kurulur.}
1. e4 d5 {★ İskandinav.} 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 Bf5 {★ Fil dışarıda.} 6. Bd2 c6 7. Nd5 Qd8 8. Nxf6+ gxf6 9. c3 e6 10. Be2 Nd7 {Plan: Vc7, O-O-O; yarı açık g hattı.}` },
      { title: "3...Vd6 O-O-O", pgn: `{Vd6'da Ac6 ve Fg4 ile hızlı gelişip uzun rok yaparız.}
1. e4 d5 2. exd5 Qxd5 3. Nc3 Qd6 {★ Vd6.} 4. d4 Nf6 5. Nf3 a6 6. g3 Bg4 {★ Fil aktif.} 7. Bg2 Nc6 8. O-O O-O-O {★ Uzun rok: d4'e baskı.} 9. Be3 e6 {Plan: h5-h4 ile saldırı.}` },
      { title: "Portekiz 3...Fg4", pgn: `{2...Af6 3.d4 Fg4 ile fili hemen çıkarır, piyonu vezirle geri alırız.}
1. e4 d5 2. exd5 Nf6 3. d4 Bg4 {★ Portekiz.} 4. Be2 Bxe2 5. Qxe2 Qxd5 {★ Piyon geri.} 6. Nf3 e6 7. O-O Be7 8. c4 Qh5 9. Nc3 O-O {Plan: Ac6, Kad8; sağlam yapı.}` },
    ],
  },
  {
    name: "Sicilya: Kan", color: "b", description: "Kan repertuvarı: 5.Fd3, 5.Ac3, 5.c4.",
    chapters: [
      { title: "5.Fd3 Fc5", pgn: `{5.Fd3'e karşı Fc5 ile atı kovalar, kara kareli fili değişiriz.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 a6 {★ Kan.} 5. Bd3 Bc5 {★ Atı kovala.} 6. Nb3 Ba7 7. Qe2 Nc6 8. Be3 Bxe3 9. Qxe3 d6 10. Nc3 Nf6 11. O-O-O b5 {★ Vezir kanadında saldırı.}` },
      { title: "5.Ac3 b5", pgn: `{5.Ac3'e karşı b5 ile hızlı genişler, Vb6-c7 ile d4'ü sorgularız.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 a6 5. Nc3 b5 {★ Alan.} 6. Bd3 Qb6 {★ d4'e baskı.} 7. Nb3 Qc7 8. Qe2 Bd6 9. Be3 Nf6 10. f4 Bb7 {Plan: Ac6, O-O; e4'e baskı.}` },
      { title: "5.c4: Kirpi", pgn: `{5.c4 Maroczy'ye karşı Kirpi yapısına geçeriz.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 a6 5. c4 Nf6 6. Nc3 Qc7 7. a3 b6 {★ Kirpi.} 8. Be2 Bb7 9. f3 d6 10. Be3 Nbd7 11. O-O Be7 {Plan: O-O, b5 ya da d5 kırılması.}` },
    ],
  },
  {
    name: "Karo-Kann Savunması", color: "b", description: "Karo-Kann repertuvarı: Klasik, İlerleme, Panov.",
    chapters: [
      { title: "Klasik 3.Ad2", pgn: `{Klasik'te fil f5'ten g6-h7'ye çekilir, e6 ve Agf6 ile sağlam kurulur.}
1. e4 c6 {★ Karo-Kann.} 2. d4 d5 3. Nd2 dxe4 4. Nxe4 Bf5 {★ Fil dışarıda.} 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6 11. Bf4 Ngf6 12. O-O-O Be7 13. Kb1 O-O {Plan: c5, Vb6.}` },
      { title: "İlerleme: Kısa sistemi", pgn: `{Kısa sisteminde h6-g5 ile şah kanadında alan alırız.}
1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6 5. Be2 Nd7 6. O-O h6 {★ Fil için kaçış karesi.} 7. Nbd2 Ne7 8. Nb3 g5 {★ Alan.} 9. Ne1 Bg7 10. Nd3 Qc7 {Plan: O-O-O, c5.}` },
      { title: "Panov 4.c4", pgn: `{Panov'da izole piyon yapısı doğar: d5 karesini ablukaya alır, taş değişiriz.}
1. e4 c6 2. d4 d5 3. exd5 cxd5 4. c4 Nf6 5. Nc3 e6 6. Nf3 Be7 7. cxd5 Nxd5 {★ Abluka karesi.} 8. Bd3 Nc6 9. O-O O-O 10. Re1 Bf6 {★ d4'e baskı. Plan: Ace7, b6.}` },
    ],
  },
  {
    name: "Sicilya: Klasik", color: "b", description: "Klasik Sicilya: Rauzer, 6.Fe2, Benko 6...Vb6.",
    chapters: [
      { title: "Rauzer: 7...Fe7", pgn: `{Rauzer'de Fe7 ve O-O ile sağlam kurulur, d5 kırılmasını hazırlarız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 Nc6 6. Bg5 e6 7. Qd2 Be7 {★ Sağlam.} 8. O-O-O O-O 9. Nb3 a5 {★ Vezir kanadında saldırı.} 10. a4 d5 {★ Merkez kırılması.} 11. Bb5 dxe4 {Plan: Vxd2, Ad5.}` },
      { title: "Boleslavsky 6.Fe2 e5", pgn: `{6.Fe2'ye karşı e5 ile merkezde alan alırız; d5 karesine dikkat.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 Nc6 6. Be2 e5 {★ Boleslavsky.} 7. Nb3 Be7 8. O-O O-O 9. Be3 Be6 {★ d5'i kontrol et.} 10. Bf3 a5 11. Nb5 Nb4 {Plan: d5 kırılması.}` },
      { title: "Benko 6.Fc4 Vb6", pgn: `{Sozin'e 6...Vb6 ile cevap verir, atı d4'ten kovalarız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 Nc6 6. Bc4 Qb6 {★ Atı kovala.} 7. Nb3 e6 8. O-O Be7 9. Be3 Qc7 10. f4 a6 11. Bd3 b5 {★ Vezir kanadında alan.}` },
    ],
  },
  {
    name: "Sicilya: Najdorf", color: "b", description: "Najdorf repertuvarı: İngiliz saldırısı, 6.Fg5, 6.Fc4.",
    chapters: [
      { title: "İngiliz saldırısı 6...e5", pgn: `{İngiliz saldırısında e5-Fe6 ile d5'i kontrol eder, b5-b4 ile karşı saldırırız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 {★ Najdorf.} 6. Be3 e5 {★ Merkez.} 7. Nb3 Be6 8. f3 Be7 9. Qd2 O-O 10. O-O-O Nbd7 11. g4 b5 {★ Karşı saldırı.} 12. g5 b4 13. Ne2 Ne8 {Plan: a5-a4, f6.}` },
      { title: "6.Fg5: zehirli piyon", pgn: `{6.Fg5 e6 7.f4 Vb6 ile b2'yi alırız: en keskin yol.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bg5 e6 7. f4 Qb6 {★ Zehirli piyon.} 8. Qd2 Qxb2 {★ Piyonu al.} 9. Rb1 Qa3 10. f5 Nc6 11. fxe6 fxe6 12. Nxc6 bxc6 {Piyon fazlası siyahın; dikkatli savunma gerekir.}` },
      { title: "6.Fc4 Fischer-Sozin", pgn: `{6.Fc4'e karşı e6 ve b5 ile fili kısıtlarız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bc4 e6 {★ Fili kapat.} 7. Bb3 b5 {★ Alan.} 8. O-O Be7 9. Qf3 Qc7 10. Qg3 O-O 11. Bh6 Ne8 {★ g7'yi koru. Plan: Fb7, Ad7.}` },
    ],
  },
  {
    name: "Petroff Savunması", color: "b", description: "Petroff repertuvarı: 5.Ac3, 3.d4, 3.Ac3.",
    chapters: [
      { title: "3.Axe5 5.Ac3", pgn: `{5.Ac3'te beyaz uzun rok yapar; sağlam gelişir, gerekirse biz de uzun rok yaparız.}
1. e4 e5 2. Nf3 Nf6 {★ Petroff.} 3. Nxe5 d6 4. Nf3 Nxe4 5. Nc3 Nxc3 6. dxc3 Be7 7. Be3 Nc6 8. Qd2 Be6 9. O-O-O Qd7 10. Kb1 O-O-O {Eşit ve sağlam. Plan: Kde8, f6.}` },
      { title: "3.d4 Axe4", pgn: `{3.d4'te e4'ü alır, d5 ve Fd6 ile hızlı geliştiririz.}
1. e4 e5 2. Nf3 Nf6 3. d4 Nxe4 {★ Karşı saldırı.} 4. Bd3 d5 5. Nxe5 Bd6 6. O-O O-O 7. c4 Bxe5 8. dxe5 Nc6 9. cxd5 Qxd5 10. Qc2 Nb4 {★ Vezir ve fili sorgula.}` },
      { title: "3.Ac3 Fb4", pgn: `{3.Ac3'e Fb4 ile cevap verir, e4 piyonunu geri alırız.}
1. e4 e5 2. Nf3 Nf6 3. Nc3 Bb4 {★ İğne.} 4. Nxe5 O-O 5. Be2 Re8 {★ e4'e baskı.} 6. Nd3 Bxc3 7. dxc3 Nxe4 8. O-O d6 {Piyon geri alındı; eşit.}` },
    ],
  },
  {
    name: "Sicilya: Scheveningen", color: "b", description: "Scheveningen repertuvarı: Keres, Klasik, İngiliz saldırısı.",
    chapters: [
      { title: "Keres saldırısı 6.g4", pgn: `{6.g4'e h6 ile cevap verir, Ac6 ve h5 ile beyazın piyonlarını sorgularız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e6 {★ Scheveningen.} 6. g4 h6 {★ g5'i yavaşlat.} 7. h4 Nc6 8. Rg1 h5 {★ Piyonu sorgula.} 9. gxh5 Nxh5 10. Bg5 Nf6 11. Qd2 {Plan: Fd7, a6; şah merkezde kalabilir.}` },
      { title: "Klasik 6.Fe2", pgn: `{Klasik'te Vc7, Ac6 ve Axd4 sonrası b5 ile vezir kanadında oynarız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e6 6. Be2 a6 7. O-O Qc7 8. f4 Nc6 9. Be3 Be7 10. Kh1 O-O 11. Qe1 Nxd4 {★ Değişim.} 12. Bxd4 b5 {★ Vezir kanadında alan.}` },
      { title: "İngiliz saldırısı 6.Fe3", pgn: `{İngiliz saldırısında Ac6, Axd4 ve b5 ile hızlı karşı oyun kurarız.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e6 6. Be3 Nc6 7. f3 Be7 8. Qd2 O-O 9. O-O-O a6 10. g4 Nxd4 {★ Değişim.} 11. Bxd4 b5 {★ Saldırı.} 12. Kb1 Bb7 {Plan: b4, Vc7.}` },
    ],
  },
  {
    name: "Sicilya: Sveshnikov", color: "b", description: "Sveshnikov repertuvarı: 9.Fxf6, 7.Ad5, 6.Ab3.",
    chapters: [
      { title: "9.Fxf6 gxf6 10.Ad5 Fg7", pgn: `{Ana hatta Fg7 ve Ae7 ile güçlü d5 atını değişiriz.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 {★ Sveshnikov.} 6. Ndb5 d6 7. Bg5 a6 8. Na3 b5 9. Bxf6 gxf6 10. Nd5 Bg7 11. Bd3 Ne7 {★ Güçlü atı değiş.} 12. Nxe7 Qxe7 13. O-O O-O {Plan: f5, Fb7.}` },
      { title: "7.Ad5", pgn: `{7.Ad5'te taşları değişir, f5 ile şah kanadında oynarız.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 6. Ndb5 d6 7. Nd5 Nxd5 8. exd5 Nb8 {★ At d7'ye gidecek.} 9. c4 Be7 10. Be2 O-O 11. O-O f5 {★ Şah kanadında alan.}` },
      { title: "6.Ab3", pgn: `{6.Ab3 gibi sapmalara karşı Fb4 ve d5 ile merkezi açarız.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 6. Nb3 Bb4 {★ Aktif fil.} 7. Bd3 d5 {★ Merkez.} 8. exd5 Nxd5 9. Bd2 Nxc3 10. bxc3 Be7 11. O-O O-O {Eşit; siyah rahat.}` },
    ],
  },
  {
    name: "Sicilya: Taimanov", color: "b", description: "Taimanov repertuvarı: İngiliz saldırısı, 6.Fe2, 5.Ab5.",
    chapters: [
      { title: "İngiliz saldırısı 8.f3", pgn: `{İngiliz saldırısında b5 ve Ae5 ile vezir kanadında hızlı oynarız.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6 {★ Taimanov.} 5. Nc3 Qc7 6. Be3 a6 7. Qd2 Nf6 8. f3 b5 {★ Alan.} 9. O-O-O Ne5 10. Kb1 Be7 11. g4 b4 12. Na4 d6 {Plan: Fb7, Kc8.}` },
      { title: "6.Fe2 Axd4", pgn: `{6.Fe2'de Axd4 ve Fc5 ile aktif oynarız.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6 5. Nc3 Qc7 6. Be2 a6 7. O-O Nf6 8. Kh1 Nxd4 {★ Değişim.} 9. Qxd4 Bc5 {★ Tempo.} 10. Qd3 b5 11. f4 Bb7 {Plan: d6, O-O.}` },
      { title: "5.Ab5 d6 6.c4", pgn: `{5.Ab5'e d6 ile cevap verir, Kirpi yapısına geçeriz.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6 5. Nb5 d6 {★ d6 karesini koru.} 6. c4 Nf6 7. N1c3 a6 8. Na3 Be7 9. Be2 O-O 10. O-O b6 {★ Kirpi.} 11. Be3 Bb7 {Plan: Ae5, Vc7.}` },
    ],
  },
];
