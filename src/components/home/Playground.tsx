import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { HashIcon, PaperPlaneRightIcon } from "@phosphor-icons/react";
import { Message, Typing } from "@/components/home/chat";
import { Glyph } from "@/components/ui/Glyph";
import { Reveal } from "@/components/ui/Reveal";
import { COMMANDS } from "@/data/commands";
import { CHIPS, runDemo, type DemoReply } from "@/data/demos";
import { MODULE_BY_ID } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import { useConfig } from "@/lib/config";
import { useMediaQuery, useSeen } from "@/lib/hooks";
import { scrollToY } from "@/lib/scroll";
import { clamp, cn } from "@/lib/utils";

interface Msg {
  id: string;
  who: "you" | "pup";
  time: string;
  input?: string;
  reply?: DemoReply;
}

const nowLabel = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).toLowerCase();

/** the frames you scroll through on a big screen: one toy each, one command each */
const FRAMES = [
  { mod: "guard", label: "ban @mochi", cmd: "ban @mochi spamming invites" },
  { mod: "watch", label: "antinuke on", cmd: "antinuke on" },
  { mod: "tickets", label: "ticket setup", cmd: "ticket setup" },
  { mod: "levels", label: "rank", cmd: "rank" },
  { mod: "howl", label: "poll", cmd: 'poll "friday movie?" yes | no' },
] as const;
/** how much page goes by while one frame plays, in screen heights */
const FRAME_VH = 58;

/** what plays by itself on a small screen, the first time the section comes into view */
const SCRIPT: readonly { at: number; cmd: string }[] = [
  { at: 700, cmd: "rank" },
  { at: 4300, cmd: 'poll "friday movie?" yes | no' },
  { at: 8200, cmd: "ban @mochi spamming invites" },
];

/** where in a frame we are: typing it, sent, pup is typing, pup has answered */
function stageAt(t: number, len: number): { stage: 0 | 1 | 2 | 3; typed: number } {
  if (t < 0.24) return { stage: 0, typed: Math.min(len, Math.ceil((t / 0.24) * len)) };
  if (t < 0.34) return { stage: 1, typed: len };
  if (t < 0.46) return { stage: 2, typed: len };
  return { stage: 3, typed: len };
}

type Mode = "slash" | "prefix";

