// scripts/master-openings-data.ts — 22.3 Usta Hazırlık: repertuvarın bittiği yerden başlayan yapı dersleri.
// Her açılış: öğrencinin rengi, kısa açıklama, iki anlatımlı bölüm.
// PGN: İngilizce SAN, {Türkçe açıklama}. "★" ile başlayan açıklama → öğrencinin hamlesiyse yıldızlı hamle.

export type MasterChapter = { title: string; pgn: string };
export type MasterOpening = { name: string; color: "w" | "b"; description: string; chapters: MasterChapter[] };

const U = "Usta Hazırlık - ";

export const MASTER_OPENINGS: MasterOpening[] = [
  {
    name: `${U}Af3 - Reti Yapısı`, color: "b", description: "Reti'ye karşı merkezi tut, fiyankoyu kapat.",
    chapters: [
      { title: "d5-c6 sağlam kurulum", pgn: `{Reti'de beyaz merkezi uzaktan, fiyanko filiyle baskılar. Siyahın en sağlam cevabı d5-c6 üçgenidir: g2 filinin çapraz yolu kapanır, fil Ff5 ile zincirin dışına çıkar.}
1. Nf3 d5 2. c4 c6 {★ Slav üçgeni: d5 piyonu sağlam.} 3. g3 Nf6 4. Bg2 Bf5 {★ Fil zincirin dışına, e6'dan önce.} 5. O-O e6 6. d3 Be7 7. Nc3 O-O 8. Nd4 Bg6 {Filin değişmesine izin verme; g6'da hem güvende hem e4'ü gözetliyor.} 9. e4 dxe4 10. dxe4 e5 {★ Merkezde eşit pay: beyazın atı geri gitmek zorunda.} 11. Nf3 Nbd7 12. b3 Qc7 {Plan: Kale d8'e, Ac5 ve a5 ile vezir kanadında alan. Yapı simetrik ama siyahın taşları daha uyumlu.}` },
      { title: "2...d4 ile alan kazanımı", pgn: `{Daha iddialı yol: siyah 2...d4 ile ters Benoni kurar. Beyaz e3 ile yapıyı kırmaya çalışır; siyah merkezde taş açarak cevap verir.}
1. Nf3 d5 2. c4 d4 {★ Alan kazan: c3 karesi beyazın atına kapanır.} 3. e3 Nc6 {★ d4'ü taşla destekle.} 4. exd4 Nxd4 5. Nxd4 Qxd4 6. Nc3 e5 {★ Merkez siyahın: e5 ve aktif vezir.} 7. d3 Bc5 8. Be3 Qd6 9. Be2 Nf6 10. O-O O-O {Yapı: beyazın d3 piyonu geride ama sağlam; siyah d4 karesine yerleşir, f5 ile şah kanadında oynar.}` },
    ],
  },
  {
    name: `${U}c3 - Alapin Yapısı`, color: "b", description: "Alapin'de izole piyona karşı abluka planı.",
    chapters: [
      { title: "2...Af6: izole piyona karşı", pgn: `{Alapin'in sık doğurduğu yapı: beyazın d4'te izole piyonu. Siyahın planı d5 karesini ablukaya almak, taşları değişip sonoyunda zayıf piyonu almaktır.}
1. e4 c5 2. c3 Nf6 {★ e4'e hemen baskı.} 3. e5 Nd5 4. d4 cxd4 5. Nf3 Nc6 6. cxd4 d6 {★ e5'i hedef al.} 7. Bc4 Nb6 8. Bb5 dxe5 9. Nxe5 Bd7 10. Nxd7 Qxd7 11. O-O e6 {★ d5 karesi siyahın.} 12. Nc3 Be7 {Plan: O-O, Kfd8, Ad5 ile ablukaya al, taş değişimleri izole piyonu zayıflatır.}` },
      { title: "2...d5: vezirle merkez", pgn: `{Siyah 2...d5 ile merkezi hemen açar. Vezir d5'te erken çıkar ama c3 piyonu yüzünden beyazın atı onu rahatsız edemez.}
1. e4 c5 2. c3 d5 {★ Merkezi aç.} 3. exd5 Qxd5 4. d4 Nf6 5. Nf3 e6 6. Be2 Nc6 7. O-O cxd4 {★ Yine izole piyon yapısı.} 8. cxd4 Be7 9. Nc3 Qd6 {Vezir d6'da hem güvende hem d4'ü gözetliyor.} 10. h3 O-O 11. Be3 b6 {★ Fil b7'ye: büyük çaprazdan d5 ve şah kanadı. Plan: Kc8, Ad5 değişimi, d4'e baskı.}` },
    ],
  },
  {
    name: `${U}c4 - İngiliz (Beyaz) Yapısı`, color: "w", description: "Ters Sicilya: fiyanko + vezir kanadı açılımı.",
    chapters: [
      { title: "Ters Sicilya: b4 açılımı", pgn: `{1.c4 e5'te beyaz Sicilya'yı bir tempo fazlasıyla oynar. Yapının anahtarı: g2 fili büyük çaprazda, oyun vezir kanadında b4-b5 ile açılır.}
1. c4 e5 2. Nc3 Nf6 3. g3 {★ Fiyanko: büyük çapraz.} d5 4. cxd5 Nxd5 5. Bg2 Nb6 6. Nf3 Nc6 7. O-O Be7 8. d3 O-O 9. a3 {★ b4 için hazırlık.} Be6 10. b4 {★ Vezir kanadında alan.} f6 11. Rb1 {★ Kale açılacak b hattının arkasında. Plan: b5 ile Ac6'yı kovala, e4 karesini zayıflat.}` },
      { title: "Botvinnik kurulumu", pgn: `{Siyah fiyanko yaparsa beyaz e4-c4 ile d5 karesini kontrol eder. Bu kapalı yapıda plan d5'e at yerleştirip şah kanadında f4 ile oynamaktır.}
1. c4 e5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. e4 {★ Botvinnik: d5 karesi beyazın.} d6 6. Nge2 {★ At e2'de: f4 piyonunun yolu açık.} Nge7 7. d3 O-O 8. O-O f5 9. Nd5 {★ At ideal karesinde.} Be6 10. Bg5 Qd7 11. Qd2 {Plan: Kae1, f4 ile şah kanadı; d5'teki at siyahın oyununu kısıtlar.}` },
    ],
  },
  {
    name: `${U}c4 - İngiliz Yapısı`, color: "b", description: "İngiliz'e karşı Ters Ejderha ve simetrik kurulum.",
    chapters: [
      { title: "Ters Ejderha", pgn: `{Siyah 1...e5 ile Ejderha'nın tersini kurar. Beyaz b4-b5 ile vezir kanadında oynarken siyah Ad4 ve şah kanadında f5 ile karşılık verir.}
1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 d5 {★ Merkezi aç.} 5. cxd5 Nxd5 6. Bg2 Nb6 {★ At b6'da c4'ü ve d5'i gözetler.} 7. O-O Be7 8. d3 O-O 9. a3 Be6 10. b4 a5 {★ b4'ü sorgula: beyazın açılımı yavaşlar.} 11. b5 Nd4 {★ Ad4: merkezde güçlü at. Plan: f6, c6 ile merkezi tut.}` },
      { title: "Simetrik kurulum", pgn: `{Simetrik İngiliz'de iki taraf da fiyanko yapar. Siyahın planı e6-Ae7 ile d5 kırılmasını hazırlamaktır.}
1. c4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. Nf3 e6 {★ d5 için hazırlık.} 6. O-O Nge7 {★ At e7'de: büyük çapraz açık kalır.} 7. d3 O-O 8. Bd2 d5 {★ Merkez kırılması.} 9. a3 b6 10. Rb1 Bb7 {Plan: Vd7, Kad8; beyaz b4 oynarsa cxb4 axb4 ile a hattı açılır.}` },
    ],
  },
  {
    name: `${U}c4 - Kirpi Yapısı`, color: "b", description: "Kirpi: altıncı sırada bekle, ...b5 ve ...d5 ile patla.",
    chapters: [
      { title: "Kirpi kurulumu", pgn: `{Kirpi yapısında siyahın piyonları a6-b6-d6-e6'dadır. Siyah az alan alır ama yapı sağlamdır; doğru anda b5 veya d5 ile patlar.}
1. c4 c5 2. Nf3 Nf6 3. Nc3 e6 4. g3 b6 {★ Fil b7'ye.} 5. Bg2 Bb7 6. O-O Be7 7. d4 cxd4 8. Qxd4 d6 {★ Kirpinin dikenleri: d6-e6.} 9. Rd1 a6 {★ b5 için hazırlık, Ab5'i engeller.} 10. b3 Nbd7 11. e4 Qc7 12. Bb2 O-O {Yapı kuruldu. Beyaz alan avantajında; siyah sabırla bekler.}` },
      { title: "Kırılmayı hazırlamak", pgn: `{Kirpide taşlar yer değiştirir: kale e8'e, fil f8'e, vezir b8'e. Amaç d5 veya b5 kırılmasının zamanlamasıdır.}
1. c4 c5 2. Nf3 Nf6 3. Nc3 e6 4. g3 b6 5. Bg2 Bb7 6. O-O Be7 7. d4 cxd4 8. Qxd4 d6 9. Rd1 a6 10. b3 Nbd7 11. e4 Qc7 12. Bb2 O-O 13. Nd2 Rfe8 {★ e8'deki kale d5 kırılmasında e hattına destek.} 14. Qe3 Bf8 {★ Fil f8'de d6'yı korur.} 15. f4 Rad8 {★ Kaleler merkezde.} 16. Rac1 Qb8 {Vezir b8'de b5 ve d5'i destekler. f4 oynanınca d5 kırılması daha güçlü olur.}` },
    ],
  },
  {
    name: `${U}c5 - Anti-Sicilya Yapısı`, color: "b", description: "Grand Prix ve Kapalı Sicilya'ya karşı planlar.",
    chapters: [
      { title: "Grand Prix'ye karşı", pgn: `{Beyaz f4 ile şah kanadından saldırır. Siyahın cevabı: fiyanko, Ad4 ile merkez ve vezir kanadında karşı oyun.}
1. e4 c5 2. Nc3 Nc6 3. f4 g6 {★ Fiyanko: e5 karesini kontrol et.} 4. Nf3 Bg7 5. Bb5 Nd4 {★ At d4'te: beyazın atını değişmeye zorla.} 6. O-O a6 7. Bd3 d6 8. Nxd4 cxd4 {★ c hattı açılır, d4 piyonu atı kovalar.} 9. Ne2 Nf6 10. c3 O-O {Plan: Vb6+, Fg4 veya e5 ile merkezi kilitleyip vezir kanadında oyna.}` },
      { title: "Kapalı Sicilya'ya karşı", pgn: `{Kapalı Sicilya'da beyaz yavaş kurulur. Siyah vezir kanadında b5-b4 ile hızlı hareket eder.}
1. e4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. d3 e6 6. Be3 d6 7. Qd2 Rb8 {★ b5 hazırlığı.} 8. Nge2 Nd4 {★ Ad4: beyazın e2 atını değişmeye hazır.} 9. O-O b5 10. Nd1 b4 11. c3 bxc3 12. bxc3 Nxe2+ 13. Qxe2 Ne7 {★ b hattı siyahın. Plan: O-O, Fa6 ve d3'e baskı.}` },
    ],
  },
  {
    name: `${U}d4 - Benoni Yapısı`, color: "w", description: "Benoni'de merkez çoğunluğu: e5 kırılması.",
    chapters: [
      { title: "Klasik: e5 kırılması", pgn: `{Benoni yapısında beyazın merkezde, siyahın vezir kanadında çoğunluğu vardır. Beyazın ana planı e4-e5 ile merkezi açmaktır.}
1. d4 Nf6 2. c4 c5 3. d5 {★ Alan: d5 piyonu siyahı sıkıştırır.} e6 4. Nc3 exd5 5. cxd5 d6 6. e4 {★ Merkez çoğunluğu.} g6 7. Nf3 Bg7 8. Be2 O-O 9. O-O Re8 10. Nd2 {★ At c4'e: d6 zayıflığına baskı ve e5'i destekler.} Na6 11. f3 Nc7 12. a4 {★ b5'i engelle.} b6 13. Nc4 {Plan: Ff4, Ve1-g3 ve doğru anda e5. Siyahın b5'i durduruldu.}` },
      { title: "Modern: h3-Fd3 kurulumu", pgn: `{h3 ile beyaz Fg4'ü engeller, fil d3'te e4'ü destekler. Böylece siyahın taşları rahat yerleşemez.}
1. d4 Nf6 2. c4 c5 3. d5 e6 4. Nc3 exd5 5. cxd5 d6 6. e4 g6 7. h3 {★ Fg4'ü engelle.} Bg7 8. Bd3 {★ Fil e4'ü destekler.} O-O 9. Nf3 a6 10. a4 {★ b5 yine engellendi.} Nbd7 11. O-O Re8 12. Re1 c4 13. Bc2 {Plan: Ff4, e5 kırılması. Siyahın c4 piyonu ileride ama yalnız.}` },
    ],
  },
  {
    name: `${U}d4 - Carlsbad Yapısı`, color: "w", description: "Carlsbad: azınlık saldırısı ya da merkez planı.",
    chapters: [
      { title: "Azınlık saldırısı", pgn: `{Carlsbad yapısı Vezir Gambiti değişme varyantından doğar: beyaz d4-e3, siyah c6-d5. Beyazın ünlü planı az piyonla saldırmaktır: b4-b5 ile c6 piyonunu zayıflat.}
1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 {★ Yapıyı belirle.} exd5 5. Bg5 c6 6. e3 Be7 7. Bd3 Nbd7 8. Qc2 O-O 9. Nf3 Re8 10. O-O Nf8 11. Rab1 {★ Azınlık saldırısı başlıyor.} a5 12. a3 Ne4 13. Bxe7 Qxe7 14. b4 {★ b5 ile c6'ya saldırı.} axb4 15. axb4 {Plan: b5, bxc6 ile siyahta geri kalmış c6 ya da izole d5 piyonu kalır.}` },
      { title: "Merkez planı: f3 ve e4", pgn: `{Aynı yapıda beyaz atını e2'ye koyup f3-e4 ile merkezde ilerleyebilir. Bu plan şah kanadında daha keskin oyun verir.}
1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5 5. Bg5 c6 6. e3 Be7 7. Bd3 Nbd7 8. Qc2 O-O 9. Nge2 {★ At e2'de: f3 yolu açık.} Re8 10. O-O Nf8 11. f3 {★ e4 hazırlığı.} Be6 12. Rae1 {★ Kale e hattında.} N6d7 13. Bxe7 Qxe7 14. Nf4 {Plan: e4 ile merkezi aç; Af4 e6'daki fili ve d5'i hedef alır.}` },
    ],
  },
  {
    name: `${U}d4 - Fianchetto Yapısı`, color: "w", description: "Kral Hint'e karşı fiyanko: sağlam merkez, uzun vadeli baskı.",
    chapters: [
      { title: "Klasik merkez: e4 ile", pgn: `{Fiyanko kurulumunda beyazın şahı çok güvenlidir. Siyah e5 ile merkezde oynar; beyaz d4'ü korur ya da exd4 sonrası merkezdeki atıyla avantaj arar.}
1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 {★ Fiyanko: siyahın filiyle karşı karşıya.} O-O 5. Bg2 d6 6. O-O Nbd7 7. Nc3 e5 8. e4 {★ Merkezde alan.} c6 9. h3 {★ Ag4'ü engeller.} Qb6 10. Re1 exd4 11. Nxd4 Re8 12. Rb1 {Plan: Fe3, Vc2; d6 piyonu siyahın zayıf noktası.}` },
      { title: "Panno varyantına karşı", pgn: `{Siyah Ac6 ve a6 ile b5 kırılmasını hazırlar. Beyaz d5 ile atı kovalar ve vezir kanadını sağlamlaştırır.}
1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 O-O 5. Bg2 d6 6. O-O Nc6 7. Nc3 a6 8. d5 {★ Atı kenara kovala.} Na5 9. Nd2 {★ c4'ü koru, büyük çaprazı aç.} c5 10. Qc2 Rb8 11. b3 b5 12. Bb2 bxc4 13. bxc4 {Plan: Kab1, Kfe1, e4. a5'teki at kenarda kaldı.}` },
    ],
  },
  {
    name: `${U}d4 - Hollanda Yapısı`, color: "w", description: "Hollanda'ya karşı e4 kırılması ve kara karelerde oyun.",
    chapters: [
      { title: "Leningrad'a karşı", pgn: `{Leningrad Hollanda'da siyah f5-g6 kurar. Beyazın anahtar fikri: d5 ile alan, e4 ile f5 piyonunu sorgulamak.}
1. d4 f5 2. g3 {★ Fiyanko: siyahın e4 planını zorlaştırır.} Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6 7. Nc3 Qe8 8. d5 {★ e6 ve c6 karelerini al.} a5 9. Nd4 {★ At e6'yı gözetler.} Na6 10. e4 {★ f5'i sorgula.} fxe4 11. Nxe4 Nxe4 12. Bxe4 {Plan: Ae6 veya Fg2; e6 karesi siyahın zayıflığı.}` },
      { title: "Stonewall'a karşı", pgn: `{Stonewall'da siyah c6-d5-e6-f5 duvarı kurar. e5 karesi zayıftır: beyaz oraya at yerleştirir ve kara kareli filleri değişmeyi hedefler.}
1. d4 f5 2. g3 Nf6 3. Bg2 e6 4. Nf3 d5 5. O-O Bd6 6. c4 c6 7. b3 {★ Fil a3 veya b2'ye.} Qe7 8. Ne5 {★ Zayıf e5 karesinde at.} O-O 9. Bb2 b6 10. Nd2 Bb7 11. Rc1 a5 12. e3 {Plan: Ad3, Fa3 ile kara kareli fil değişimi; sonra e5 karesi kalıcı olarak beyazın.}` },
    ],
  },
  {
    name: `${U}d4 - London Yapısı`, color: "w", description: "London: e5 karesi, şah kanadı saldırısı.",
    chapters: [
      { title: "Klasik kurulum ve Ae5", pgn: `{London'da beyaz d4-e3-c3 üçgeni ve Ff4 ile kurulur. Plan: Ae5, f4 ile şah kanadında saldırı.}
1. d4 d5 2. Bf4 {★ Fil zincirin dışında.} Nf6 3. e3 e6 4. Nf3 c5 5. c3 {★ d4'ü sağlamlaştır.} Nc6 6. Nbd2 Bd6 7. Bg3 {★ Fil değişimini kabul et: h hattı açılabilir.} O-O 8. Bd3 b6 9. Ne5 {★ Merkezde güçlü at.} Bb7 10. f4 Ne7 11. Qf3 {Plan: g4-g5, Vh3; kaleler f hattına. Ae5'i kaldırmak zor.}` },
      { title: "...c5 ve ...Vb6'ya karşı", pgn: `{Siyah erken Vb6 ile b2'ye baskı yapar. Beyaz Vb3 ile değişim teklif eder; siyah c4 ile vezir kanadını kilitlerse oyun yavaşlar.}
1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6 5. Nd2 {★ Ad2: b3 karesini korur.} Qb6 6. Qb3 {★ b2 güvende.} c4 7. Qc2 Bf5 8. Qc1 e6 9. Ngf3 Be7 10. Be2 O-O 11. O-O Nh5 12. Bg5 f6 13. Bh4 {Plan: b3 ile c4 zincirini kır, e4 kırılması. Siyah vezir kanadında b5-b4.}` },
    ],
  },
  {
    name: `${U}d4 - Nimzo Yapısı`, color: "w", description: "Nimzo-Hint: çift fil karşılığında katlı c piyonları.",
    chapters: [
      { title: "Rubinstein 4.e3", pgn: `{Nimzo'da siyah Fxc3 ile beyaza katlı piyon verir, karşılığında beyaz çift fil alır. Rubinstein sisteminde beyaz merkezi sağlam tutar, sonra e4 ile filleri açar.}
1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 {★ Sağlam merkez.} O-O 5. Bd3 d5 6. Nf3 c5 7. O-O Nc6 8. a3 {★ Fili sorgula: çift fil kazan.} Bxc3 9. bxc3 dxc4 10. Bxc4 Qc7 11. Bd3 e5 12. Qc2 {★ e4 hazırlığı. Plan: e4, Fb2; çift fil açık pozisyonda güçlenir.}` },
      { title: "Klasik 4.Vc2", pgn: `{4.Vc2 ile beyaz katlı piyonu önler: Fxc3 sonrası vezirle alır. Karşılığında biraz zaman kaybeder.}
1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 {★ Katlı piyon yok.} O-O 5. a3 Bxc3+ 6. Qxc3 {★ Çift fil.} b6 7. Bg5 Bb7 8. f3 {★ e4'ü kontrol et.} h6 9. Bh4 d5 10. e3 Nbd7 11. cxd5 Nxd5 12. Bxd8 Nxc3 13. Bh4 Nd5 14. Kf2 {Vezirler değişti. Plan: Fd3, Ae2; çift fil sonoyunda avantaj.}` },
    ],
  },
  {
    name: `${U}d4 - Vezir Gambiti Kabulü Yapısı`, color: "b", description: "VGK: izole piyona karşı abluka ve vezir kanadı çoğunluğu.",
    chapters: [
      { title: "Klasik: ...c5 ve ...b5", pgn: `{Vezir Gambiti Kabulü'nde siyah merkezi bırakır, sonra c5 ile vurur. Beyazda çoğunlukla izole d4 piyonu oluşur; siyah vezir kanadında b5 ile alan alır.}
1. d4 d5 2. c4 dxc4 3. Nf3 Nf6 4. e3 e6 5. Bxc4 c5 {★ Merkeze vur.} 6. O-O a6 {★ b5 hazırlığı.} 7. Qe2 b5 8. Bb3 Bb7 {★ Büyük çapraz.} 9. Rd1 Nbd7 10. Nc3 Qc7 11. e4 cxd4 12. Nxd4 Bc5 {Plan: O-O, Kfd8; Fb7 e4'e baskı. Beyazın e5 hamlesine hazır ol.}` },
      { title: "3.e4 Af6 hattı", pgn: `{Beyaz 3.e4 ile merkezi alırsa siyah hemen e4'e saldırır. At d5'e yerleşir, siyah fili zincirin dışına çıkarır.}
1. d4 d5 2. c4 dxc4 3. e4 Nf6 {★ e4'e saldır.} 4. e5 Nd5 {★ At merkezde.} 5. Bxc4 Nb6 6. Bb3 Nc6 {★ d4'e baskı.} 7. Ne2 Bf5 8. Nbc3 e6 9. O-O Qd7 10. a3 O-O-O {Siyah uzun rok yaptı: d hattında d4 piyonuna baskı. Plan: Ff5-g6, h5.}` },
    ],
  },
  {
    name: `${U}d4 - Vezir Gambiti Reddi Yapısı`, color: "b", description: "VGR: Tartakower'de asılı piyonlar, Lasker'de sadeleşme.",
    chapters: [
      { title: "Tartakower: asılı piyonlar", pgn: `{Tartakower'de siyah b6-Fb7 kurar. Değişimlerden sonra c5-d5'te "asılı piyonlar" oluşur: aktif ama hedef olabilir. Siyah onları dinamik kullanmalıdır.}
1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 h6 7. Bh4 b6 {★ Tartakower.} 8. cxd5 Nxd5 9. Bxe7 Qxe7 10. Nxd5 exd5 11. Rc1 Be6 12. Qa4 c5 {★ Asılı piyonlar: c5-d5.} 13. Qa3 Rc8 {★ c5'i koru. Plan: Ad7, c4 veya d4 ile ilerleme; piyonları sabit bırakma.}` },
      { title: "Lasker savunması", pgn: `{Lasker'de siyah Ae4 ile taş değişip alan sıkıntısını çözer. Sonra c6 ve e5 ile merkezi rahatlatır.}
1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 h6 7. Bh4 Ne4 {★ Değişimle rahatla.} 8. Bxe7 Qxe7 9. Rc1 c6 10. Be2 Nxc3 11. Rxc3 dxc4 12. Bxc4 Nd7 13. O-O e5 {★ Kurtarıcı kırılma: c8 fili açılır. Siyah dengede.}` },
    ],
  },
  {
    name: `${U}d4 - Yarı-Slav Yapısı`, color: "b", description: "Yarı-Slav: Meran ve Moskova planları.",
    chapters: [
      { title: "Meran: ...b5 ve ...c5", pgn: `{Meran'da siyah c4'ü alır, b5 ile zaman kazanır, sonra c5 ile merkezi vurur. Fil b7'de büyük çaprazda güçlüdür.}
1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. e3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5 {★ Tempoyla genişle.} 8. Bd3 Bb7 9. O-O a6 10. e4 c5 {★ Merkeze vur.} 11. d5 Qc7 {Plan: c4 veya Fd6, O-O; d5 piyonu ileride ama siyahın vezir kanadı çoğunluğu güçlü.}` },
      { title: "Moskova: çift fil", pgn: `{5.Fg5 h6 Fxf6 sonrası siyah çift file sahip olur. Yapı sağlamdır; siyah e5 ile merkezi açarak fillerini canlandırır.}
1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. Bg5 h6 {★ Fili sorgula.} 6. Bxf6 Qxf6 {★ Çift fil siyahın.} 7. e3 Nd7 8. Bd3 dxc4 9. Bxc4 g6 10. O-O Bg7 {★ Fil büyük çaprazda.} 11. e4 e5 {★ Merkez kırılması.} 12. d5 O-O {Plan: Ab6, Kd8; filler açıldıkça siyah üstünleşir.}` },
    ],
  },
  {
    name: `${U}e4 - 1.e4-d5'e Karşı (Beyaz) Yapısı`, color: "w", description: "İskandinav'a karşı gelişme üstünlüğü.",
    chapters: [
      { title: "3...Va5: gelişme üstünlüğü", pgn: `{İskandinav'da siyah vezirini erken çıkarır. Beyazın planı hızlı gelişip veziri kovalamak ve merkezde d4 ile alan tutmaktır.}
1. e4 d5 2. exd5 Qxd5 3. Nc3 {★ Tempo kazan.} Qa5 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5 7. Bd2 {★ Ad5 tehdidi: vezir açığa çıkar.} e6 8. Nd5 Qd8 9. Nxf6+ Qxf6 10. Qe2 Nd7 11. O-O-O {★ Uzun rok: d hattında baskı. Plan: d5 kırılması, g4 ile şah kanadı.}` },
      { title: "2...Af6: merkez alanı", pgn: `{Siyah 2...Af6 ile veziri saklarsa beyaz c4 ile merkezde alan kazanır, sonra d5 ile atları kovalar.}
1. e4 d5 2. exd5 Nf6 3. d4 Nxd5 4. Nf3 g6 5. Be2 Bg7 6. O-O O-O 7. c4 {★ Atı kovala, merkezi al.} Nb6 8. Nc3 Nc6 9. d5 {★ Alan.} Ne5 10. Nxe5 Bxe5 11. Be3 {Plan: Vd2, Fd4; d5 piyonu siyahı sıkıştırır.}` },
    ],
  },
  {
    name: `${U}e4 - Açık Oyun Yapısı`, color: "b", description: "1.e4 e5: Giuoco Pianissimo ve Berlin yapıları.",
    chapters: [
      { title: "Giuoco Pianissimo", pgn: `{Yavaş İtalyan'da iki taraf da sağlam kurulur. Siyahın planı: Fa7 ile fili koru, doğru anda d5 ile merkezi aç.}
1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O a6 {★ Fil için kaçış yolu.} 7. a4 Ba7 {★ Fil a7'de güvende.} 8. Re1 O-O 9. h3 h6 {★ Fg5 iğnesini engelle.} 10. Nbd2 Re8 11. b4 Be6 {★ c4 filini değiş. Plan: Ae7-g6, d5.}` },
      { title: "Berlin sonoyunu", pgn: `{Berlin savunmasında vezirler erkenden değişir. Siyahın katlı piyonları var ama çift fili ve sağlam yapısı iyi denge verir.}
1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 {★ Berlin.} 4. O-O Nxe4 {★ Piyonu al, geri vermeye hazırla.} 5. d4 Nd6 6. Bxc6 dxc6 7. dxe5 Nf5 8. Qxd8+ Kxd8 {★ Şah merkezde ama vezir yok, tehlike de yok.} 9. Nc3 Ke8 10. h3 h5 {Plan: Fe7, Ke8-c8 yürüyüşü yok, h5 ile şah kanadında alan; çift fil sonoyunda değerli.}` },
    ],
  },
  {
    name: `${U}e4 - Açık Sicilya (Beyaz) Yapısı`, color: "w", description: "Açık Sicilya: uzun rok ve şah kanadı piyon saldırısı.",
    chapters: [
      { title: "İngiliz saldırısı (Najdorf)", pgn: `{İngiliz saldırısında beyaz Fe3-f3-Vd2 kurar, uzun rok yapar ve g4-g5 ile şah kanadından saldırır. Taraflar zıt kanatlarda yarışır.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 {★ İngiliz saldırısı.} e5 7. Nb3 Be6 8. f3 {★ g4 için hazırlık, e4 sağlam.} Be7 9. Qd2 O-O 10. O-O-O {★ Zıt rok: yarış başladı.} Nbd7 11. g4 b5 12. g5 Nh5 {Plan: Ad5, h4-h5; d5 karesi beyazın anahtar noktası.}` },
      { title: "Yugoslav saldırısı (Ejderha)", pgn: `{Ejderha'ya karşı Yugoslav: Fe3, f3, Vd2, uzun rok, h4-h5 ile h hattını açmak. Plan basit: Fh6 ile Ejderha'nın filini değiş, h hattından mat ara.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 {★ Fh6 hazırlığı.} Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Bb3 {★ Fil güvende.} Ne5 12. h4 {★ h hattını aç.} h5 {Plan: Fg5, g4; siyah c hattında kale fedası arar.}` },
    ],
  },
  {
    name: `${U}e4 - Alapin (Beyaz) Yapısı`, color: "w", description: "Alapin: izole piyonla aktif taşlar.",
    chapters: [
      { title: "2...Af6: izole piyonla saldırı", pgn: `{Alapin çoğu zaman beyaza izole d4 piyonu verir. İzole piyonun sahibi aktif taşlarla şah kanadında saldırmalıdır.}
1. e4 c5 2. c3 {★ d4 için hazırlık.} Nf6 3. e5 Nd5 4. d4 cxd4 5. Nf3 e6 6. cxd4 d6 7. Bc4 Nc6 8. O-O Be7 9. Qe2 O-O 10. Nc3 Nxc3 11. bxc3 dxe5 12. dxe5 {Yapı değişti: e5 piyonu siyahın şahını sıkıştırır. Plan: Fd3, Ve4, Kd1.}` },
      { title: "2...d5: vezirle merkez", pgn: `{Siyah 2...d5 ile veziri çıkarırsa beyaz merkezi tutar ve atla tempo kazanır.}
1. e4 c5 2. c3 d5 3. exd5 Qxd5 4. d4 Nf6 5. Nf3 Bg4 6. Be2 e6 7. h3 {★ Fili sorgula.} Bh5 8. O-O Nc6 9. Be3 cxd4 10. cxd4 Be7 11. Nc3 {★ Tempo.} Qd6 {Plan: Vb3, Kad1; izole piyonun arkasında aktif oyun, d5 kırılması.}` },
    ],
  },
  {
    name: `${U}e4 - Ejderha Yapısı`, color: "b", description: "Ejderha: c hattı, büyük çapraz ve kale fedası.",
    chapters: [
      { title: "Yugoslav'a karşı karşı-saldırı", pgn: `{Yugoslav saldırısında yarış vardır: beyaz h hattında, siyah c hattında oynar. Ejderha filinin büyük çaprazı ve c3'teki kale fedası siyahın silahlarıdır.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 {★ Ejderha.} 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 {★ c hattı siyahın.} 11. Bb3 Ne5 {★ At c4'e gidecek.} 12. h4 Nc4 13. Bxc4 Rxc4 {★ Kale aktif.} 14. g4 Qa5 {★ Vezir saldırıya katıldı. Plan: Kfc8, Kxc3 fedası, b5-b4.}` },
      { title: "Klasik Fe2 hattı", pgn: `{Beyaz sakin Fe2 ile oynarsa yarış yoktur. Siyah Fe6 ve Vc8 ile beyaz kareleri kontrol eder, d5 kırılmasını hazırlar.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be2 Bg7 7. O-O O-O 8. Be3 Nc6 9. Nb3 Be6 {★ Fil d5 ve c4'ü kontrol eder.} 10. f4 Qc8 {★ Vezir c8'den h3 ve c4'e bakar.} 11. h3 Bc4 {★ Fil değişimi: beyazın e2 fili gidince beyaz kareler zayıflar.}` },
    ],
  },
  {
    name: `${U}e4 - Fil Açılışı Yapısı`, color: "w", description: "Fil Açılışı: d3 ile yavaş kurulum ve Ad2-f1-g3 manevrası.",
    chapters: [
      { title: "Yavaş kurulum: Ad2-f1-g3", pgn: `{Fil Açılışı'nda beyaz d3-c3 ile sağlam kurulur. Klasik manevra Ad2-f1-g3: at şah kanadına gelir, f5 karesini gözetler.}
1. e4 e5 2. Bc4 {★ f7'ye bakan fil.} Nf6 3. d3 {★ Sağlam merkez.} Bc5 4. Nf3 d6 5. c3 O-O 6. O-O a6 7. Bb3 Ba7 8. Nbd2 Nc6 9. h3 Be6 10. Re1 h6 11. Nf1 Re8 12. Ng3 {★ At şah kanadında. Plan: Fe3, d4 kırılması veya Ah4-f5.}` },
      { title: "2...Af6 3.d3 d5 hattı", pgn: `{Siyah d5 ile merkezi hemen açarsa beyaz gelişme farkını kullanır ve e hattında baskı kurar.}
1. e4 e5 2. Bc4 Nf6 3. d3 d5 4. exd5 Nxd5 5. Nf3 Nc6 6. O-O Bg4 7. h3 {★ Fili sorgula.} Bh5 8. Re1 {★ e5'e baskı.} f6 9. Nbd2 Qd7 10. Ne4 {★ At merkezde. Plan: Ag3, c3, d4; siyahın şahı merkezde.}` },
    ],
  },
  {
    name: `${U}e4 - Fransız Winawer Yapısı`, color: "b", description: "Winawer: katlı piyonlara karşı kapalı merkez.",
    chapters: [
      { title: "7.Vg4 O-O hattı", pgn: `{Winawer'de siyah çift fili verip beyaza katlı c piyonları bırakır. Beyaz şah kanadında saldırır; siyah kapalı merkez ve vezir kanadı baskısıyla cevap verir.}
1. e4 e6 2. d4 d5 3. Nc3 Bb4 {★ Winawer.} 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7 7. Qg4 O-O {★ Şahı güvenceye al.} 8. Bd3 Nbc6 9. Qh5 Ng6 {★ h7'yi koru.} 10. Nf3 Qc7 11. Be3 c4 {★ Vezir kanadını kilitle.} 12. Bxg6 fxg6 13. Qg4 Qf7 {Plan: Fd7, Kae8, e8'den f hattına; c3 ve a3 piyonları uzun vadeli hedef.}` },
      { title: "Pozisyonel 7.Af3", pgn: `{Beyaz sakin oynarsa siyah iyi filini değişmeyi ister: b6-Fa6 ile beyazın beyaz kareli filini takas eder.}
1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7 7. Nf3 b6 {★ Fil a6'ya.} 8. a4 Ba6 {★ Kötü fili değiş.} 9. Bxa6 Nxa6 10. Qe2 Nb8 {★ At c6'ya dönüyor.} 11. O-O Nbc6 {Plan: Vd7, Ac6-a5-c4. Beyaz kare zayıflıklar beyazın sorunu.}` },
    ],
  },
  {
    name: `${U}e4 - Fransız Yapısı`, color: "b", description: "Fransız: zincirin tabanına saldırı.",
    chapters: [
      { title: "İlerleme: d4'e baskı", pgn: `{Fransız ilerlemede beyazın piyon zinciri d4-e5'tedir. Siyahın kuralı: zincirin tabanına (d4) saldır. Vb6, Ac6, Af5 hepsi d4'ü hedefler.}
1. e4 e6 2. d4 d5 3. e5 c5 {★ Zincirin tabanına vur.} 4. c3 Nc6 5. Nf3 Qb6 {★ d4 ve b2'ye baskı.} 6. a3 c4 7. Nbd2 Na5 {★ b3 karesine bak.} 8. Be2 Bd7 9. O-O Ne7 10. Rb1 Nf5 {Af5 d4'e üçüncü baskı. Plan: Fe7, h5; beyaz b3 oynayamaz.}` },
      { title: "Tarrasch 3.Ad2 c5", pgn: `{Tarrasch'ta siyah çoğunlukla izole d5 piyonu alır. Karşılığında taşları çok aktiftir: açık hatlar ve serbest filler.}
1. e4 e6 2. d4 d5 3. Nd2 c5 {★ Merkeze vur.} 4. exd5 exd5 5. Ngf3 Nc6 6. Bb5 Bd6 7. dxc5 Bxc5 8. O-O Nge7 {★ At e7'de: iğne yok.} 9. Nb3 Bd6 10. Re1 O-O 11. Bd3 Bg4 {★ Taşlar aktif. Plan: Ag6, Vc7; d5 ilerlemesi.}` },
    ],
  },
  {
    name: `${U}e4 - Fransız'a Karşı (Beyaz) Yapısı`, color: "w", description: "Fransız'a karşı alan avantajı ve şah kanadı.",
    chapters: [
      { title: "İlerleme: Milner-Barry fikri", pgn: `{İlerleme varyantında beyaz alan alır. Siyah d4'e baskı yaparsa beyaz d4 piyonunu feda edip gelişme üstünlüğüyle oynayabilir.}
1. e4 e6 2. d4 d5 3. e5 {★ Alan.} c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3 {★ Gelişmeyi önde tut.} cxd4 7. cxd4 Bd7 8. O-O Nxd4 9. Nxd4 Qxd4 10. Nc3 {★ Piyon karşılığında gelişme.} a6 11. Qe2 {Plan: Kd1, Ab5; siyahın veziri merkezde rahatsız edilir.}` },
      { title: "Steinitz 4.e5 Afd7 5.f4", pgn: `{Steinitz yapısında beyaz f4 ile e5'i destekler, uzun rok yapıp şah kanadında f5 ile saldırır.}
1. e4 e6 2. d4 d5 3. Nc3 Nf6 4. e5 {★ Atı kovala.} Nfd7 5. f4 {★ e5'i sağlamlaştır.} c5 6. Nf3 Nc6 7. Be3 cxd4 8. Nxd4 Bc5 9. Qd2 O-O 10. O-O-O {★ Zıt rok.} a6 11. h4 {Plan: h5, Kh3; f5 kırılması.}` },
    ],
  },
  {
    name: `${U}e4 - Hızlandırılmış Ejderha Yapısı`, color: "b", description: "Maroczy bağına karşı sabır ve kara kareler.",
    chapters: [
      { title: "Maroczy bağı", pgn: `{Beyaz c4-e4 ile Maroczy bağını kurarsa d5 kırılması zorlaşır. Siyah taş değiştirip alan açar, kara karelerde (c5, d4) oyun arar.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. c4 Nf6 6. Nc3 d6 7. Be2 Nxd4 {★ Değişimle alan aç.} 8. Qxd4 Bg7 9. Be3 O-O 10. Qd2 Be6 {★ c4'e baskı.} 11. O-O Qa5 {★ Vezir aktif.} 12. Rab1 Rfc8 13. b3 a6 {Plan: b5 kırılması; c4 piyonu hedef.}` },
      { title: "5.Ac3: tek hamlede d5", pgn: `{Beyaz c4 oynamazsa Hızlandırılmış Ejderha'nın avantajı ortaya çıkar: siyah d6 oynamadan d5'i tek hamlede yapabilir.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. Nc3 Bg7 6. Be3 Nf6 7. Bc4 O-O 8. Bb3 d6 9. f3 Bd7 10. Qd2 Nxd4 {★ Değişim.} 11. Bxd4 b5 {★ Vezir kanadında hızlı karşı oyun: Yugoslav'dan bir tempo önde.}` },
    ],
  },
  {
    name: `${U}e4 - İspanyol Yapısı`, color: "w", description: "Kapalı İspanyol: e5'e uzun vadeli baskı.",
    chapters: [
      { title: "Chigorin: Ad2-f1-g3", pgn: `{Kapalı İspanyol'da beyaz d4 ile merkezi korur, atını Ad2-f1-g3 yolundan şah kanadına getirir. Siyahın vezir kanadı çoğunluğu ile beyazın merkezi yarışır.}
1. e4 e5 2. Nf3 Nc6 3. Bb5 {★ e5'in koruyucusuna baskı.} a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 {★ d4 hazırlığı, fil için c2 yolu.} O-O 9. h3 {★ Fg4'ü engelle.} Na5 10. Bc2 c5 11. d4 Qc7 12. Nbd2 cxd4 13. cxd4 Nc6 14. Nb3 {Plan: Fd2, Kc1; c hattı ve d5 ilerlemesi.}` },
      { title: "d5 ile kapalı merkez", pgn: `{Beyaz d5 ile merkezi kapatırsa oyun kanatlara kayar: beyaz a4 ile vezir kanadında, sonra Af1-g3 ile şah kanadında oynar.}
1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Na5 10. Bc2 c5 11. d4 Qc7 12. Nbd2 Nc6 13. d5 {★ Merkezi kapat, atı kovala.} Nd8 14. a4 {★ Vezir kanadını aç.} Rb8 15. axb5 axb5 16. b4 {★ c5'i sabitle. Plan: Af1-g3, Ah2-g4; siyahın taşları sıkışık.}` },
    ],
  },
  {
    name: `${U}e4 - İtalyan Yapısı`, color: "w", description: "Giuoco Pianissimo: yavaş manevra, d4 kırılması.",
    chapters: [
      { title: "Pianissimo: b4 ve d4", pgn: `{Yavaş İtalyan'da beyaz c3-d3 ile kurulur. Plan: önce vezir kanadında alan (a4, b4), sonra d4 ile merkez.}
1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 {★ d4 hazırlığı.} Nf6 5. d3 d6 6. O-O a6 7. a4 {★ Vezir kanadında alan.} Ba7 8. h3 O-O 9. Re1 h6 10. Nbd2 Be6 11. Bxe6 fxe6 12. b4 {★ Plan: Fb2, Vb3; e6 piyonu siyahın zayıflığı, d4 kırılması hazır.}` },
      { title: "Şah kanadı manevrası", pgn: `{At d2'den c4 ve e3'e gider: e3'teki at f5 ve d5'i gözetir. Fil c2'ye çekilip şah kanadına bakar.}
1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 O-O 6. O-O d6 7. Bb3 a6 8. Nbd2 Ba7 9. Nc4 {★ At manevrası.} h6 10. Ne3 {★ f5 ve d5 karelerine bak.} Re8 11. h3 Be6 12. Bc2 {★ Fil şah kanadına yönelir.} d5 {Plan: exd5 Axd5, Axd5 Vxd5 sonra d4 veya Ah4-f5.}` },
    ],
  },
  {
    name: `${U}e4 - Kan Yapısı`, color: "b", description: "Kan Sicilya: esnek kurulum ve Kirpi yapısı.",
    chapters: [
      { title: "Maroczy'e karşı fiyanko", pgn: `{Kan'da siyah a6-e6 ile esnek kurulur. Beyaz c4 ile Maroczy bağı kurarsa siyah fiyanko yapıp kara karelerde oynar.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 a6 {★ Kan: Ab5'i engelle, b5 hazırlığı.} 5. Bd3 Nf6 6. O-O Qc7 7. Qe2 d6 8. c4 g6 {★ Fiyanko: e5 ve d4 karelerine bak.} 9. Nc3 Bg7 10. Nf3 O-O 11. Bf4 Nc6 {Plan: Ae5, Fd7, b5 kırılması.}` },
      { title: "5.Ac3 Vc7 hattı", pgn: `{Beyaz atı c3'e getirirse siyah Vc7-Ac6 ile merkezde baskı kurar, Ae5 ile beyazın filini değişmeyi hedefler.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 a6 5. Nc3 Qc7 {★ e5 karesini kontrol et.} 6. Bd3 Nc6 7. Be3 Nf6 8. O-O Bd6 9. Kh1 Ne5 {★ Fili değişmeyi hedefle.} 10. f4 Nxd3 11. Qxd3 b5 {★ Çift fil siyahın. Plan: Fb7, Kc8; vezir kanadında alan.}` },
    ],
  },
  {
    name: `${U}e4 - Kapalı Sicilya (Beyaz) Yapısı`, color: "w", description: "Kapalı Sicilya: f4-f5 ile şah kanadı saldırısı.",
    chapters: [
      { title: "f4 ile şah kanadı", pgn: `{Kapalı Sicilya'da beyaz d4 oynamaz. Plan: g3-Fg2, f4 ve doğru anda f5 ile şah kanadını açmak.}
1. e4 c5 2. Nc3 Nc6 3. g3 {★ Fiyanko.} g6 4. Bg2 Bg7 5. d3 d6 6. f4 {★ Şah kanadında alan.} e6 7. Nf3 Nge7 8. O-O O-O 9. Be3 Nd4 10. Qd2 Rb8 11. Nd1 b5 12. c3 Nxf3+ 13. Bxf3 {Plan: Ff2, g4, f5; siyahın b hattındaki oyunu yavaş.}` },
      { title: "Ae2 ve Ad1 manevrası", pgn: `{Beyaz atlarını e2 ve d1'e getirip c3 ile Ad4'ü kovalar. Böylece hem merkezi korur hem şah kanadı saldırısını hazırlar.}
1. e4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. d3 e6 6. Be3 {★ c5'e baskı.} d6 7. Qd2 {★ Fh6 fikri.} Rb8 8. Nge2 Nd4 9. O-O b5 10. Nd1 {★ c3 için yol aç.} b4 11. c3 bxc3 12. bxc3 Nxe2+ 13. Qxe2 Ne7 14. f4 {★ Plan: f5, Ae3-g4; d3-d4 ile merkez.}` },
    ],
  },
  {
    name: `${U}e4 - Karo-Kann'a Karşı (Beyaz) Yapısı`, color: "w", description: "Karo-Kann'a karşı alan ve h piyonuyla sıkıştırma.",
    chapters: [
      { title: "İlerleme: Kısa sistemi", pgn: `{İlerleme varyantında beyaz e5 ile alan alır, sakin gelişir. Siyah c5 ile vurursa beyaz c4 ile merkezi açıp gelişme farkını kullanır.}
1. e4 c6 2. d4 d5 3. e5 {★ Alan.} Bf5 4. Nf3 e6 5. Be2 c5 6. Be3 {★ c5'e baskı.} Nd7 7. O-O Ne7 8. c4 {★ Merkezi aç.} dxc4 9. Na3 Nd5 10. Nxc4 Be7 {Plan: Ad6+ fikri, Vb3; beyaz daha iyi gelişmiş.}` },
      { title: "Klasik 4...Ff5", pgn: `{Klasik Karo-Kann'da beyaz h4-h5 ile siyahın filini sıkıştırır, uzun rok yapıp alan avantajını kullanır.}
1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 {★ Fili kovala.} Bg6 6. h4 {★ h5 ile fili hapset.} h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6 11. Bd2 Ngf6 12. O-O-O {★ Uzun rok.} Be7 {Plan: Ae4, Kh1-e1; h5 piyonu siyahın şah kanadını kilitler.}` },
    ],
  },
  {
    name: `${U}e4 - Klasik Sicilya Yapısı`, color: "b", description: "Klasik Sicilya: Richter-Rauzer ve Sozin'e karşı.",
    chapters: [
      { title: "Richter-Rauzer", pgn: `{Rauzer'de beyaz Fg5 ile siyahın şah kanadını bozar. Siyah gxf6 sonrası çift file ve merkezde güçlü piyonlara sahip olur.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 Nc6 {★ Klasik Sicilya.} 6. Bg5 e6 7. Qd2 a6 8. O-O-O Bd7 9. f4 b5 {★ Vezir kanadında hızlı karşı oyun.} 10. Bxf6 gxf6 {★ Çift fil, f5 kırılması fikri.} 11. Kb1 Qb6 {Plan: Fe7, şahı merkezde ya da uzun rokta tut; f5 ve b4 ile iki kanatta oyna.}` },
      { title: "Sozin 6.Fc4", pgn: `{Sozin'de beyazın fili e6'ya bakar. Siyah Ac5 veya Aa5 ile bu fili değişmeyi hedefler.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 Nc6 6. Bc4 e6 {★ Fili kapat.} 7. Be3 Be7 8. Qe2 a6 9. O-O-O Qc7 10. Bb3 O-O 11. Rhg1 Nd7 {★ At c5'e gidecek.} 12. g4 Nc5 {★ Fb3'ü değişmeye hazır. Plan: b5, Fd7; c hattında karşı saldırı.}` },
    ],
  },
  {
    name: `${U}e4 - Najdorf Yapısı`, color: "b", description: "Najdorf: d5 karesi ve vezir kanadı karşı oyunu.",
    chapters: [
      { title: "6.Fe2 e5: d5 karesi", pgn: `{Najdorf'ta siyah e5 oynayınca d5 karesi zayıflar ama siyahın merkez kontrolü ve aktif taşları bunu dengeler. Kural: d5 karesini asla beyaza bırakma.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 {★ Najdorf.} 6. Be2 e5 {★ Merkezde alan.} 7. Nb3 Be7 8. O-O O-O 9. Be3 Be6 {★ d5'i kontrol et.} 10. Qd2 Nbd7 11. a4 Rc8 12. a5 Qc7 {Plan: Kfd8, b5 veya d5 kırılması.}` },
      { title: "6.Fg5 e6: keskin hat", pgn: `{6.Fg5'te beyaz f4-Vf3 ile hızlı saldırır. Siyah vezir kanadında b5 ile karşılık verir; taraflar zıt kanatlarda yarışır.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bg5 e6 7. f4 Be7 8. Qf3 Qc7 9. O-O-O Nbd7 10. g4 b5 {★ Karşı saldırı.} 11. Bxf6 Nxf6 12. g5 Nd7 13. f5 Nc5 {★ At merkezde. Plan: b4, Fb7; e4'e baskı.}` },
    ],
  },
  {
    name: `${U}e4 - Petroff Yapısı`, color: "b", description: "Petroff: simetrik merkez ve aktif atlar.",
    chapters: [
      { title: "Klasik 3.Axe5", pgn: `{Petroff'ta siyah simetrik oynar. Ae4 merkezde güçlüdür; siyah onu destekleyip gerekirse değişir.}
1. e4 e5 2. Nf3 Nf6 {★ Petroff.} 3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5 {★ At e4'te sağlam.} 6. Bd3 Nc6 7. O-O Be7 8. c4 Nb4 {★ Fili kovala.} 9. Be2 O-O 10. Nc3 Bf5 11. a3 Nxc3 12. bxc3 Nc6 {Plan: dxc4, Fd6; beyazın c3 piyonu zayıf.}` },
      { title: "3.d4 hattı", pgn: `{3.d4'te siyah piyonu geri alır ve sağlam kalır.}
1. e4 e5 2. Nf3 Nf6 3. d4 Nxe4 {★ Karşı saldırı.} 4. Bd3 d5 5. Nxe5 Nd7 {★ Güçlü atı değiş.} 6. Nxd7 Bxd7 7. O-O Bd6 {★ Hızlı gelişme.} 8. c4 c6 9. Nc3 Nxc3 10. bxc3 O-O {Eşit yapı: siyahın taşları rahat. Plan: Vh4 ile şah kanadında baskı.}` },
    ],
  },
  {
    name: `${U}e4 - Rossolimo ve Moskova (Beyaz) Yapısı`, color: "w", description: "Fb5 sistemleri: yapı bozma ve hızlı gelişme.",
    chapters: [
      { title: "Rossolimo 3.Fb5", pgn: `{Rossolimo'da beyaz Fxc6 ile siyahın piyonlarını katlar. Plan: d3-h3-Fe3, Fh6 ile Ejderha filini değiş, siyahın katlı piyonlarını hedef al.}
1. e4 c5 2. Nf3 Nc6 3. Bb5 {★ Rossolimo.} g6 4. Bxc6 {★ Yapıyı boz.} dxc6 5. d3 Bg7 6. h3 Nf6 7. Nc3 O-O 8. Be3 b6 9. Qd2 e5 10. Bh6 {★ Kara kareli fili değiş. Plan: Ah2, f4; d5 ve e5 kareleri.}` },
      { title: "Moskova 3.Fb5+", pgn: `{Moskova'da beyaz filini değişip c4 ile Maroczy yapısı kurar: alan avantajı ve d5 karesi.}
1. e4 c5 2. Nf3 d6 3. Bb5+ {★ Moskova.} Bd7 4. Bxd7+ Qxd7 5. c4 {★ Maroczy yapısı.} Nc6 6. Nc3 g6 7. d4 cxd4 8. Nxd4 Bg7 9. Be3 Nf6 10. f3 {★ e4'ü sağlamlaştır.} O-O 11. O-O {Plan: Vd2, Kac1, b3; d5 karesine at.}` },
    ],
  },
  {
    name: `${U}e4 - Scheveningen Yapısı`, color: "b", description: "Scheveningen: küçük merkez (d6-e6) ve esnek oyun.",
    chapters: [
      { title: "Klasik Fe2", pgn: `{Scheveningen'de siyahın d6-e6 küçük merkezi sağlamdır. Beyaz f4-e5 veya g4 ile saldırır; siyah vezir kanadında b5 ve d5 kırılmalarıyla oynar.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e6 {★ Scheveningen.} 6. Be2 Be7 7. O-O O-O 8. f4 Nc6 9. Be3 a6 10. a4 Qc7 11. Kh1 Re8 {★ e5'e karşı hazırlık: fil f8'e gidebilir.} 12. Bf3 Rb8 {★ b5 hazırlığı. Plan: Axd4, e5 veya b5.}` },
      { title: "İngiliz saldırısına karşı", pgn: `{Beyaz g4 ile şah kanadına saldırırsa siyah hızlı b5-b4 ile karşı oyun kurar, merkezde d5 ile patlar.}
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e6 6. Be3 a6 7. f3 b5 {★ Vakit kaybetme.} 8. g4 h6 9. Qd2 Nbd7 10. O-O-O Bb7 11. h4 b4 {★ Atı kovala.} 12. Na4 d5 {★ Merkez kırılması: kanattaki saldırıya merkezden cevap.}` },
    ],
  },
  {
    name: `${U}e4 - Sveshnikov Yapısı`, color: "b", description: "Sveshnikov: d5 zayıflığı karşılığında aktif oyun.",
    chapters: [
      { title: "9.Fxf6 gxf6: f5 kırılması", pgn: `{Sveshnikov'da siyah e5 ile d5 karesini zayıflatır ama zaman kazanır. 9.Fxf6 gxf6 sonrası siyahın çift fili ve f5 kırılması vardır.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 {★ Sveshnikov.} 6. Ndb5 d6 7. Bg5 a6 8. Na3 b5 {★ a3'teki atı oyun dışında bırak.} 9. Bxf6 gxf6 10. Nd5 f5 {★ Merkezi kır.} 11. Bd3 Be6 12. Qh5 Bg7 {Plan: O-O, f4, Fxd5; a3'teki at hâlâ uzakta.}` },
      { title: "9.Ad5 hattı", pgn: `{9.Ad5'te beyaz d5'e at yerleştirir. Siyah kara kareli filini aktif tutar (Fg5) ve vezir kanadında a5-b4 ile oynar.}
1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 6. Ndb5 d6 7. Bg5 a6 8. Na3 b5 9. Nd5 Be7 10. Bxf6 Bxf6 11. c3 O-O 12. Nc2 Bg5 {★ İyi fil aktif.} 13. a4 bxa4 14. Rxa4 a5 {★ b4 karesi için hazırlık. Plan: Kb8, Fe6.}` },
    ],
  },
  {
    name: `${U}e4 - Taimanov Yapısı`, color: "b", description: "Taimanov: esnek taşlar, e5 ve b4 kareleri.",
    chapters: [
      { title: "İngiliz saldırısına karşı", pgn: `{Taimanov'da siyah Ac6-Vc7 ile esnek kurulur. İngiliz saldırısına karşı Fb4 ve Ae5 ile beyazın vezir kanadına baskı yapar.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6 {★ Taimanov.} 5. Nc3 Qc7 6. Be3 a6 7. Qd2 Nf6 8. O-O-O Bb4 {★ c3'e baskı.} 9. f3 Ne5 {★ c4 karesine bak.} 10. Nb3 b5 {Plan: Fb7, Kc8; uzun rok yapan beyaz şaha saldırı.}` },
      { title: "6.Fe2 hattı", pgn: `{Sakin Fe2 kurulumunda siyah Fb4 ile ata baskı yapar. Beyaz Aa4 ile b6'ya sıçrarsa siyah fil yerine taş değişimini kabul eder.}
1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6 5. Nc3 Qc7 6. Be2 a6 7. O-O Nf6 8. Be3 Bb4 {★ Aktif fil.} 9. Na4 Be7 10. Nxc6 bxc6 {★ Merkeze doğru al.} 11. Nb6 Rb8 12. Nxc8 Qxc8 {Plan: d5, c5; çift fil yok ama merkez güçlü.}` },
    ],
  },
  {
    name: `${U}e4 - Viyana Yapısı`, color: "w", description: "Viyana: f4 ile f hattı ve gelişme.",
    chapters: [
      { title: "Viyana gambiti", pgn: `{Viyana'da beyaz f4 ile e5'i sorgular. Plan: f hattını açmak, hızlı gelişip rok yapmak.}
1. e4 e5 2. Nc3 {★ Viyana.} Nf6 3. f4 {★ Gambit.} d5 4. fxe5 Nxe4 5. Nf3 Be7 6. d4 O-O 7. Bd3 f5 8. exf6 Bxf6 9. O-O {★ f hattı açık. Plan: Axe4 dxe4 Fxe4; f7 hedef.}` },
      { title: "3.Fc4 sistemi", pgn: `{Fil c4'te f7'ye bakar. Beyaz d3 ile sağlam kurulur, siyahın taş değişimlerinden sonra yarı açık b hattı ve merkez kalır.}
1. e4 e5 2. Nc3 Nc6 3. Bc4 Nf6 4. d3 {★ Sağlam kurulum.} Bb4 5. Nf3 d6 6. O-O Bxc3 7. bxc3 {★ Merkeze doğru al.} Na5 8. Bb3 Nxb3 9. axb3 O-O 10. c4 {★ d5 karesi. Plan: Ah4-f5, f4; a hattı açık.}` },
    ],
  },
  {
    name: "Usta Hazırlık · 1.e4-d5 Siyah", color: "b", description: "İskandinav: vezirle hızlı merkez, sağlam yapı.",
    chapters: [
      { title: "3...Vd6 ana yapı", pgn: `{İskandinav'da siyah c6-e6 ile Karo-Kann'a benzer sağlam bir yapı kurar. Fil önce zincirin dışına çıkar.}
1. e4 d5 {★ İskandinav.} 2. exd5 Qxd5 3. Nc3 Qd6 {★ Vezir güvende, d4'e bakıyor.} 4. d4 Nf6 5. Nf3 a6 6. Be2 Bf5 {★ Fil dışarıda.} 7. O-O Nbd7 8. Re1 e6 9. Bd3 Bxd3 10. Qxd3 Be7 11. Bg5 O-O {Plan: c5 ile d4'e vur, Kd8.}` },
      { title: "2...Af6: fiyanko kurulumu", pgn: `{2...Af6'da siyah piyonu atla geri alır. Beyaz c4 ile merkez alırsa siyah fiyanko ve e5 ile merkezi sorgular.}
1. e4 d5 2. exd5 Nf6 {★ Piyonu atla al.} 3. d4 Nxd5 4. Nf3 g6 {★ Fiyanko: d4'e baskı.} 5. c4 Nb6 6. Nc3 Bg7 7. h3 O-O 8. Be3 Nc6 {★ d4'e ikinci baskı.} 9. Qd2 e5 {★ Merkez kırılması.} 10. d5 Ne7 {Plan: Af5, c6; d5 piyonu hedef.}` },
    ],
  },
  {
    name: "Usta Hazırlık · Benoni-Benkö Siyah", color: "b", description: "Benkö gambiti ve Modern Benoni: vezir kanadı baskısı.",
    chapters: [
      { title: "Benkö gambiti", pgn: `{Benkö'de siyah bir piyon feda eder, karşılığında a ve b hatları açılır. Siyahın taşları vezir kanadında uzun süre baskı yapar.}
1. d4 Nf6 2. c4 c5 3. d5 b5 {★ Benkö gambiti.} 4. cxb5 a6 {★ Hatları aç.} 5. bxa6 g6 6. Nc3 Bxa6 7. e4 Bxf1 8. Kxf1 d6 9. Nf3 Bg7 10. g3 O-O 11. Kg2 Nbd7 12. Re1 Qa5 {★ Plan: Kfb8, Ab6; a2 ve b2 hedef. Sonoyun bile siyah için rahat.}` },
      { title: "Modern Benoni", pgn: `{Modern Benoni'de siyah vezir kanadında çoğunluğa sahiptir. Beyazın e5 kırılmasını önleyip b5 ile karşı oyun kurar.}
1. d4 Nf6 2. c4 c5 3. d5 e6 4. Nc3 exd5 5. cxd5 d6 {★ Benoni yapısı.} 6. Nf3 g6 7. e4 Bg7 8. Be2 O-O 9. O-O Re8 {★ e4'e baskı.} 10. Nd2 Na6 11. f3 Nc7 {★ b5 hazırlığı.} 12. a4 b6 {Plan: a6, Kb8, b5; Fg7 büyük çaprazda.}` },
    ],
  },
  {
    name: "Usta Hazırlık · Grünfeld Siyah", color: "b", description: "Grünfeld: beyazın merkezine taşla baskı.",
    chapters: [
      { title: "Değişme varyantı", pgn: `{Grünfeld'de siyah beyaza büyük merkez verir, sonra c5 ve Fg7 ile ona saldırır. Merkez dağılırsa siyahın vezir kanadı çoğunluğu sonoyunda değerli olur.}
1. d4 Nf6 2. c4 g6 3. Nc3 d5 {★ Grünfeld.} 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 {★ Büyük çapraz.} 7. Nf3 c5 {★ Merkeze vur.} 8. Be3 Qa5 9. Qd2 O-O 10. Rc1 cxd4 11. cxd4 Qxd2+ 12. Kxd2 Rd8 {★ d4'e baskı. Sonoyunda siyah rahat.}` },
      { title: "Rus sistemi 5.Vb3", pgn: `{Rus sisteminde beyaz vezirle c4'ü alır, e4 ile merkezi kurar. Siyah a6-b5 ile tempo kazanıp vezir kanadında oynar.}
1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Nf3 Bg7 5. Qb3 dxc4 6. Qxc4 O-O 7. e4 a6 {★ b5 hazırlığı.} 8. Be2 b5 {★ Tempo.} 9. Qb3 c5 {★ Merkeze vur.} 10. dxc5 Bb7 {Plan: Abd7, Vc7; e4 piyonu hedef.}` },
    ],
  },
  {
    name: "Usta Hazırlık · Hollanda Siyah", color: "b", description: "Leningrad ve Stonewall: e4 karesi siyahın.",
    chapters: [
      { title: "Leningrad", pgn: `{Leningrad'da siyah f5-g6 ile şah kanadında alan tutar. Plan: e5 kırılması; Ve8-h5 ile şah saldırısı.}
1. d4 f5 {★ Hollanda.} 2. g3 Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6 7. Nc3 Qe8 {★ Vezir h5 veya f7'ye.} 8. d5 a5 9. Be3 Na6 {★ At c5'e gidecek.} 10. Rb1 Bd7 11. a3 c6 {Plan: Ac5, Vf7; merkezde d5'i sorgula.}` },
      { title: "Stonewall", pgn: `{Stonewall'da siyah c6-d5-e6-f5 duvarını kurar. e4 karesi siyahındır: at oraya yerleşir. Kötü fil b7 veya h5 üzerinden oyuna girer.}
1. d4 e6 2. c4 f5 3. g3 Nf6 4. Bg2 d5 {★ Duvar.} 5. Nf3 c6 6. O-O Bd6 7. b3 Qe7 {★ Fa3 değişimini engeller.} 8. Bb2 O-O 9. Qc2 b6 10. Ne5 Bb7 {★ Kötü fil oyuna girer.} 11. Nd2 c5 {Plan: Ac6, Kac8; e4 karesine at.}` },
    ],
  },
  {
    name: "Usta Hazırlık · Karo-Kann Siyah", color: "b", description: "Karo-Kann: sağlam yapı, iyi fil dışarıda.",
    chapters: [
      { title: "Klasik 4...Ff5", pgn: `{Klasik Karo-Kann'da siyah filini zincirin dışına çıkarır, sonra e6 ile sağlam kurulur. Beyazın h piyonu ilerlerse fil h7'ye çekilir.}
1. e4 c6 {★ Karo-Kann.} 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 {★ Fil dışarıda.} 5. Ng3 Bg6 6. h4 h6 {★ h5'e karşı kaçış.} 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6 11. Bd2 Ngf6 12. O-O-O Be7 {Plan: O-O veya Vc7-O-O-O; c5 ile merkeze vur.}` },
      { title: "İlerleme: At c8-b6 manevrası", pgn: `{İlerleme varyantında siyah c5 ile zincirin tabanına vurur. Ae7-c8-b6 manevrası c4 karesine bakar.}
1. e4 c6 2. d4 d5 3. e5 Bf5 {★ Fil dışarıda.} 4. Nf3 e6 5. Be2 c5 {★ Zincire vur.} 6. O-O Nc6 7. c3 cxd4 8. cxd4 Nge7 9. Nc3 Nc8 {★ At b6 yolunda.} 10. Be3 Nb6 {Plan: Fe7, O-O; c4 karesi ve c hattı.}` },
    ],
  },
  {
    name: "Usta Hazırlık · Kral Hint Siyah", color: "b", description: "Kral Hint: kapalı merkez, şah kanadında piyon fırtınası.",
    chapters: [
      { title: "Klasik: ...f5 saldırısı", pgn: `{Klasik Kral Hint'te merkez kapanınca taraflar kanatlarda yarışır: beyaz vezir kanadında c5, siyah şah kanadında f5-f4-g5-g4.}
1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 {★ Merkez kırılması.} 7. O-O Nc6 8. d5 Ne7 9. Ne1 Nd7 {★ f5 için yol aç.} 10. Nd3 f5 {★ Saldırı başlar.} 11. Bd2 Nf6 12. f3 f4 13. g4 g5 {★ Piyon fırtınası. Plan: h5, Ag6, g4 kırılması.}` },
      { title: "Sämisch 5.f3", pgn: `{Sämisch'te beyaz f3 ile e4'ü korur ve uzun rokla saldırabilir. Siyah c5 ile Benoni yapısına geçip vezir kanadında oynar.}
1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. f3 O-O 6. Be3 c5 {★ Merkeze vur.} 7. Nge2 Nc6 8. d5 Ne5 {★ At merkezde.} 9. Ng3 e6 10. Be2 exd5 11. cxd5 a6 {★ b5 hazırlığı.} 12. a4 h5 {Plan: h4 ile g3'teki atı kovala, b5 kırılması.}` },
    ],
  },
  {
    name: "Usta Hazırlık · Saf Slav Siyah", color: "b", description: "Saf Slav: sağlam d5, fil zincirin dışında.",
    chapters: [
      { title: "4...dxc4 5.a4 Ff5", pgn: `{Slav'da siyah c4'ü alır, beyaz a4 ile b5'i engeller. Siyah filini f5'e çıkarır ve sağlam e6 yapısıyla oynar.}
1. d4 d5 2. c4 c6 {★ Slav.} 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 {★ Fil dışarıda.} 6. e3 e6 7. Bxc4 Bb4 {★ Aktif fil.} 8. O-O Nbd7 9. Qe2 Bg6 10. e4 O-O 11. Bd3 Bh5 12. e5 Nd5 {Ad5 merkezde sağlam. Plan: c5 veya f6 ile beyazın e5 piyonunu sorgula.}` },
      { title: "Değişme Slav", pgn: `{Değişme Slav'da yapı simetriktir. Siyah aktif gelişir, beyazın Ae5'ine karşı dikkatli olur.}
1. d4 d5 2. c4 c6 3. cxd5 cxd5 4. Nc3 Nf6 5. Bf4 Nc6 6. e3 Bf5 {★ Simetri: fil dışarıda.} 7. Nf3 e6 8. Bb5 Bb4 {★ Simetrik iğne.} 9. Ne5 Qa5 {★ c3'e baskı.} 10. Bxc6+ bxc6 11. O-O Bxc3 12. bxc3 Qxc3 13. Rc1 Qa5 {Siyah piyonu aldı; beyaz gelişme farkıyla karşı oyun arar. Plan: O-O, c5.}` },
    ],
  },
];
