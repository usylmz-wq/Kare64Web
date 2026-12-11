"use client";
// 19.3 Eğitmen öğrencinin bulacağı hamleleri ★ ile işaretler (sadece öğrencinin renginin hamleleri)

import { useState, useTransition } from "react";
import { FormMessage, primaryButtonClass } from "../../../../ui";
import { setStarsAction } from "../../../actions";

export function StarPicker({ chapterId, san, color, initial }: { chapterId: string; san: string[]; color: "w" | "b"; initial: number[] }) {
  const [stars, setStars] = useState(() => new Set(initial));
  const [msg, setMsg] = useState<{ error?: string; success?: string }>({});
  const [pending, start] = useTransition();
  const side = color === "w" ? 0 : 1;

  function toggle(i: number) {
    setMsg({});
    setStars((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-x-1 gap-y-1.5 text-sm">
        {san.map((x, i) => (
          <span key={i} className="flex items-center">
            {i % 2 === 0 && <span className="ml-1 text-zinc-400">{i / 2 + 1}.</span>}
            {i % 2 === side ? (
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-pressed={stars.has(i)}
                className={`rounded border px-1.5 py-0.5 font-medium transition ${stars.has(i) ? "border-amber-400 bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200" : "border-zinc-200 hover:border-amber-400 dark:border-zinc-700"}`}
              >
                {stars.has(i) ? "★ " : ""}{x}
              </button>
            ) : (
              <span className="px-1.5 text-zinc-400">{x}</span>
            )}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={pending}
          className={primaryButtonClass}
          onClick={() => start(async () => setMsg(await setStarsAction(chapterId, [...stars])))}
        >
          {pending ? "Kaydediliyor…" : `Yıldızları kaydet (${stars.size})`}
        </button>
        <FormMessage error={msg.error} success={msg.success} />
      </div>
    </div>
  );
}
