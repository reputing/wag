import { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CrownIcon, TrophyIcon } from "@phosphor-icons/react";
import { PageHeader, PersonAvatar, useDashTitle } from "@/dash/DashShell";
import { Meter } from "@/dash/kit/charts";
import { Callout, Chip, Panel } from "@/dash/kit/layout";
import { RankCard } from "@/dash/kit/rank";
import { toyPath } from "@/dash/nav";
import { nf } from "@/dash/format";
import { useDash, useGuild, useLeaderboard, useToy, type Ranked } from "@/dash/store";
import { cn } from "@/lib/utils";

function Step({ r, place, delay }: { r: Ranked; place: 1 | 2 | 3; delay: number }) {
  const height = place === 1 ? "h-36 sm:h-44" : place === 2 ? "h-28 sm:h-36" : "h-24 sm:h-28";
  const tone = place === 1 ? "var(--sun)" : place === 2 ? "var(--t-sky)" : "var(--t-peach)";
  return (
    <motion.li initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 18, delay }} className={cn("m-0 flex min-w-0 flex-col items-center justify-end", place === 1 && "order-2", place === 2 && "order-1", place === 3 && "order-3")}>
      <div className="relative mb-2 flex flex-col items-center text-center">
        {place === 1 && <CrownIcon size={28} weight="fill" className="-mb-1 text-sun drop-shadow-[0_2px_0_var(--line)]" />}
        <PersonAvatar name={r.member.name} tint={r.member.tint} size={place === 1 ? 62 : 52} />
        <p className="m-0 mt-1.5 max-w-full truncate text-[1.05rem] font-extrabold">{r.member.name}</p>
        <p className="m-0 text-[0.82rem] font-bold tabular-nums text-ink-soft">level {r.level}</p>
      </div>
      <div className={cn("grid w-full place-items-center rounded-t-2xl border-[3px] border-b-0 border-line", height)} style={{ background: tone }}>
        <span className="font-display text-[2.4rem] leading-none text-on-accent">{place}</span>
      </div>
    </motion.li>
  );
}

export default function Leaderboard() {
  const g = useGuild();
  const toy = useToy("levels");
  useDashTitle("leaderboard");
  const d = useDash();
  const board = useLeaderboard(g.id);
  const rows = useMemo(() => board.rows ?? [], [board.rows]);
  const top = rows[0]?.xp ?? 1;
  const color = typeof toy.values.cardcolor === "string" ? toy.values.cardcolor : "#ff6b86";
  const fancy = toy.values.cardbg === true && g.plus;
  const podium = rows.length >= 3 ? rows.slice(0, 3) : [];
  const rest = rows.length >= 3 ? rows.slice(3) : rows;

  return (
    <>
      <PageHeader
        icon={TrophyIcon}
        tint="butter"
        title="leaderboard"
        sub="who talks the most. xp comes from messages and time in voice, and the settings live in levels."
        right={
          <Link to={toyPath(g.id, "levels")} className="btn btn-sm">
            levels settings
          </Link>
        }
      />

      {!toy.enabled && (
        <Callout tone="peach" className="mb-5">
          <span className="font-extrabold">levels is switched off,</span> so nobody earns xp right now.{" "}
          <button type="button" onClick={() => toy.setEnabled(true)} className="cursor-pointer border-0 bg-transparent p-0 font-extrabold text-ink underline decoration-[2.5px] underline-offset-4">
            switch it on
          </button>
        </Callout>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
          {podium.length === 3 && (
            <Panel title="top three" className="overflow-hidden pb-0 sm:pb-0">
              <ol className="m-0 mt-4 grid list-none grid-cols-3 items-end gap-2 p-0 sm:gap-4">
                <Step r={podium[0]!} place={1} delay={0.1} />
                <Step r={podium[1]!} place={2} delay={0.2} />
                <Step r={podium[2]!} place={3} delay={0.3} />
              </ol>
            </Panel>
          )}

          {rows.length === 0 && (
            <Panel title={board.loading ? "fetching..." : board.failed ? "could not load the leaderboard" : "nobody has xp yet"}>
              <p className="m-0 mt-2 text-[1rem] font-medium text-ink-soft">{board.loading || board.failed ? "try again in a moment." : "members earn xp by chatting and by spending time in voice. the first ranks show up here."}</p>
            </Panel>
          )}

          <Panel title="everyone else" flush className={rest.length === 0 ? "hidden" : ""}>
            <ul className="m-0 mt-2 list-none p-0">
              {rest.map((r, i) => (
                <li key={r.member.id} className={cn("m-0 grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 px-5 py-3 sm:grid-cols-[2rem_minmax(0,1fr)_7rem_6rem] sm:px-7", i > 0 && "border-t-[3px] border-dotted border-line/20")}>
                  <span className="text-center font-display text-[1.2rem] tabular-nums text-ink-soft">{i + 1 + podium.length}</span>
                  <span className="flex min-w-0 items-center gap-3">
                    <PersonAvatar name={r.member.name} tint={r.member.tint} size={36} />
                    <span className="min-w-0">
                      <span className="block truncate text-[1.02rem] font-extrabold leading-tight">{r.member.name}</span>
                    </span>
                  </span>
                  <span className="col-start-2 flex items-center gap-3 sm:col-start-auto">
                    <Meter value={r.xp / top} className="h-3.5 flex-1" />
                  </span>
                  <span className="col-start-2 flex items-center justify-between gap-2 sm:col-start-auto sm:justify-end">
                    <Chip tone="butter">level {r.level}</Chip>
                    <span className="text-[0.88rem] font-bold tabular-nums text-ink-soft sm:hidden">{nf.format(r.xp)} xp</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <aside aria-label="rank card" className="xl:sticky xl:top-6 xl:self-start">
          <Panel title="the rank card" hint="what a member sees" className="!p-4 sm:!p-5">
            <div className="mt-3">
              <RankCard name={d.user.name} tint={d.user.tint} color={color} {...(fancy ? { fancy: true } : {})} />
              <p className="m-0 mt-3 text-[0.88rem] font-medium text-ink-soft">
                change the colour in{" "}
                <Link to={toyPath(g.id, "levels")} className="font-extrabold text-ink underline decoration-[2.5px] underline-offset-4">
                  levels
                </Link>
                .
              </p>
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}
