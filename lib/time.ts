// lib/time.ts
// Tarih/saat yardımcıları. Veritabanı UTC saklar; kullanıcıya kulübün saat diliminde gösterilir.
// (Kulüp saat dilimi: Club.timezone, varsayılan Europe/Istanbul)

export const DEFAULT_TZ = "Europe/Istanbul";

function parts(date: Date, tz: string) {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short",
  }).formatToParts(date);
  const get = (t: string) => p.find((x) => x.type === t)!.value;
  return {
    y: +get("year"), m: +get("month"), d: +get("day"),
    h: +get("hour"), mi: +get("minute"), s: +get("second"),
    wd: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday")), // 0 = Pazartesi
  };
}

// Kulüp saatinde "2026-12-01" + "17:30" → UTC Date
export function zonedToUtc(date: string, time: string, tz = DEFAULT_TZ): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const offset = (t: number) => {
    const p = parts(new Date(t), tz);
    return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - t;
  };
  let utc = guess - offset(guess);
  utc = guess - offset(utc); // yaz/kış saati geçişleri için ikinci tur
  return new Date(utc);
}

// UTC Date → kulüp saatinde "YYYY-MM-DD"
export function toDateKey(date: Date, tz = DEFAULT_TZ) {
  const p = parts(date, tz);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

export function weekdayIndex(date: Date, tz = DEFAULT_TZ) {
  return parts(date, tz).wd; // 0 = Pazartesi ... 6 = Pazar
}

export function addDays(dateKey: string, days: number) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

// Verilen günün haftasının pazartesisi ("YYYY-MM-DD")
export function mondayOf(dateKey: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const wd = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return addDays(dateKey, -wd);
}

export const WEEKDAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

export function formatTime(date: Date, tz = DEFAULT_TZ) {
  return new Intl.DateTimeFormat("tr-TR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(date);
}

export function formatDate(date: Date, tz = DEFAULT_TZ, withWeekday = true) {
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: tz,
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withWeekday ? { weekday: "long" } : {}),
  }).format(date);
}

export function formatDateKey(dateKey: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", ...opts }).format(new Date(Date.UTC(y, m - 1, d)));
}

// Şu andan n gün önce (UTC Date)
export function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000);
}

export const isDateKey =(s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
export const isTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