export function Playground() {
  const { prefix } = useConfig();
  const reduce = useReducedMotion();
  // the pinned, scroll-driven version needs room: a wide screen that is also tall enough
  const room = useMediaQuery("(min-width: 1024px) and (min-height: 700px)");
  const pinned = room && !reduce;

  const [mode, setMode] = useState<Mode>("prefix");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const [active, setActive] = useState(-1);
  const [focused, setFocused] = useState(false);
  /** scroll position, as a frame and how far into it */
  const [step, setStep] = useState({ f: 0, stage: 0 as 0 | 1 | 2 | 3, typed: 0 });
  /** the visitor took over: their own messages show until the scroll moves to another frame */
  const [manual, setManual] = useState(false);

  const idRef = useRef(1);
  const timers = useRef<number[]>([]);
  const list = useRef<HTMLUListElement>(null);
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const script = useRef(true);
  const sent = useRef<string[]>([]);
  const recall = useRef(-1);
  const clock = useRef(nowLabel());
  const seen = useSeen(section, "0px 0px -35% 0px");
  const listId = useId();

  const lead = mode === "slash" ? "/" : prefix;

  const schedule = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  /* ---------------------------------------------------------------------- */
  /* scroll frames                                                           */
  /* ---------------------------------------------------------------------- */
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  /** how far through the current frame, for the little bar under the active step */
  const through = useTransform(scrollYProgress, (p) => {
    const x = clamp(p, 0, 1) * FRAMES.length;
    return x - Math.min(FRAMES.length - 1, Math.floor(x));
  });

  const readScroll = useCallback(
    (p: number) => {
      const x = clamp(p, 0, 1) * FRAMES.length;
      const f = Math.min(FRAMES.length - 1, Math.floor(x));
      const fr = FRAMES[f];
      if (!fr) return;
      const { stage, typed } = stageAt(x - f, (lead + fr.cmd).length);
      setStep((s) => (s.f === f && s.stage === stage && s.typed === typed ? s : { f, stage, typed }));
    },
    [lead],
  );
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (pinned) readScroll(p);
  });
  useEffect(() => {
    if (pinned) readScroll(scrollYProgress.get());
  }, [pinned, readScroll, scrollYProgress]);
  // scrolling on to another frame hands the chat back to the show
  useEffect(() => setManual(false), [step.f]);

  const live = pinned && !manual;
  const frame = FRAMES[step.f] ?? FRAMES[0];
  const autoCmd = `${lead}${frame.cmd}`;
  const autoText = step.stage === 0 ? autoCmd.slice(0, step.typed) : "";
  const phase = step.stage >= 3 ? 3 : step.stage >= 1 ? 1 : 0;
  const autoMsgs = useMemo<Msg[]>(() => {
    const out: Msg[] = [];
    if (phase >= 1) out.push({ id: `s${step.f}-you`, who: "you", time: clock.current, input: `${lead}${frame.cmd}` });
    if (phase >= 3) out.push({ id: `s${step.f}-pup`, who: "pup", time: clock.current, reply: runDemo(frame.cmd, prefix).reply });
    return out;
  }, [phase, step.f, frame.cmd, lead, prefix]);

  const shownMsgs = live ? autoMsgs : msgs;
  const shownTyping = live ? step.stage === 2 : typing;
  const shownText = live ? autoText : text;

  const jump = (i: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + ((i + 0.7) / FRAMES.length) * (el.offsetHeight - window.innerHeight));
  };

  /* ---------------------------------------------------------------------- */
  /* the chat itself                                                         */
  /* ---------------------------------------------------------------------- */
  const send = useCallback(
    (raw: string, echo?: string) => {
      const shown = echo ?? raw;
      const mine: Msg = { id: `m${idRef.current++}`, who: "you", time: nowLabel(), input: shown };
      setMsgs((m) => [...m, mine].slice(-14));
      setTyping(true);
      schedule(() => {
        const { reply } = runDemo(raw, prefix);
        setTyping(false);
        const theirs: Msg = { id: `m${idRef.current++}`, who: "pup", time: nowLabel(), reply };
        setMsgs((m) => [...m, theirs].slice(-14));
      }, 650 + Math.min(raw.length * 12, 500));
    },
    [prefix],
  );

  // on a small screen the first scroll here makes pup show off a little. Any touch from you stops it for good.
  useEffect(() => {
    if (!seen || !script.current || pinned) return;
    SCRIPT.forEach((s) =>
      schedule(() => {
        if (script.current) send(s.cmd, `${lead}${s.cmd}`);
      }, s.at),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, pinned]);

  // keep the newest message in view, inside the chat only (never moving the page)
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [shownMsgs, shownTyping, reduce]);

  const take = () => {
    script.current = false;
    if (live) {
      setMsgs(autoMsgs);
      setText(autoText);
      setManual(true);
    }
  };

  const bare = shownText.replace(/^[/]/, "").replace(prefix ? new RegExp("^" + prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) : /^$/, "").trimStart();
  const suggestions = useMemo(() => {
    const q = bare.toLowerCase();
    if (!q || live) return [];
    const pool = COMMANDS.filter((c) => c.name.startsWith(q) || c.aliases?.some((a) => a.startsWith(q)));
    // a command that is already fully typed has nothing left to suggest
    if (pool.length === 1 && pool[0] && (q === pool[0].name || q.startsWith(pool[0].name + " "))) return [];
    return pool.slice(0, 6);
  }, [bare, live]);

  const open = focused && suggestions.length > 0;

  const complete = (name: string) => {
    setText(`${lead}${name} `);
    setActive(-1);
  };

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const v = text.trim();
    if (!v || typing || live) return;
    take();
    const hasLead = v.startsWith("/") || (prefix && v.startsWith(prefix));
    sent.current.push(v);
    recall.current = -1;
    send(v, hasLead ? v : `${lead}${v}`);
    setText("");
    setActive(-1);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && open) {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && open) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "ArrowUp" && !text && sent.current.length) {
      e.preventDefault();
      recall.current = Math.min(recall.current + 1, sent.current.length - 1);
      setText(sent.current[sent.current.length - 1 - recall.current] ?? "");
    } else if (e.key === "Tab" && open) {
      e.preventDefault();
      const pick = suggestions[active >= 0 ? active : 0];
      if (pick) complete(pick.name);
    } else if (e.key === "Enter" && open && active >= 0) {
      e.preventDefault();
      const pick = suggestions[active];
      if (pick) complete(pick.name);
    } else if (e.key === "Escape") {
      setActive(-1);
      (e.target as HTMLInputElement).blur();
    }
  };

  return (
    <section
      id="try"
      ref={section}
      aria-labelledby="try-title"
      // clip, not hidden: hidden would turn this into a scroll container and break the sticky frames inside. The tilted picnic blanket reaches a few px past the screen edge on tablets.
      className="scallop-top scallop-bottom grain relative overflow-x-clip bg-paper"
      style={{ ["--scallop-fill" as string]: "var(--paper)" }}
    >
      <div ref={track} className={cn(!pinned && "pb-28 pt-24 lg:pt-28")} style={pinned ? { height: `${100 + FRAMES.length * FRAME_VH}svh` } : undefined}>
        <div className={cn(pinned && "sticky top-0 flex h-svh items-center")}>
          {/* minmax(0, 1fr) on the single phone column, or a wide child (a command row, the composer) props the whole track open past the screen */}
          <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:gap-16">
            <Reveal className="flex flex-col">
              <h2 id="try-title" className={cn("text-[clamp(2.3rem,4vw,3.4rem)]", pinned && "lg:text-[clamp(2.1rem,3.3vw,3rem)]")}>
                try pup before you fetch it.
              </h2>
              <p className="mt-5 text-[1.1rem] text-ink-soft">
                these are the real commands, running on sample data. nothing you type leaves your browser.
              </p>

              <div className="mt-6" role="radiogroup" aria-label="how you type commands">
                <p className="label m-0 mb-2">how you will type them</p>
                <div className="inline-flex rounded-full border-[3px] border-line bg-paper-2 p-1 shadow-[0_4px_0_var(--line)]">
                  {(["prefix", "slash"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={mode === m}
                      onClick={() => setMode(m)}
                      className={cn(
                        "min-h-11 min-w-28 cursor-pointer rounded-full border-0 px-5 font-mono text-[0.95rem] font-medium transition-colors",
                        mode === m ? "bg-cherry text-on-accent shadow-[0_0_0_2.5px_var(--line)]" : "bg-transparent text-ink",
                      )}
                    >
                      {m === "slash" ? "/command" : `${prefix}command`}
                    </button>
                  ))}
                </div>
              </div>

              {pinned ? (
                <div className="mt-6">
                  <p className="label m-0 mb-2.5">keep scrolling and pup shows off. or take over below.</p>
                  <ol className="m-0 grid list-none gap-1.5 p-0" aria-label="the commands pup runs as you scroll">
                    {FRAMES.map((fr, i) => {
                      const m = MODULE_BY_ID[fr.mod];
                      if (!m) return null;
                      const on = i === step.f;
                      return (
                        <li key={fr.cmd} className="m-0">
                          <button
                            type="button"
                            onClick={() => jump(i)}
                            aria-current={on ? "step" : undefined}
                            className={cn(
                              "relative flex min-h-12 w-full cursor-pointer items-center gap-3 overflow-hidden rounded-2xl border-[3px] px-3 text-left transition-[background-color,transform,box-shadow] duration-300 ease-boing",
                              on ? "-translate-y-0.5 border-line shadow-[0_4px_0_var(--line)]" : "border-transparent hover:bg-paper-2",
                            )}
                            style={on ? { background: `color-mix(in oklab, var(--t-${m.tint}) 70%, var(--paper))` } : undefined}
                          >
                            <Glyph icon={MODULE_ICON[fr.mod]} tint={m.tint} size={32} tilt={0} weight="fill" className="!shadow-none" />
                            <span className="font-display text-[1.05rem] leading-none">{m.name}</span>
                            <span className="ml-auto truncate font-mono text-[0.84rem] font-medium text-ink-soft">
                              {lead}
                              {fr.label}
                            </span>
                            {on && <motion.span aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 origin-left bg-line/70" style={{ scaleX: through }} />}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ) : (
                <div className="mt-7">
                  <p className="label m-0 mb-2.5">or pick one</p>
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                    {CHIPS.map((c) => (
                      <li key={c.label} className="m-0">
                        <button
                          type="button"
                          disabled={typing}
                          onClick={() => {
                            take();
                            send(c.cmd, `${lead}${c.cmd}`);
                          }}
                          className="chip min-h-11 cursor-pointer px-3.5 shadow-[0_3px_0_var(--line)] transition-transform duration-200 ease-boing hover:-translate-y-0.5 hover:-rotate-1 active:translate-y-0.5 active:shadow-none disabled:cursor-wait disabled:opacity-60"
                        >
                          {lead}
                          {c.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Reveal>

            <Reveal delay={0.1} tilt={1} className="flex">
              <div className="relative flex w-full">
                {/* the picnic blanket the chat sits on */}
                <div aria-hidden className="gingham absolute -inset-3 -rotate-[1.4deg] rounded-[40px] border-[3px] border-line shadow-[0_8px_0_var(--line)] sm:-inset-5" />
                <div
                  className={cn(
                    "sticker relative flex w-full flex-col overflow-hidden rotate-[0.4deg]",
                    pinned ? "h-[min(37rem,calc(100svh-9rem))]" : "h-[33rem] sm:h-[35rem] lg:h-auto lg:min-h-[34rem]",
                  )}
                  style={{ borderRadius: 30 }}
                >
                  <header className="flex items-center gap-3 border-b-[3px] border-line bg-paper-2 px-5 py-3.5">
                    <HashIcon size={22} weight="bold" />
                    <h3 className="m-0 font-sans text-[1.05rem] font-extrabold">general</h3>
                    <p className="label m-0 ml-auto">sample server</p>
                  </header>

                  {/* focusable so a keyboard can scroll it once the conversation outgrows the box */}
                  <ul ref={list} tabIndex={0} className="m-0 flex min-h-0 flex-1 list-none flex-col gap-5 overflow-y-auto overscroll-contain p-5 scrollbar-none" aria-live="polite" aria-label="chat preview">
                    {shownMsgs.length === 0 && !shownTyping && (
                      <li className="m-auto max-w-[16rem] list-none text-center text-[1.05rem] font-bold leading-snug text-ink-soft">
                        quiet in here. pick a command and pup will answer.
                      </li>
                    )}
                    {shownMsgs.map((m) => (
                      <Message key={m.id} who={m.who} time={m.time} {...(m.input ? { input: m.input } : {})} {...(m.reply ? { reply: m.reply } : {})} />
                    ))}
                    <AnimatePresence>{shownTyping && <Typing key="typing" />}</AnimatePresence>
                  </ul>

                  <form onSubmit={submit} className="relative border-t-[3px] border-line bg-paper-2 p-3.5">
                    {open && (
                      <ul
                        id={listId}
                        role="listbox"
                        aria-label="matching commands"
                        className="sticker absolute inset-x-3.5 bottom-full z-20 mb-2 m-0 grid list-none gap-0.5 p-1.5"
                        style={{ borderRadius: 20, boxShadow: "0 5px 0 var(--line)" }}
                      >
                        {suggestions.map((c, i) => (
                          <li
                            key={c.name}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={i === active}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              complete(c.name);
                            }}
                            className={cn("m-0 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3", i === active && "bg-t-butter text-ink")}
                          >
                            <span className="font-mono text-[0.92rem] font-medium">
                              {lead}
                              {c.name}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-[0.84rem] font-semibold opacity-70">{c.summary}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="flex items-center gap-2.5">
                      <input
                        value={shownText}
                        onChange={(e) => {
                          take();
                          setText(e.target.value);
                          setActive(-1);
                        }}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        onKeyDown={onKey}
                        placeholder={`message #general, try ${lead}help`}
                        aria-label="type a command"
                        role="combobox"
                        aria-expanded={open}
                        aria-controls={open ? listId : undefined}
                        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
                        aria-autocomplete="list"
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        enterKeyHint="send"
                        className="h-12 min-w-0 flex-1 rounded-full border-[3px] border-line bg-paper px-5 font-mono text-base font-medium text-ink outline-none placeholder:text-ink-soft focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-ring lg:text-[0.95rem]"
                      />
                      <button
                        type="submit"
                        disabled={live || !text.trim() || typing}
                        aria-label="send"
                        className="btn btn-cherry !min-h-12 !w-12 shrink-0 !px-0 disabled:!translate-y-0"
                      >
                        <PaperPlaneRightIcon size={22} weight="fill" />
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
