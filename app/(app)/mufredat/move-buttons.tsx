// Sıralama düğmeleri (↑/↓). Sunucu aksiyonu form ile çağrılır → JavaScript olmadan da çalışır.
type Act = () => Promise<void>;

const cls = "grid size-7 place-items-center rounded-md border border-zinc-300 text-xs hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:hover:bg-zinc-900";

export function MoveButtons({ up, down }: { up: Act | null; down: Act | null }) {
  return (
    <span className="flex shrink-0 flex-col gap-1">
      <form action={up ?? undefined}><button className={cls} disabled={!up} aria-label="Yukarı taşı">↑</button></form>
      <form action={down ?? undefined}><button className={cls} disabled={!down} aria-label="Aşağı taşı">↓</button></form>
    </span>
  );
}
