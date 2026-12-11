import { motion } from "framer-motion";
import { BrandMark } from "@/components/Mascot";
import { Rich } from "@/components/ui/Rich";
import type { DemoEmbed, DemoReply, Tone } from "@/data/demos";
import { cn } from "@/lib/utils";

const TONE: Record<Tone, string> = {
  cherry: "#ff6b86",
  sky: "#5fb9ff",
  mint: "#6fd68a",
  butter: "#ffd84d",
  lilac: "#b49bff",
};

export function Avatar({ who, size = 42 }: { who: "you" | "pup"; size?: number }) {
  if (who === "pup") return <BrandMark size={size} />;
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full border-[3px] border-line bg-t-sky font-extrabold text-ink"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      y
    </span>
  );
}

function Embed({ e }: { e: DemoEmbed }) {
  return (
    <div className="mt-1.5 max-w-[34rem] overflow-hidden rounded-2xl border-[2.5px] border-line bg-paper-2" style={{ borderLeft: `7px solid ${TONE[e.tone]}` }}>
      <div className="grid gap-1.5 px-3.5 py-3">
        {e.title && <p className="m-0 text-[1.02rem] font-extrabold leading-snug">{e.title}</p>}
        {e.description && (
          <p className="m-0 whitespace-pre-line text-[0.96rem] font-semibold leading-relaxed text-ink-soft">
            <Rich text={e.description} />
          </p>
        )}

        {e.bar && (
          <div className="mt-1 flex items-center gap-3">
            <div className="h-4 flex-1 overflow-hidden rounded-full border-[2.5px] border-line bg-paper">
              <motion.div
                className="h-full rounded-full bg-cherry"
                initial={{ width: 0 }}
                animate={{ width: `${e.bar.pct}%` }}
                transition={{ type: "spring", stiffness: 90, damping: 18, delay: 0.25 }}
                style={{ borderRight: "2.5px solid var(--line)" }}
              />
            </div>
            <span className="text-[0.84rem] font-bold tabular-nums">{e.bar.label}</span>
          </div>
        )}

        {e.options && (
          <ul className="m-0 mt-1 grid list-none gap-2 p-0">
            {e.options.map((o, i) => (
              <li key={o.label} className="grid gap-1">
                <div className="flex items-baseline justify-between gap-3 text-[0.92rem] font-extrabold">
                  <span>{o.label}</span>
                  <span className="text-[0.82rem] font-bold tabular-nums text-ink-soft">
                    {o.votes} votes · {o.pct}%
                  </span>
                </div>
                <div className="h-3.5 overflow-hidden rounded-full border-[2.5px] border-line bg-paper">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: i % 2 === 0 ? "var(--cherry)" : "var(--t-sky)", borderRight: "2.5px solid var(--line)" }}
                    initial={{ width: 0 }}
                    animate={{ width: `${o.pct}%` }}
                    transition={{ type: "spring", stiffness: 90, damping: 18, delay: 0.2 + i * 0.1 }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}

        {e.fields && e.fields.length > 0 && (
          <dl className="m-0 mt-1 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
            {e.fields.map((f) => (
              <div key={f.name} className={cn("min-w-0", f.inline ? "" : "col-span-2 sm:col-span-3")}>
                <dt className="text-[0.8rem] font-bold text-ink-soft">{f.name}</dt>
                <dd className="m-0 text-[0.92rem] font-extrabold leading-snug">
                  <Rich text={f.value} />
                </dd>
              </div>
            ))}
          </dl>
        )}

        {e.buttons && (
          <div className="mt-1.5 flex flex-wrap gap-2">
            {e.buttons.map((b) => (
              <span key={b} className="inline-flex min-h-9 items-center rounded-full border-[2.5px] border-line bg-cherry px-4 text-[0.88rem] font-extrabold text-on-accent shadow-[0_3px_0_var(--line)]">
                {b}
              </span>
            ))}
          </div>
        )}

        {e.footer && (
          <p className="m-0 mt-0.5 text-[0.8rem] text-ink-soft">
            <Rich text={e.footer} />
          </p>
        )}
      </div>
    </div>
  );
}

export function Message({ who, time, input, reply }: { who: "you" | "pup"; time: string; input?: string; reply?: DemoReply }) {
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
      className="m-0 flex list-none gap-3"
    >
      <Avatar who={who} />
      <div className="min-w-0 flex-1">
        <p className="m-0 flex flex-wrap items-center gap-x-2 text-[0.98rem] font-extrabold leading-tight">
          {who === "pup" ? "pup" : "you"}
          {who === "pup" && <span className="rounded-md border-2 border-line bg-cherry px-1.5 py-px text-[0.68rem] font-bold leading-snug text-on-accent">bot</span>}
          <span className="text-[0.78rem] font-medium tabular-nums text-ink-soft">{time}</span>
        </p>
        {input && <p className="m-0 mt-0.5 break-words font-mono text-[0.94rem] font-medium">{input}</p>}
        {reply?.text && (
          <p className="m-0 mt-0.5 whitespace-pre-line text-[0.98rem] font-semibold leading-relaxed">
            <Rich text={reply.text} />
          </p>
        )}
        {reply?.embed && <Embed e={reply.embed} />}
      </div>
    </motion.li>
  );
}

/** pup is typing: three dots bouncing in turn */
export function Typing() {
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="m-0 flex list-none items-center gap-3"
      aria-label="pup is typing"
    >
      <Avatar who="pup" />
      <span className="flex h-9 items-center gap-1.5 rounded-full border-[2.5px] border-line bg-paper-2 px-4">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="block size-2 rounded-full bg-ink"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
          />
        ))}
      </span>
    </motion.li>
  );
}
