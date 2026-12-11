import { createContext, useContext, useId, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { LockSimpleIcon, type Icon } from "@phosphor-icons/react";
import { Glyph } from "@/components/ui/Glyph";
import type { Tint } from "@/data/types";
import { useOptionalGuild } from "@/dash/store";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------- small pieces */

export function PlusChip({ className }: { className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full border-2 border-line bg-sun px-2 py-px text-[0.72rem] font-extrabold leading-snug text-on-accent", className)}>pup+</span>;
}

export function Chip({ tone = "paper", children, className }: { tone?: Tint | "paper" | "cherry" | "sun"; children: ReactNode; className?: string }) {
  const bg = tone === "paper" ? "var(--paper)" : tone === "cherry" ? "var(--cherry)" : tone === "sun" ? "var(--sun)" : `var(--t-${tone})`;
  const fg = tone === "paper" || (tone !== "cherry" && tone !== "sun") ? "var(--ink)" : "var(--on-accent)";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border-[2.5px] border-line px-2.5 py-0.5 text-[0.8rem] font-extrabold leading-snug", className)} style={{ background: bg, color: fg }}>
      {children}
    </span>
  );
}

export { Callout } from "@/components/ui/Callout";

export function Empty({ icon: Ico, title, children }: { icon: Icon; title: string; children?: ReactNode }) {
  return (
    <div className="grid place-items-center gap-2 rounded-2xl border-[3px] border-dotted border-line/40 px-4 py-9 text-center">
      <Glyph icon={Ico} tint="butter" size={52} />
      <p className="m-0 mt-1 font-display text-[1.25rem]">{title}</p>
      {children && <p className="m-0 max-w-sm text-[0.98rem] text-ink-soft">{children}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------------------- card and rows */

export function Panel({
  icon,
  tint = "pink",
  title,
  hint,
  right,
  plus,
  children,
  className,
  id,
  flush,
}: {
  icon?: Icon;
  tint?: Tint;
  title: ReactNode;
  hint?: ReactNode;
  right?: ReactNode;
  plus?: boolean;
  children?: ReactNode;
  className?: string;
  id?: string;
  /** no padding around the body, for tables and lists that run edge to edge */
  flush?: boolean;
}) {
  return (
    <section id={id} className={cn("sticker flex scroll-mt-24 flex-col p-5 sm:p-7", className)} style={{ borderRadius: 30 }}>
      {/* a control on the right drops under the title when the card is too narrow for both, instead of pushing the card wider than the screen */}
      <header className="flex flex-wrap items-start gap-x-3.5 gap-y-3">
        {icon && <Glyph icon={icon} tint={tint} size={48} tilt={-3} weight="fill" className="!shadow-[0_3px_0_var(--line)]" />}
        <div className="min-w-0 flex-1 basis-44 pt-0.5">
          <h2 className="m-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[1.4rem] leading-tight">
            {title}
            {plus && <PlusChip />}
          </h2>
          {hint && <p className="m-0 mt-1 text-[0.98rem] text-ink-soft">{hint}</p>}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </header>
      {children && <div className={cn("min-h-0 flex-1", flush ? "-mx-5 mt-4 sm:-mx-7" : "mt-3")}>{children}</div>}
    </section>
  );
}

/** the label and hint ids a control inside a row should point at */
interface RowCtx {
  labelId: string;
  hintId: string;
  disabled: boolean;
}
const Ctx = createContext<RowCtx>({ labelId: "", hintId: "", disabled: false });
export const useRow = (): RowCtx => useContext(Ctx);

type Layout = "inline" | "side" | "stack";

export function Row({
  label,
  hint,
  layout = "side",
  plus,
  locked,
  dim,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  layout?: Layout;
  plus?: boolean;
  /** the server does not have pup+ */
  locked?: boolean;
  /** a switch above it is off */
  dim?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  const guild = useOptionalGuild();
  const labelId = `${id}-l`;
  const hintId = `${id}-h`;
  const off = !!locked || !!dim;
  const text = (
    <div className="min-w-0">
      <p id={labelId} className="m-0 flex flex-wrap items-center gap-x-2 text-[1.02rem] font-extrabold leading-snug">
        {label}
        {plus && <PlusChip />}
      </p>
      {hint && (
        <p id={hintId} className="m-0 mt-0.5 text-[0.92rem] font-medium leading-snug text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
  return (
    <Ctx.Provider value={{ labelId, hintId, disabled: off }}>
      <div className={cn("border-t-[3px] border-dotted border-line/20 py-4 first:border-t-0 first:pt-2", className)}>
        <div
          className={cn(
            layout === "inline" && "flex items-center justify-between gap-4",
            layout === "side" && "grid gap-2.5 md:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] md:items-center md:gap-6",
            layout === "stack" && "grid gap-3",
          )}
        >
          {/* only the control fades when it is not available: the words next to it stay at full contrast, because they still have to be read */}
          {text}
          <div className={cn("transition-opacity duration-200", off && "opacity-55", layout === "inline" && "shrink-0", layout !== "inline" && "min-w-0")} {...(off ? { "aria-disabled": true } : {})} {...(locked ? { inert: true } : {})}>
            {children}
          </div>
        </div>
        {locked && (
          <p className="m-0 mt-2 flex items-center gap-2 text-[0.9rem] font-bold text-ink-soft">
            <LockSimpleIcon size={16} weight="bold" />
            this one is part of pup+.
            <Link to={guild ? `/dashboard/${guild.id}/plan` : "/premium"} className="font-extrabold text-ink underline decoration-[2.5px] underline-offset-4">
              see what it adds
            </Link>
          </p>
        )}
      </div>
    </Ctx.Provider>
  );
}
