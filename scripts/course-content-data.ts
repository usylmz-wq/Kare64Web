// scripts/course-content-data.ts — Örnek müfredatların konu içerikleri (bölümler), seed-course-content.ts kullanır.
// Anahtar: "Müfredat adı/Konu adı". Hamleler SAN yazılır (e4, Nf3, O-O, exd5, b8=Q); betik UCI'ye çevirir.
//   fen : başlangıç pozisyonu (yoksa normal başlangıç dizilişi)
//   pre : fen'den önce oynanacak hamleler (soruyu bir oyunun ortasından başlatmak için)
//   san : anlatımda ▶ ile oynatılan hamleler / soruda öğrencinin bulacağı hamle (+ rakibin cevapları)
//   noEngine: soru Stockfish ile "tek doğru hamle" kontrolüne girmez (ör. notasyon alıştırması)
// Oyun bölümlerinin (data) biçimi lib/learn/types.ts'teki gibidir.

export type ContentStep =
  | { type: "EXPLAIN" | "QUIZ"; title: string; text: string; fen?: string; pre?: string; san?: string; noEngine?: boolean }
  | { type: "FIND_SQUARE" | "PIECE_MOVES" | "REACH_TARGET" | "SAFE_SQUARE"; title: string; text: string; data: object };

const E = (title: string, text: string, fen?: string, san?: string, pre?: string): ContentStep => ({ type: "EXPLAIN", title, text, fen, san, pre });
const Q = (title: string, text: string, fen: string | undefined, san: string, pre?: string, noEngine?: boolean): ContentStep => ({ type: "QUIZ", title, text, fen, san, pre, noEngine });
const G = (type: "FIND_SQUARE" | "PIECE_MOVES" | "REACH_TARGET" | "SAFE_SQUARE", title: string, text: string, data: object): ContentStep => ({ type, title, text, data });
const moves = (title: string, ...positions: [string, string][]) => G("PIECE_MOVES", title, "Taşın gidebileceği bütün kareleri işaretle.", { positions: positions.map(([fen, square]) => ({ fen: `${fen} w - - 0 1`, square })) });
const reach = (title: string, fen: string, square: string, targets: string[]) => G("REACH_TARGET", title, "Taşınla bütün yıldızları topla!", { fen: `${fen} w - - 0 1`, square, targets });
const safe = (title: string, ...positions: [string, string][]) => G("SAFE_SQUARE", title, "Taşını rakibin saldırmadığı bir kareye götür.", { positions: positions.map(([fen, square]) => ({ fen: `${fen} w - - 0 1`, square })) });

const START = undefined;

// Adım 1 / Filin hareketi, "Örnek: Başlangıç 1" müfredatında da kullanılır
const bishopTopic: ContentStep[] = [
  E("Fil çapraz gider", "Fil çapraz hatlar boyunca istediği kadar gider. Önünde taş varsa duramaz, üzerinden atlayamaz. Açık renkli karede başlayan fil hep açık karelerde, koyu renkli karede başlayan fil hep koyu karelerde kalır.", "6k1/8/8/8/8/8/8/2B1K3 w - - 0 1", "Bf4 Kh7 Bd6 Kg6 Bb4"),
  E("Fil taş alır", "Fil, gideceği karede rakip taş varsa onu alır ve o kareye yerleşir. f6'daki piyonu hiçbir siyah taş korumuyor: fil uzun çapraz boyunca gidip onu alıyor.", "6k1/8/5p2/8/8/8/1B6/4K3 w - - 0 1", "Bxf6"),
  moves("Fil nereye gider?", ["8/8/8/8/3B4/8/8/8", "d4"], ["8/8/5p2/8/3B4/2P5/8/8", "d4"]),
  reach("Fil yıldız topla", "8/8/8/8/8/8/8/5B2", "f1", ["a6", "c8", "h3"]),
  safe("Fil güvende mi?", ["8/8/1r6/8/3B4/8/8/6n1", "d4"]),
  Q("Korumasız taşı al", "Beyaz oynar. Fil hangi taşı bedavaya alır?", "6k1/5ppp/2n5/8/8/8/6B1/6K1 w - - 0 1", "Bxc6"),
];

