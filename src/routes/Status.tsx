import { useState, type ReactNode } from "react";
import { ArrowClockwiseIcon, CheckCircleIcon, ClockIcon, WarningCircleIcon, type Icon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { PageHead } from "@/components/ui/PageHead";
import { Reveal } from "@/components/ui/Reveal";
import { useStatus, type Status as Wire } from "@/lib/status";
import { useTitle } from "@/lib/title";
import { cn } from "@/lib/utils";

type Mood = "good" | "wait" | "bad";

const MOOD: Record<Mood, { icon: Icon; chip: string }> = {
  good: { icon: CheckCircleIcon, chip: "bg-t-mint" },
  wait: { icon: ClockIcon, chip: "bg-t-butter" },
  bad: { icon: WarningCircleIcon, chip: "bg-t-peach" },
};

const BOT: Record<Wire["bot"], { mood: Mood; text: string; note: string }> = {
  prelaunch: { mood: "wait", text: "not launched yet", note: "pup is still in the doghouse. this row turns into a live check the day it opens." },
  unknown: { mood: "wait", text: "no heartbeat yet", note: "the bot has not checked in. that is normal right after a restart." },
  online: { mood: "good", text: "online", note: "pup is answering commands." },
  offline: { mood: "bad", text: "offline", note: "pup is not answering right now. the support server will know more." },
};

function Row({ name, mood, text, note }: { name: string; mood: Mood; text: string; note: ReactNode }) {
  const m = MOOD[mood];
  return (
    <li className="m-0 flex items-start gap-4 p-5 sm:p-6">
      <span aria-hidden className={cn("relative mt-0.5 grid size-12 shrink-0 place-items-center rounded-2xl border-[3px] border-line text-ink shadow-[0_3px_0_var(--line)]", m.chip)}>
        {mood === "good" && <span className="absolute inset-0 animate-[ping-soft_2.4s_ease-out_infinite] rounded-2xl border-[3px] border-line opacity-30" />}
        <m.icon size={26} weight="fill" />
      </span>
      <div className="min-w-0">
        <h2 className="m-0 flex flex-wrap items-baseline gap-x-3 text-[1.5rem]">
          {name}
          <span className="font-sans text-[1.05rem] font-extrabold">{text}</span>
        </h2>
        <p className="mb-0 mt-1 text-[1.02rem] text-ink-soft">{note}</p>
      </div>
    </li>
  );
}

export default function Status() {
  useTitle("status", { description: "is pup up right now? a straight answer about the site and the bot, checked when you open the page." });
  const [again, setAgain] = useState(0);
  const s = useStatus(true, again);

  const site =
    s.phase === "ready"
      ? { mood: "good" as const, text: "up", note: "you are reading this from it." }
      : s.phase === "down"
        ? { mood: "bad" as const, text: "not answering", note: "the status check did not come back. the page you are on still loaded, so this may just be a blip." }
        : { mood: "wait" as const, text: "checking", note: "asking the server how it is." };
  const bot = s.phase === "ready" ? BOT[s.status.bot] : { mood: "wait" as const, text: s.phase === "down" ? "could not check" : "checking", note: "this row follows the site check above it, then asks the bot how it is doing today." };
  const at = s.phase === "ready" ? new Date(s.status.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" }).toLowerCase() : null;

  return (
    <>
      <PageHead title="is pup okay?">
        <p className="m-0">a straight answer, checked when you open this page.</p>
      </PageHead>

      <section aria-label="status" className="pb-28 lg:pb-32">
        <div className="wrap [--w:44rem]">
          <Reveal>
            <ul className="sticker m-0 list-none divide-y-[3px] divide-dotted divide-line/30 p-0" aria-live="polite">
              <Row name="the site" {...site} />
              <Row name="the bot" {...bot} />
            </ul>
          </Reveal>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <p className="label m-0">{at ? `checked at ${at}` : s.phase === "down" ? "the last check failed" : "checking"}</p>
            <Button size="sm" onClick={() => setAgain((n) => n + 1)} disabled={s.phase === "loading"}>
              <ArrowClockwiseIcon size={18} weight="bold" />
              check again
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
