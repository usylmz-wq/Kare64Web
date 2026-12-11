// lib/constants.ts
// SQL Server'da enum olmadığı için durum/rol değerleri burada tanımlı.
// Veritabanına yazarken HER ZAMAN bu sabitleri kullan, elle "STUDENT" yazma.

export const Role = {
  ADMIN: "ADMIN",
  COACH: "COACH",
  STUDENT: "STUDENT",
  PARENT: "PARENT",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

// Arayüzde gösterilecek Türkçe rol adları
export const RoleLabel: Record<Role, string> = {
  ADMIN: "Yönetici",
  COACH: "Eğitmen",
  STUDENT: "Öğrenci",
  PARENT: "Veli",
};

export const ClubPlan = {
  TRIAL: "TRIAL",
  BASIC: "BASIC",
  PRO: "PRO",
} as const;
export type ClubPlan = (typeof ClubPlan)[keyof typeof ClubPlan];

export const ClubPlanLabel: Record<ClubPlan, string> = {
  TRIAL: "Deneme",
  BASIC: "Temel",
  PRO: "Pro",
};

// Tanıtım sayfası demo talepleri
export const DemoStatus = { NEW: "NEW", CONTACTED: "CONTACTED", DONE: "DONE" } as const;
export type DemoStatus = (typeof DemoStatus)[keyof typeof DemoStatus];
export const DemoStatusLabel: Record<DemoStatus, string> = { NEW: "Yeni", CONTACTED: "Görüşüldü", DONE: "Tamamlandı" };

// Faz 12: bulmaca yarışı / düello modları
export const PuzzleRunMode = {
  RUSH3: "RUSH3",
  RUSH5: "RUSH5",
  DUEL: "DUEL",
} as const;
export type PuzzleRunMode = (typeof PuzzleRunMode)[keyof typeof PuzzleRunMode];

export const AttendanceStatus = {
  PRESENT: "PRESENT",
  ABSENT: "ABSENT",
  LATE: "LATE",
  EXCUSED: "EXCUSED",
} as const;
export type AttendanceStatus = (typeof AttendanceStatus)[keyof typeof AttendanceStatus];

export const AssignmentType = {
  HOMEWORK: "HOMEWORK",
  TASK: "TASK",
  PUZZLES: "PUZZLES",
  LEARN: "LEARN", // 13.4 öğrenme yolu dünyası
  COURSE: "COURSE", // 18.1 müfredat dersi (bölümleri bitir)
  EXAM: "EXAM", // 21.3 süreli bulmaca sınavı
} as const;
export const EXAM_MIN_MINUTES = 1;
export const EXAM_MAX_MINUTES = 180;
export type AssignmentType = (typeof AssignmentType)[keyof typeof AssignmentType];

export const TournamentFormat = {
  SWISS: "SWISS",
  ROUND_ROBIN: "ROUND_ROBIN",
  KNOCKOUT: "KNOCKOUT",
} as const;
export type TournamentFormat = (typeof TournamentFormat)[keyof typeof TournamentFormat];

export const TournamentStatus = {
  DRAFT: "DRAFT",
  REGISTRATION: "REGISTRATION",
  RUNNING: "RUNNING",
  FINISHED: "FINISHED",
} as const;
export type TournamentStatus = (typeof TournamentStatus)[keyof typeof TournamentStatus];

export const RoundStatus = {
  PENDING: "PENDING",
  ACTIVE: "ACTIVE",
  FINISHED: "FINISHED",
} as const;
export type RoundStatus = (typeof RoundStatus)[keyof typeof RoundStatus];

export const PairingResult = {
  WHITE_WIN: "WHITE_WIN",
  BLACK_WIN: "BLACK_WIN",
  DRAW: "DRAW",
  BYE: "BYE",
  WHITE_FORFEIT: "WHITE_FORFEIT",
  BLACK_FORFEIT: "BLACK_FORFEIT",
} as const;
export type PairingResult = (typeof PairingResult)[keyof typeof PairingResult];

export const GameStatus = {
  WAITING: "WAITING",
  ACTIVE: "ACTIVE",
  FINISHED: "FINISHED",
  ABORTED: "ABORTED",
} as const;
export type GameStatus = (typeof GameStatus)[keyof typeof GameStatus];

export const GameResult = {
  WHITE_WIN: "WHITE_WIN",
  BLACK_WIN: "BLACK_WIN",
  DRAW: "DRAW",
} as const;
export type GameResult = (typeof GameResult)[keyof typeof GameResult];

export const Termination = {
  CHECKMATE: "CHECKMATE",
  RESIGNATION: "RESIGNATION",
  TIMEOUT: "TIMEOUT",
  STALEMATE: "STALEMATE",
  DRAW_AGREEMENT: "DRAW_AGREEMENT",
  THREEFOLD_REPETITION: "THREEFOLD_REPETITION",
  FIFTY_MOVE_RULE: "FIFTY_MOVE_RULE",
  INSUFFICIENT_MATERIAL: "INSUFFICIENT_MATERIAL",
  ABANDONED: "ABANDONED",
} as const;
export type Termination = (typeof Termination)[keyof typeof Termination];

// Kulüp ayarları (Club.settings metin olarak JSON tutar)
export type ClubSettings = {
  liveGames?: boolean;
  payments?: boolean;
  parentPortal?: boolean;
  badges?: boolean;
  defaultTimeControl?: { initialSec: number; incrementSec: number };
};

export function parseClubSettings(raw: string | null | undefined): ClubSettings {
  try {
    return raw ? (JSON.parse(raw) as ClubSettings) : {};
  } catch {
    return {};
  }
}

// 16.3 Motivasyon: yıldız sebepleri (hazır liste; OTHER seçilirse not zorunlu)
export const StarReason = {
  ATTENDANCE: "ATTENDANCE",
  GOOD_MOVE: "GOOD_MOVE",
  HELPFUL: "HELPFUL",
  HOMEWORK: "HOMEWORK",
  TOURNAMENT: "TOURNAMENT",
  OTHER: "OTHER",
} as const;
export type StarReason = (typeof StarReason)[keyof typeof StarReason];
export const StarReasonLabel: Record<StarReason, string> = {
  ATTENDANCE: "Derse katılım",
  GOOD_MOVE: "Güzel hamle",
  HELPFUL: "Yardımlaşma",
  HOMEWORK: "Ödev",
  TOURNAMENT: "Turnuva başarısı",
  OTHER: "Diğer",
};

// 16.5 Müfredat adım türü: ANLATIM (hamleler ▶ ile oynatılır) · SORU (öğrenci hamleyi bulur)
export const StepType = {
  EXPLAIN: "EXPLAIN",
  QUIZ: "QUIZ",
  // 18.2 mini oyun bölümleri (değerler lib/learn/types.ts LevelType ile aynı; ayarlar CourseStep.data'da)
  FIND_SQUARE: "FIND_SQUARE",
  PIECE_MOVES: "PIECE_MOVES",
  REACH_TARGET: "REACH_TARGET",
  SAFE_SQUARE: "SAFE_SQUARE", // 20.3
} as const;
export type StepType = (typeof StepType)[keyof typeof StepType];
export const StepTypeLabel: Record<StepType, string> = {
  EXPLAIN: "Anlatım", QUIZ: "Soru", FIND_SQUARE: "Kareyi bul", PIECE_MOVES: "Gidebileceği kareler", REACH_TARGET: "Hedef avı (taş topla)", SAFE_SQUARE: "Güvenli kare",
};
export const isGameStep = (t: string) => t === StepType.FIND_SQUARE || t === StepType.PIECE_MOVES || t === StepType.REACH_TARGET || t === StepType.SAFE_SQUARE;

// 17.5 Açılış seviyeleri (kütüphanede sekme olarak gösterilir, sıra önemli)
export const OpeningLevel = { BASIC: "BASIC", ADVANCED: "ADVANCED", MASTER: "MASTER" } as const;
export type OpeningLevel = (typeof OpeningLevel)[keyof typeof OpeningLevel];
export const OpeningLevelLabel: Record<OpeningLevel, string> = { BASIC: "Temel", ADVANCED: "İleri", MASTER: "Usta Hazırlık" };
export const isOpeningLevel = (s: string): s is OpeningLevel => s in OpeningLevelLabel;

// 17.6 Simultane
export const SimulStatus = { ACTIVE: "ACTIVE", FINISHED: "FINISHED" } as const;
export type SimulStatus = (typeof SimulStatus)[keyof typeof SimulStatus];

// 19.1 Açılış bölümü türü
export const ChapterKind = { VARIANT: "VARIANT", MODEL_GAME: "MODEL_GAME", TRAINING: "TRAINING" } as const;
export type ChapterKind = (typeof ChapterKind)[keyof typeof ChapterKind];
export const ChapterKindLabel: Record<ChapterKind, string> = { VARIANT: "Varyant", MODEL_GAME: "Model parti", TRAINING: "Eğitim oyunu" };
export const isChapterKind = (v: string): v is ChapterKind => v in ChapterKindLabel;