export const CONTENT: Record<string, ContentStep[]> = {
  // ═════════════ ANAOKULU (4-6 yaş) ═════════════
  "Anaokulu/Satranç tahtasıyla tanışalım": [
    E("64 kare", "Satranç tahtası 64 küçük kareden oluşur. Kareler bir açık, bir koyu sıralanır. Tahtayı koyarken sağ alt köşede hep AÇIK renkli kare olmalı. Bunu unutma: 'Sağ el beyaz!'", "4k3/8/8/8/8/8/8/4K3 w - - 0 1"),
    E("Sıralar ve sütunlar", "Yan yana dizilen karelere yatay sıra, alt alta dizilenlere dikey sütun denir. Sütunların adı harftir: a, b, c, d, e, f, g, h. Sıraların adı sayıdır: 1'den 8'e kadar.", "4k3/8/8/8/8/8/8/4K3 w - - 0 1"),
    G("FIND_SQUARE", "Kareyi bul", "Söylenen kareye tıkla. Harflere ve sayılara bak!", { rounds: 6, showCoords: true }),
  ],
  "Anaokulu/Taşların adları": [
    E("Başlangıç dizilişi", "Her oyuncunun 16 taşı vardır: 1 şah, 1 vezir, 2 kale, 2 fil, 2 at ve 8 piyon. Beyaz taşlar alttaki iki sırada, siyah taşlar üstteki iki sırada başlar.", START),
    E("Şah ve vezir", "Başında taç olan iki taş: şah ve vezir. Şah en önemli taştır; şahını kaybeden oyunu kaybeder. Vezir en güçlü taştır. Vezir kendi rengindeki karede başlar: beyaz vezir açık karede (d1).", "3qk3/8/8/8/8/8/8/3QK3 w - - 0 1"),
    E("Kale, at ve fil", "Kale bir kuleye benzer, köşelerde başlar. At, at başı şeklindedir; kalenin yanında durur. Fil sivri şapkalıdır; atın yanında durur.", "rnb1k3/8/8/8/8/8/8/RNB1K3 w - - 0 1"),
    E("Piyonlar", "Piyonlar en küçük askerlerdir. Öndeki sırada yan yana dururlar. Her renkte tam 8 piyon var!", "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1"),
  ],
  "Anaokulu/Kale düz gider": [
    E("Kale düz gider", "Kale ileri, geri, sağa ve sola dümdüz gider. İstediği kadar uzağa gidebilir! Ama çapraz gidemez.", "7k/8/8/8/3R4/8/8/K7 w - - 0 1", "Rd7 Kg8 Ra7 Kh8 Ra2"),
    moves("Kale nereye gider?", ["8/8/8/8/8/8/8/R7", "a1"], ["8/8/8/4R3/8/8/8/8", "e5"]),
    reach("Kale yıldız topla", "8/8/8/8/8/8/8/R7", "a1", ["a6", "f6", "f2"]),
  ],
  "Anaokulu/Fil çapraz gider": [
    E("Fil çapraz gider", "Fil yan yan, çapraz gider. Koyu karede başlayan fil hep koyu karelerde kalır. Hiç açık kareye geçemez!", "7k/8/8/8/8/8/8/K1B5 w - - 0 1", "Bf4 Kg8 Bc7 Kh8 Ba5"),
    moves("Fil nereye gider?", ["8/8/8/8/3B4/8/8/8", "d4"]),
    reach("Fil yıldız topla", "8/8/8/8/8/8/8/2B5", "c1", ["a3", "f4", "h6"]),
  ],
  "Anaokulu/Vezir her yöne": [
    E("Vezir her yöne", "Vezir hem kale gibi düz, hem fil gibi çapraz gider. İstediği kadar uzağa! Bu yüzden en güçlü taş odur.", "6k1/8/8/8/3Q4/8/8/K7 w - - 0 1", "Qd7 Kh8 Qa4 Kg8 Qe4"),
    moves("Vezir nereye gider?", ["8/8/8/8/3Q4/8/8/8", "d4"]),
    reach("Vezir yıldız topla", "8/8/8/8/8/8/8/3Q4", "d1", ["h5", "a5", "e8"]),
  ],
  "Anaokulu/Şah bir adım": [
    E("Şah bir adım", "Şah her yöne gidebilir ama sadece BİR adım. Şah çok değerli olduğu için yavaş ve dikkatli yürür.", "7k/8/8/8/3K4/8/8/8 w - - 0 1", "Ke5 Kg8 Kd6 Kh8 Kc5"),
    moves("Şah nereye gider?", ["8/8/8/8/3K4/8/8/8", "d4"], ["8/8/8/8/8/8/8/K7", "a1"]),
    reach("Şah yıldız topla", "8/8/8/8/8/8/8/4K3", "e1", ["e3", "g3", "g1"]),
  ],
  "Anaokulu/At zıplar": [
    E("At zıplar", "At 'L' harfi çizerek gider: iki kare düz, bir kare yana. Taşların üzerinden zıplayabilen tek taş attır!", "7k/8/8/8/8/8/PPP5/KN6 w - - 0 1", "Nc3 Kg8 Ne4 Kh8 Ng5"),
    moves("At nereye gider?", ["8/8/8/8/3N4/8/8/8", "d4"], ["8/8/8/8/8/8/8/N7", "a1"]),
    reach("At yıldız topla", "8/8/8/8/8/8/8/1N6", "b1", ["c3", "e4", "f6"]),
  ],
  "Anaokulu/Piyon ileri yürür": [
    E("Piyon ileri yürür", "Piyon sadece ileri gider, geri dönemez. İlk hamlesinde iki kare gidebilir, sonra hep bir kare.", "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1", "e4 Kd7 e5 Kc6 e6"),
    E("Piyon çapraz alır", "Piyon düz gider ama çapraz alır! Önündeki taşı alamaz; çaprazındaki taşı alır.", "4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1", "exd5"),
    moves("Piyon nereye gider?", ["8/8/8/8/8/8/4P3/8", "e2"], ["8/8/8/3p1p2/4P3/8/8/8", "e4"]),
    Q("Piyonla al", "Piyonunla hangi taşı alırsın? En değerlisini seç!", "4k3/ppp2ppp/8/2n1p3/3P4/8/PPP2PPP/4K3 w - - 0 1", "dxc5"),
  ],

  // ═════════════ ADIM 1 ═════════════
  "Adım 1/Satranç tahtasını tanıyalım": [
    E("Sütunlar ve sıralar", "Tahtada 8 dikey sütun (a'dan h'ye) ve 8 yatay sıra (1'den 8'e) vardır. Her karenin bir adı vardır: önce harf, sonra sayı. Örneğin beyaz şahın durduğu kare e1, siyah şahınki e8'dir.", "4k3/8/8/8/8/8/8/4K3 w - - 0 1"),
    E("Çaprazlar", "Aynı renkteki karelerin köşeden köşeye dizilmesine çapraz denir. a1'den h8'e uzanan çapraz en uzun çaprazdır; fil bu çapraz boyunca tek hamlede tahtanın öbür ucuna gider.", "4k3/8/8/8/8/8/8/B3K3 w - - 0 1", "Bh8"),
    E("Merkez", "Tahtanın ortasındaki dört kare (d4, e4, d5, e5) merkezdir. Merkezdeki taşlar daha çok kareye saldırır. İyi oyuncular oyuna merkezi tutarak başlar.", START, "e4 e5 d4 d5"),
    G("FIND_SQUARE", "Kareyi bul", "Söylenen kareye tıkla.", { rounds: 8, showCoords: true }),
    G("FIND_SQUARE", "Kareyi bul (harfler gizli)", "Bu kez kenardaki harfler ve sayılar yok. Kareyi aklından bul!", { rounds: 8, showCoords: false }),
  ],
  "Adım 1/Filin hareketi": bishopTopic,
  "Adım 1/Vezirin hareketi": [
    E("Vezirin hareketi", "Vezir satranç tahtasının en güçlü taşıdır. Kale gibi düz, fil gibi çapraz gider; önü açık olduğu sürece istediği kadar ilerler. d7'deki atı alabilir; ama g4'teki kaleyi alamaz, çünkü önünde kendi piyonu var.", "8/3n4/7k/8/3Q1Pr1/8/8/K7 w - - 0 1", "Qxd7"),
    E("Vezir merkezde güçlüdür", "Boş bir tahtada merkezdeki vezir 27 kareye gidebilir, köşedeki vezir ise 21 kareye. Ama veziri oyunun başında çok erken çıkarma: rakip taşlar ona saldırarak zaman kazanır.", "6k1/8/8/8/3Q4/8/8/K7 w - - 0 1"),
    moves("Vezir nereye gider?", ["8/8/8/8/3Q4/8/8/8", "d4"], ["8/3n4/8/8/3Q1Pr1/8/8/8", "d4"]),
    reach("Vezir yıldız topla", "8/8/8/8/8/8/8/3Q4", "d1", ["h5", "e8", "a4", "a8"]),
    safe("Vezir güvende mi?", ["8/8/2n5/8/3Q4/8/8/6b1", "d4"]),
    Q("Vezirle mat", "Beyaz oynar ve tek hamlede mat eder.", "6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1", "Qd8#"),
  ],
  "Adım 1/Şahın hareketi": [
    E("Şah bir kare gider", "Şah her yöne yalnızca bir kare gider. Şah en değerli taştır: rakibin saldırdığı bir kareye asla gidemez.", "8/8/8/4k3/8/8/8/4K3 w - - 0 1", "Ke2 Kd5 Ke3 Kc4"),
    E("Şahlar yan yana gelemez", "İki şah arasında her zaman en az bir kare olmalı. Beyaz şah e3'e gidemez, çünkü siyah şah o kareye saldırıyor.", "8/8/8/8/4k3/8/4K3/8 w - - 0 1", "Kf2 Kd3"),
    moves("Şah nereye gider?", ["8/8/8/8/3K4/8/8/8", "d4"], ["8/8/8/8/3K4/7r/8/8", "d4"]),
    Q("Şahla al", "Beyaz şah tehdit altında! Kurtul ve kazanç sağla.", "8/8/5k2/8/8/2rK4/8/8 w - - 0 1", "Kxc3"),
  ],
  "Adım 1/Atın hareketi": [
    E("At L çizer", "At iki kare düz, sonra bir kare yana gider; yani L harfi çizer. Diğer taşların üzerinden atlayabilen tek taştır. At her hamlede kare rengini değiştirir.", "6k1/8/8/8/8/8/PPP5/1N4K1 w - - 0 1", "Nc3 Kf7 Ne4 Ke7 Nc5"),
    E("Kenardaki at zayıftır", "Köşedeki at sadece 2 kareye gidebilir, merkezdeki at ise 8 kareye! 'Kenardaki at ağlar' sözünü unutma: atını merkeze getir.", "6k1/8/8/8/8/8/8/N5K1 w - - 0 1", "Nb3 Kf7 Nd4"),
    moves("At nereye gider?", ["8/8/8/8/3N4/8/8/8", "d4"], ["8/8/8/8/8/8/8/7N", "h1"], ["8/8/2p5/8/3N4/1P6/8/8", "d4"]),
    reach("At yıldız topla", "8/8/8/8/8/8/8/6N1", "g1", ["f3", "d4", "c6", "b8"]),
    safe("At güvende mi?", ["2r5/8/8/8/3N4/7b/8/8", "d4"]),
    Q("At ile al", "Beyaz oynar. At hangi taşı bedavaya alır?", "6k1/5ppp/8/3q4/8/2N5/5PPP/6K1 w - - 0 1", "Nxd5"),
  ],
  "Adım 1/Piyonun hareketi": [
    E("Piyon ileri gider", "Piyon yalnızca ileri gider. İlk hamlesinde ister bir, ister iki kare gidebilir; sonra hep bir kare. Önünde bir taş varsa olduğu yerde kalır.", "4k3/8/8/8/8/8/3P4/4K3 w - - 0 1", "d4 Ke7 d5 Kd6"),
    E("Piyon çapraz alır", "Piyon düz gider ama çapraz alır. d4'teki piyon c5'teki atı ya da e5'teki fili alabilir.", "4k3/8/8/2n1b3/3P4/8/8/4K3 w - - 0 1", "dxe5"),
    E("Terfi", "Son sıraya ulaşan piyon terfi eder: vezir, kale, fil ya da at olur. Çoğunlukla en güçlü taş olan vezir seçilir.", "4k3/1P6/8/8/8/8/8/4K3 w - - 0 1", "b8=Q+"),
    moves("Piyon nereye gider?", ["8/8/8/8/8/8/4P3/8", "e2"], ["8/8/8/8/2r1n3/3P4/8/8", "d3"]),
    Q("Terfi et", "Siyah şah piyonunu almak üzere. Beyaz oynar: piyonunu hemen vezir yap!", "8/2P5/3k4/8/8/8/8/6K1 w - - 0 1", "c8=Q"),
  ],
  "Adım 1/Oyuna başlamak": [
    E("Başlangıç dizilişi", "Tahtayı sağ altta açık renkli kare olacak şekilde koy. Kaleler köşelere, yanlarına atlar, sonra filler gelir. Vezir kendi rengindeki kareye: beyaz vezir d1'e, siyah vezir d8'e. Şah kalan kareye oturur.", START),
    E("Beyaz başlar", "Oyuna her zaman beyaz başlar. Oyuncular sırayla birer hamle yapar; arka arkaya iki hamle yapılmaz.", START, "e4 e5 Nf3 Nc6"),
    E("İyi bir başlangıç", "Önce merkeze bir piyon sür, sonra atlarını ve fillerini oyuna sok. Her taş bir kez oynasın, sonra rok yap.", START, "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6"),
    G("FIND_SQUARE", "Taşların kareleri", "Söylenen kareye tıkla. Başlangıçta taşların durduğu sıralar 1, 2, 7 ve 8.", { rounds: 8, ranks: "1278", showCoords: true }),
  ],
  "Adım 1/Rakip taşı yakala": [
    E("Korumasız taş", "Bir taşı hiçbir taş korumuyorsa ona korumasız taş denir. Korumasız taşı bedavaya alabilirsin. d5'teki atı kimse korumuyor: kale onu alıyor.", "4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1", "Rxd5"),
    E("Korunan taşı alma", "d6'daki at e7 piyonuyla korunuyor. Kale atı alırsa piyon da kaleyi alır: 5 puanlık kaleyi 3 puanlık ata verdik! Almadan önce 'Bu taşı kim koruyor?' diye sor.", "4k3/4p3/3n4/8/8/8/8/3RK3 w - - 0 1", "Rxd6 exd6"),
    Q("Bedava taş", "Beyaz oynar. Korumasız taşı al.", "6k1/5ppp/3b4/8/8/8/5PPP/3R2K1 w - - 0 1", "Rxd6"),
    Q("Hangisini almalı?", "Fil iki taşı alabilir. Hangisi bedava?", "6k1/5ppp/3p4/r3n3/8/2B5/5PPP/6K1 w - - 0 1", "Bxa5"),
  ],
  "Adım 1/Güvenli saldırı": [
    E("Güvenli saldırı", "Vezir d5'ten a8'deki kaleye saldırıyor. d5 karesine hiçbir siyah taş saldırmıyor: saldırı güvenli! Siyah, kalesini kaçırmak zorunda.", "r5k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1", "Qd5 Re8"),
    E("Tehlikeli saldırı", "Vezir a4'ten kaleye saldırdı ama kale de vezire saldırıyor! Sırası gelen siyah veziri alır. Saldırırken gittiğin kareyi rakibin kontrol etmediğinden emin ol.", "r5k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1", "Qa4 Rxa4"),
    safe("Güvenli kare bul", ["8/1n6/8/8/3Q4/8/5p2/8", "d4"], ["8/8/2b5/8/8/3R4/8/8", "d3"]),
  ],
  "Adım 1/Şah çekmek": [
    E("Şah!", "Rakip şaha saldırmaya 'şah çekmek' denir. Şah çekilen oyuncu hemen şahını kurtarmak zorundadır; başka hamle yapamaz.", "4k3/8/8/8/8/8/8/R3K3 w - - 0 1", "Ra8+ Kd7"),
    E("Kurtulmanın üç yolu", "Şahtan kurtulmanın üç yolu vardır: 1) Şahı kaçır. 2) Araya taş koy. 3) Şah çeken taşı al. Burada siyah, atını araya koydu.", "4k3/3n4/8/8/8/8/8/R3K3 w - - 0 1", "Ra8+ Nb8"),
    E("Şah çeken taşı al", "Şah çeken vezir korumasız: siyah şah onu alarak kurtuldu. Şah çekerken taşını bedavaya verme!", "4k3/8/8/8/8/8/8/3QK3 w - - 0 1", "Qd7+ Kxd7"),
    Q("Kurtul!", "Beyaz şaha şah çekildi. Kurtulmanın tek yolunu bul.", "6k1/5ppp/8/8/8/8/5PPP/3Rr1K1 w - - 0 1", "Rxe1"),
  ],
  "Adım 1/Pat mı, mat mı?": [
    E("Mat", "Şah tehdit altındaysa ve kurtulamıyorsa MAT olur; oyun biter, mat eden kazanır.", "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", "Ra8#"),
    E("Pat", "Sırası gelen oyuncunun hiç kurallı hamlesi yok ama şahı tehdit altında DEĞİLSE bu PAT olur. Pat berabere demektir! Siyah şahın gidecek karesi yok, ama şah da çekilmedi.", "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", "Qg6"),
    E("Doğrusu: mat", "Aynı pozisyonda vezir g7'ye gelirse şah çekilir. Vezir şah tarafından korunduğu için siyah şah onu alamaz: mat!", "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", "Qg7#"),
    Q("Mat et, pat yapma!", "Beyaz oynar ve tek hamlede mat eder. Dikkat: pat yapma!", "k7/8/1K6/8/8/8/7Q/8 w - - 0 1", "Qh8#"),
  ],
  "Adım 1/Merdiven matı": [
    E("İki kaleyle merdiven", "İki kale birlikte çalışır: biri şahı bir sırada tutar, diğeri bir üst sıradan şah çeker. Merdiven basamağı gibi şahı kenara iterler.", "8/8/3k4/8/8/8/8/R3K2R w - - 0 1", "Rh5 Ke6 Ra6+ Kd7 Rh7+ Kc8 Ra8#"),
    Q("Merdiveni bitir", "Beyaz oynar ve mat eder.", "3k4/7R/8/8/8/8/8/R5K1 w - - 0 1", "Ra8#"),
    Q("Vezir ve kale", "Vezir ve kale de merdiven kurar. Beyaz oynar ve mat eder.", "6k1/R7/8/8/8/8/8/1Q4K1 w - - 0 1", "Qb8#"),
  ],
  "Adım 1/Rok": [
    E("Kısa rok", "Rok, şah ile kalenin aynı anda oynadığı özel bir hamledir. Şah kaleye doğru iki kare gider, kale de şahın üzerinden atlayıp yanına geçer. Kısa rokta beyaz şah g1'e, kale f1'e gelir.", "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1", "O-O O-O-O"),
    E("Uzun rok", "Uzun rokta şah c1'e, kale d1'e gelir. Siyah da kısa rok yaptı.", "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1", "O-O-O O-O"),
    E("Rok ne zaman yapılamaz?", "Rok yapılamaz: şah ya da o kale daha önce oynadıysa, şah tehdit altındaysa, şahın geçeceği ya da varacağı kare tehdit altındaysa, şah ile kale arasında taş varsa. Burada siyah fil g1'i kontrol ediyor: kısa rok yasak, uzun rok serbest.", "4k3/8/8/2b5/8/8/8/R3K2R w KQ - 0 1", "O-O-O"),
  ],

  // ═════════════ ADIM 2 ═════════════
  "Adım 2/Taşların değeri": [
    E("Puan tablosu", "Piyon 1, at 3, fil 3, kale 5, vezir 9 puandır. Şahın puanı yoktur, çünkü şah hiç alınamaz. Taş değişirken puanları karşılaştır: az verip çok al.", START),
    E("Kötü değişim", "Kale (5 puan) atı (3 puan) aldı, piyon da kaleyi aldı. 5 verip 3 aldık: 2 puan zarar.", "4k3/8/8/3p4/4n3/8/8/4RK2 w - - 0 1", "Rxe4+ dxe4"),
    E("İyi değişim", "At (3 puan) kaleyi (5 puan) aldı, piyon da atı aldı. 3 verip 5 aldık: 2 puan kâr.", "4k3/8/8/3p4/4r3/8/5N2/5K2 w - - 0 1", "Nxe4 dxe4"),
    Q("En değerlisini al", "At iki taşı alabilir. Hangisini almalı?", "6k1/5ppp/8/1r6/4p3/2N5/5PPP/6K1 w - - 0 1", "Nxb5"),
  ],
  "Adım 2/Çatal": [
    E("Çatal nedir?", "Bir taşın aynı anda iki ya da daha çok rakip taşa saldırmasına çatal denir. Rakip tek hamlede ikisini birden kurtaramaz. At c7'den hem şaha hem kaleye saldırıyor.", "r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1", "Nc7+ Kd7 Nxa8"),
    E("Piyon çatalı", "d4 piyonu hem atı hem fili tehdit ediyor. Siyah birini kurtarınca diğerini kaybeder.", "4k3/8/8/2n1b3/8/2PP4/8/4K3 w - - 0 1", "d4 Bd6 dxc5"),
    E("Vezir çatalı", "Vezir d5'ten hem şaha şah çekiyor hem de a8'deki kaleye saldırıyor.", "r5k1/8/8/8/8/8/8/3Q2K1 w - - 0 1", "Qd5+ Kh8 Qxa8+"),
    Q("At çatalını bul", "Beyaz oynar ve çatal yapar.", "4k3/8/8/1N3q2/8/8/8/4K3 w - - 0 1", "Nd6+ Kd7 Nxf5"),
    Q("Vezir çatalını bul", "Beyaz oynar ve çatal yapar.", "7k/8/r7/5Q2/8/p7/8/6K1 w - - 0 1", "Qc8+ Kh7 Qxa6"),
  ],
  "Adım 2/Açmaz": [
    E("Açmaz nedir?", "Bir taş oynadığında arkasındaki daha değerli taş saldırıya uğrayacaksa o taş açmazdadır. Arkasında şah varsa açmazdaki taş hiç oynayamaz! c3'teki beyaz at, e1'deki şah yüzünden kıpırdayamaz.", "4k3/8/8/8/1b6/2N5/8/4K3 w - - 0 1"),
    E("Açmazdaki taşı kazan", "c6'daki siyah at şaha karşı açmazda. Beyaz piyonla saldırıyor: at kaçamaz, kaybedilir.", "4k3/8/2n5/1B6/8/8/3P4/4K3 w - - 0 1", "d4 Kd7 d5"),
    Q("Veziri açmaza al", "Siyah vezir şahın önünde. Bir hamleyle veziri şaha karşı açmaza al!", "4k3/8/8/4q3/8/8/3K4/R7 w - - 0 1", "Re1"),
  ],
  "Adım 2/Şiş": [
    E("Şiş nedir?", "Şişte değerli taş öndedir. Kaçmak zorunda kalınca arkasındaki taş alınır. Fil şah çekiyor; şah kaçınca arkadaki kale gidiyor.", "8/1r6/8/3k3B/8/8/8/6K1 w - - 0 1", "Bf3+ Kc5 Bxb7"),
    Q("Şişi bul", "Beyaz oynar ve şiş yapar.", "8/8/1q3k2/8/8/8/6K1/7R w - - 0 1", "Rh6+ Ke5 Rxb6"),
  ],
  "Adım 2/Açarak şah": [
    E("Açarak şah", "Öndeki taşını oynatarak arkadaki taşınla şah çekmeye açarak şah denir. Fil a8'deki veziri alırken kale de şah çekiyor: siyah veziri geri alamaz, önce şahını kurtarmalı.", "q3k3/8/8/8/4B3/8/8/4RK2 w - - 0 1", "Bxa8+"),
    Q("Açarak şahı bul", "Beyaz oynar ve açarak şahla kazanır.", "4k3/8/8/8/4N3/2q5/8/4RK2 w - - 0 1", "Nxc3+"),
  ],
  "Adım 2/Arka sıra matı": [
    E("Arka sıra matı", "Şahın önündeki piyonlar ona duvar örer. Arkasındaki sıra korunmuyorsa tek bir kale ya da vezir mat edebilir.", "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", "Rd8#"),
    E("Hava deliği", "h6 piyonu şaha bir hava deliği açmış: şah h7'ye kaçar, mat yok. Arka sıra matından korunmak için uygun bir anda h3 (ya da g3) oyna.", "6k1/5pp1/7p/8/8/8/5PPP/3R2K1 w - - 0 1", "Rd8+ Kh7"),
    Q("Arka sırayı kullan", "Beyaz oynar ve mat eder.", "6k1/5ppp/8/8/8/8/1q3PPP/4R1K1 w - - 0 1", "Re8#"),
  ],
  "Adım 2/Vezir destekli mat": [
    E("Fille destek", "Vezir tek başına mat yapamaz ama bir yardımcıyla çok güçlüdür. Vezir şahın yanına gelir, fil de veziri korur: şah veziri alamaz, kaçacak kare de kalmaz.", "7k/6pp/8/8/6Q1/2B5/8/6K1 w - - 0 1", "Qxg7#"),
    E("Şahla destek", "Kendi şahın da yardım eder: siyah şahın kaçış karelerini tutar, vezir de son sıradan şah çeker.", "3k4/8/3K4/8/8/8/8/7Q w - - 0 1", "Qh8#"),
    Q("Destekli matı bul", "Beyaz oynar ve mat eder.", "6k1/5p1p/5PpQ/8/8/8/5PPP/6K1 w - - 0 1", "Qg7#"),
  ],
  "Adım 2/Kale ve şahla mat": [
    E("Son darbe", "Şah ve kaleyle mat için iki şah karşı karşıya gelir (aralarında bir kare), kale de kenar sıradan şah çeker.", "4k3/8/4K3/8/8/8/8/R7 w - - 0 1", "Ra8#"),
    E("Kutuyu küçült", "Kale, siyah şahı bir kutuya hapseder. Beyaz şah yaklaşır, kale kutuyu her fırsatta küçültür. Kale şahtan uzak durmalı ki şah onu alamasın.", "8/8/8/4k3/8/8/8/R3K3 w - - 0 1", "Ra4 Kd5 Kd2 Kc5 Kc3"),
    Q("Matı bitir", "Beyaz oynar ve mat eder.", "3k4/R7/3K4/8/8/8/8/8 w - - 0 1", "Ra8#"),
  ],

  // ═════════════ TURNUVA 1 ═════════════
  "Turnuva 1/Merkezi kontrol et": [
    E("Merkez neden önemli?", "Merkez (d4, e4, d5, e5) tahtanın en önemli bölgesidir. Merkezdeki taşlar her yöne kolayca gider. Açılışta piyonlarınla merkezi tut, taşlarınla merkeze baskı yap.", START, "e4 e5 Nf3 Nc6 d4"),
    E("Geniş merkez", "Beyaz d4 ve c4 ile merkeze iki piyonla baskı yapıyor, atları da merkezi gözetiyor.", START, "d4 d5 c4 e6 Nc3 Nf6"),
    E("Kenar hamleleri", "a4 ve h4 gibi kenar hamleleri taşlara yol açmaz. Siyah bu sırada iki piyonla merkezi ele geçirdi.", START, "a4 e5 h4 d5"),
  ],
  "Turnuva 1/Taşları geliştir": [
    E("Gelişim", "Gelişim, taşlarını başlangıç karelerinden çıkarıp oyuna sokmaktır. Önce atlar, sonra filler. Aynı taşı iki kez oynama, veziri erken çıkarma.", START, "e4 e5 Nf3 Nc6 Bc4 Nf6 Nc3 Bc5"),
    E("Vezir erken çıkarsa", "Beyaz veziri erkenden çıkardı. Siyah taşlarını geliştirirken bir yandan da vezire saldırıyor; beyaz vezir kaçmakla zaman kaybediyor.", START, "e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6 Qb3 Qe7 Ne2 Nd4"),
    Q("Çoban matı", "Siyah son hamlede hata yaptı. Beyaz oynar ve mat eder.", START, "Qxf7#", "e4 e5 Bc4 Nc6 Qh5 Nf6"),
  ],
  "Turnuva 1/Şahını güvene al": [
    E("Zamanında rok", "Şah merkezde kalırsa açılan hatlardan saldırıya uğrar. Rok yaparak şahı köşeye, piyonların arkasına götür; kaleyi de oyuna sok.", START, "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6"),
    E("Şah merkezde kalırsa", "Siyah veziri kazandı ama şahı merkezde kaldı: beyaz üç hafif taşla mat etti!", START, "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#"),
    Q("Matı bul", "Siyahın şahı merkezde kaldı. Beyaz oynar ve mat eder.", START, "Nd5#", "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7"),
  ],
  "Turnuva 1/Turnuva kuralları": [
    E("Dokunulan taş oynanır", "Turnuvada kendi taşına dokunursan onu oynamak zorundasın. Rakip taşına dokunursan, alabiliyorsan onu almalısın. Taşı yerinde düzeltmek istiyorsan önce 'Düzeltiyorum' de.", START),
    E("Satranç saati", "Hamleni yaptıktan sonra saatine, taşı oynadığın elle bas. Süren biterse kaybedersin (rakibinin mat edecek taşı yoksa oyun berabere biter).", START),
    E("Not tutmak", "Turnuvada her hamleyi notasyon kâğıdına yazarsın. Önce hamleyi yap, sonra yaz. Oyun bitince kâğıdı imzala.", START, "e4 e5 Nf3"),
    E("Kurallı olmayan hamle", "Kurallı olmayan bir hamle yaparsan geri alınır ve rakibine ek süre verilir. Aynı oyunda ikinci kez yaparsan oyunu kaybedersin. Yanlış yaptığını fark edersen saati durdurup hakem çağır.", START),
  ],
  "Turnuva 1/Hamle notasyonu": [
    E("Taşların harfleri", "Notasyonda taşlar bir harfle yazılır: Ş (şah), V (vezir), K (kale), F (fil), A (at). Piyonun harfi yoktur. Uluslararası yazımda K, Q, R, B, N kullanılır.", START),
    E("Hamle yazmak", "Hamle: taşın harfi + gittiği kare. Af3: at f3'e gitti. Piyon hamlesinde sadece kare yazılır: e4. Almada 'x' kullanılır: Fxc6. Şah '+', mat '#', kısa rok 0-0, uzun rok 0-0-0.", START, "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6"),
    G("FIND_SQUARE", "Kareyi bul (harfler gizli)", "Notasyon için kare adlarını ezbere bilmelisin.", { rounds: 10, showCoords: false }),
    Q("Notasyonu oyna", "Sıradaki hamle: 3. Fb5. Bu hamleyi tahtada oyna.", START, "Bb5", "e4 e5 Nf3 Nc6", true),
  ],

  // ═════════════ TURNUVA 2 ═════════════
  "Turnuva 2/Kare kuralı": [
    E("Karenin dışında", "Piyonun bulunduğu kareden terfi karesine kadar kenarları eşit bir kare çiz. Rakip şah bu karenin içine giremiyorsa piyonu yakalayamaz. Siyah şah karenin dışında kaldı: piyon vezir oluyor.", "8/8/8/8/P4k2/8/8/7K w - - 0 1", "a5 Ke5 a6 Kd6 a7 Kc7 a8=Q"),
    E("Karenin içinde", "Bu kez siyah şah karenin içine adım atabiliyor: piyonu yakalar.", "8/8/8/8/P3k3/8/8/7K w - - 0 1", "a5 Kd5 a6 Kc6 a7 Kb7 a8=Q+ Kxa8"),
    Q("Koşuyu kazan", "Beyaz şah çok uzakta, piyon tek başına koşmalı. Beyaz oynar: piyon vezir olsun!", "K7/8/8/8/8/k7/6P1/8 w - - 0 1", "g4"),
  ],
  "Turnuva 2/Muhalefet": [
    E("Muhalefet nedir?", "İki şah aynı dikeyde, aralarında tek kare varken hamle sırası rakipteyse muhalefet sendedir. Rakip şah yana çekilmek zorunda kalır, senin şahın ilerler.", "4k3/8/4K3/4P3/8/8/8/8 b - - 0 1", "Kd8 Kf7 Kd7 e6+ Kd6 e7"),
    E("Muhalefeti al", "Beyaz şah e5'e gelip muhalefeti alıyor. Siyah şah yana çekilince beyaz şah altıncı sıraya ulaşır.", "8/4k3/8/8/4K3/4P3/8/8 w - - 0 1", "Ke5 Kd7 Kf6"),
  ],
  "Turnuva 2/Kilit kareler": [
    E("Kilit kareler", "Piyonun iki kare önündeki üç kare kilit karelerdir: e4 piyonu için d6, e6 ve f6. Şahın bu karelerden birine ulaşırsa, rakip ne yaparsa yapsın piyon vezir olur.", "8/2k5/8/5K2/4P3/8/8/8 w - - 0 1", "Kf6 Kd7 e5 Ke8 Ke6 Kf8 Kd7 Kf7 e6+"),
  ],
  "Turnuva 2/Vezire karşı piyon": [
    E("Şahı piyonun önüne zorla", "Yedinci sıradaki piyon vezir olmak üzereyken vezir şah çekerek rakip şahı piyonun önüne zorlar. Böylece kazanılan zamanda kendi şahı bir adım yaklaşır. Bu döngü tekrarlanır.", "8/8/8/8/8/8/2kp4/6KQ w - - 0 1", "Qh7+ Kc1 Qc7+ Kd1"),
  ],

  // ═════════════ TURNUVA 3 ═════════════
  "Turnuva 3/Açık hatlar": [
    E("Açık hat", "Üzerinde piyon olmayan dikeye açık hat denir. Kaleler açık hatlarda güçlüdür: rakip tarafa girer, yedinci sıraya ulaşırlar. Beyaz kale c hattından yedinci sıraya girdi, diğer kale de arkasına geliyor.", "r4rk1/pp3ppp/8/8/8/8/PP3PPP/2R2RK1 w - - 0 1", "Rc7 b6 Rfc1"),
  ],
  "Turnuva 3/Zayıf kareler": [
    E("Zayıf kare", "Bir piyonla bir daha korunamayacak kareye zayıf kare denir. Siyahın c piyonu yok, e piyonu da ilerlemiş: d5 karesini hiçbir siyah piyon kovalayamaz. Beyaz önce o kareyi koruyan atı değiştirir, sonra kendi atını d5'e yerleştirir.", "r2q1rk1/pp2bppp/3p1n2/4p3/4P3/2N5/PPP2PPP/R1BQ1RK1 w - - 0 1", "Bg5 h6 Bxf6 Bxf6 Nd5"),
  ],
  "Turnuva 3/İyi fil, kötü fil": [
    E("İyi fil, kötü fil", "Kendi piyonları filin renginde karelerdeyse fil kötüdür, önü kapalıdır. Siyahın d5, e6 ve f5 piyonları açık karelerde: siyahın açık kareli fili kötü. Beyazın piyonları koyu karelerde: beyazın açık kareli fili iyi, özgürce dolaşıyor.", "4k3/3b4/4p3/3pPp2/3P1P2/3B4/8/4K3 w - - 0 1", "Ba6 Kd8 Bb7"),
  ],
  "Turnuva 3/Piyon çoğunluğu": [
    E("Çoğunluk ilerler", "Bir kanatta rakipten fazla piyonun varsa onları ilerletip geçer piyon yaratabilirsin. Beyazın vezir kanadında üç piyonu, siyahın iki piyonu var.", "4k3/pp3ppp/8/8/8/8/PPP2PPP/4K3 w - - 0 1", "c4 Kd7 b4 Kc6 b5+ Kc5 a4"),
    Q("Atılım", "Üç piyon üç piyona karşı ama beyaz geçer piyon yaratabilir. Beyaz oynar!", "6k1/ppp5/8/PPP5/8/8/8/7K w - - 0 1", "b6 cxb6 a6 bxa6 c6"),
  ],

  // ═════════════ TURNUVA 4 ═════════════
  "Turnuva 4/Lucena pozisyonu": [
    E("Köprü kur", "Lucena pozisyonunda kazanmak için köprü kurulur: kale dördüncü sıraya gelir, şah piyonun önünden çıkar. Rakip kale yandan şah çekince kale araya girer.", "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1", "Rd1+ Ke7 Rd4 Ra1 Kc7 Rc1+ Kb6 Rb1+ Kc6 Rc1+ Kb5 Rb1+ Rb4"),
  ],
  "Turnuva 4/Philidor pozisyonu": [
    E("Üçüncü sıra savunması", "Savunan taraf kalesini kendi üçüncü sırasında tutar; rakip şah ilerleyemez. Piyon ilerleyince kale arkaya geçer ve arkadan şah çekmeye başlar.", "4k3/8/r7/3KP3/8/8/8/1R6 b - - 0 1", "Rh6 e6 Rh1 Kd6 Rd1+ Ke5 Re1+"),
  ],
  "Turnuva 4/Aday hamleler": [
    E("Aday hamleler", "Hamle yapmadan önce en az 2-3 aday hamle bul. Önce zorlayıcı hamlelere (şah, alma, tehdit) bak, sonra her birini kısaca hesapla, en iyisini seç.", START, "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5"),
    Q("En iyi aday", "Siyahın adaylarını sırala: şah çeken hamleler önce! Siyah oynar ve mat eder.", START, "Nf3#", "e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2"),
  ],
  "Turnuva 4/Zorlayıcı hamleler": [
    E("Zorlayıcı hamleler", "Zorlayıcı hamleler şah, alma ve tehditlerdir. Rakibin cevap seçeneğini azaltırlar, bu yüzden önce onları hesapla. En güçlüsü çift şahtır: at oynayınca hem at hem kale şah çeker. Araya taş koymak ya da almak işe yaramaz, şah kaçmak zorundadır.", "4k3/8/8/8/4N3/8/8/4RK2 w - - 0 1", "Nd6+ Kd7"),
    Q("Boğmaca mat", "Beyaz oynar ve iki hamlede mat eder.", "5r1k/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1", "Qg8+ Rxg8 Nf7#"),
  ],
};

// Aynı içerik başka müfredattaki aynı konuya da (örnek müfredat)
CONTENT["Örnek: Başlangıç 1/Filin hareketi"] = bishopTopic;
