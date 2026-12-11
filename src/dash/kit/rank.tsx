import { Meter } from "@/dash/kit/charts";
import { PersonAvatar } from "@/dash/DashShell";
import { nf } from "@/dash/sample";
import type { Tint } from "@/data/types";

/** what a member sees when they ask for their rank. It follows the colour you pick, live. */
export function RankCard({ name = "mochi", tint = "pink", color, level = 12, into = 340, need = 1100, rank = 4, fancy }: { name?: string; tint?: Tint; color: string; level?: number; into?: number; need?: number; rank?: number; fancy?: boolean }) {
  return (
    <div className="overflow-hidden rounded-[26px] border-[3px] border-line bg-paper shadow-[0_5px_0_var(--line)]" aria-label="a sample rank card" role="img">
      <div className={fancy ? "gingham" : ""} style={{ background: fancy ? undefined : `color-mix(in oklab, ${color} 55%, var(--paper))`, height: 74, borderBottom: "3px solid var(--line)", position: "relative" }}>
        <span className="absolute right-3 top-3 rounded-full border-[2.5px] border-line bg-paper px-3 py-0.5 text-[0.86rem] font-extrabold tabular-nums">rank #{rank}</span>
      </div>
      <div className="relative px-5 pb-5">
        <div className="-mt-[30px] flex items-start gap-3">
          <span className="rounded-full border-[3px] border-line bg-paper p-0.5 shadow-[0_3px_0_var(--line)]">
            <PersonAvatar name={name} tint={tint} size={64} />
          </span>
          <div className="min-w-0 pt-[38px] leading-tight">
            <p className="m-0 truncate font-display text-[1.45rem]">{name}</p>
            <p className="m-0 text-[0.85rem] font-bold text-ink-soft">level {level}</p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-4 flex-1 overflow-hidden rounded-full border-[2.5px] border-line bg-paper-2">
            <div className="h-full rounded-full transition-[width,background-color] duration-500 ease-boing" style={{ width: `${Math.round((into / need) * 100)}%`, background: color, borderRight: "2.5px solid var(--line)" }} />
          </div>
        </div>
        <p className="m-0 mt-2 flex justify-between text-[0.84rem] font-bold tabular-nums text-ink-soft">
          <span>{nf.format(into)} xp</span>
          <span>{nf.format(need)} to level {level + 1}</span>
        </p>
      </div>
    </div>
  );
}

export { Meter };
