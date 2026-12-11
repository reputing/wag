import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { MagnifyingGlassIcon, MoonIcon, PawPrintIcon, SidebarSimpleIcon, SparkleIcon, SunIcon, type Icon } from "@phosphor-icons/react";
import { BrandMark } from "@/components/Mascot";
import { Flyout, FLY_WIDTH } from "@/components/shell/Flyouts";
import { NAV, isMac, type NavId } from "@/components/shell/nav";
import { useConfig } from "@/lib/config";
import { usePalette } from "@/lib/palette";
import { usePrefs } from "@/lib/prefs";
import { store } from "@/lib/storage";
import { useToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const W_SHUT = 76;
const W_OPEN = 244;

/** how big an icon gets when the pointer is near it, like a dock */
function useDockScale(mouseY: MotionValue<number>, ref: RefObject<HTMLElement | null>, on: boolean): MotionValue<number> {
  const dist = useTransform(mouseY, (y) => {
    const el = ref.current;
    if (!el) return 9999;
    const r = el.getBoundingClientRect();
    return y - (r.top + r.height / 2);
  });
  const raw = useTransform(dist, [-120, -56, 0, 56, 120], on ? [1, 1.08, 1.26, 1.08, 1] : [1, 1, 1, 1, 1]);
  return useSpring(raw, { mass: 0.1, stiffness: 260, damping: 15 });
}

const ROW = "rail-row group relative flex h-14 w-full items-center rounded-[22px] pl-[7px] pr-3 text-left no-underline rail-snug:h-12 rail-tight:h-[42px] rail-squeezed:h-9";
const LABEL = "relative z-10 ml-3 min-w-0 flex-1 truncate whitespace-nowrap text-[1.02rem] font-extrabold";

function RowLabel({ open, i, children }: { open: boolean; i: number; children: ReactNode }) {
  return (
    <span
      className={LABEL}
      style={{
        opacity: open ? 1 : 0,
        transform: open ? "none" : "translateX(-8px)",
        transition: `opacity .18s ease ${open ? 60 + i * 28 : 0}ms, transform .26s var(--ease-boing) ${open ? 60 + i * 28 : 0}ms`,
      }}
    >
      {children}
    </span>
  );
}

function Bubble({ scale, children, tone }: { scale: MotionValue<number>; children: ReactNode; tone?: "cherry" }) {
  return (
    <motion.span
      style={{ scale }}
      className={cn(
        "relative z-10 grid size-11 shrink-0 place-items-center rounded-2xl transition-colors duration-200 rail-tight:size-9 rail-squeezed:size-8",
        tone === "cherry" ? "border-[3px] border-line bg-cherry text-on-accent shadow-[0_3px_0_var(--line)]" : "group-hover:bg-paper/70",
      )}
    >
      {children}
    </motion.span>
  );
}

interface RowProps {
  mouseY: MotionValue<number>;
  open: boolean;
  index: number;
  dock: boolean;
}

function NavRow({
  item,
  mouseY,
  open,
  index,
  dock,
  onHover,
  onLeave,
}: RowProps & { item: (typeof NAV)[number]; onHover: (id: NavId, el: HTMLElement) => void; onLeave: () => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const scale = useDockScale(mouseY, ref, dock);
  const Ico = item.icon;
  return (
    <li
      ref={ref}
      className="m-0 list-none"
      onPointerEnter={(e) => e.pointerType === "mouse" && ref.current && onHover(item.id, ref.current)}
      onPointerLeave={onLeave}
      onFocus={(e) => e.target.matches(":focus-visible") && ref.current && onHover(item.id, ref.current)}
      onBlur={onLeave}
    >
      <NavLink to={item.to} end={item.id === "home"} className={ROW}>
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                layoutId="rail-pill"
                className="absolute inset-0 rounded-[22px] border-[3px] border-line bg-cherry shadow-[0_3px_0_var(--line)]"
                transition={{ type: "spring", stiffness: 520, damping: 34 }}
              />
            )}
            <Bubble scale={scale}>
              <Ico size={24} weight={isActive ? "fill" : "bold"} className={cn(isActive ? "text-on-accent" : "text-ink")} />
            </Bubble>
            <RowLabel open={open} i={index}>
              <span className={cn(isActive ? "text-on-accent" : "text-ink")}>{item.label}</span>
            </RowLabel>
          </>
        )}
      </NavLink>
    </li>
  );
}

function ActionRow({
  icon: Ico,
  label,
  hint,
  onClick,
  pressed,
  mouseY,
  open,
  index,
  dock,
  fill,
}: RowProps & { icon: Icon; label: string; hint?: string; onClick: () => void; pressed?: boolean; fill?: boolean }) {
  const ref = useRef<HTMLLIElement>(null);
  const scale = useDockScale(mouseY, ref, dock);
  return (
    <li ref={ref} className="m-0 list-none">
      <button type="button" onClick={onClick} aria-pressed={pressed} className={cn(ROW, "cursor-pointer border-0 bg-transparent")}>
        <Bubble scale={scale}>
          <Ico size={24} weight={fill ? "fill" : "bold"} />
        </Bubble>
        <RowLabel open={open} i={index}>
          {label}
        </RowLabel>
        {hint && (
          <span
            aria-hidden
            className="kbd relative z-10 shrink-0 !text-[0.74rem]"
            style={{ opacity: open ? 1 : 0, transition: `opacity .2s ease ${open ? 160 : 0}ms` }}
          >
            {hint}
          </span>
        )}
      </button>
    </li>
  );
}

function CtaRow({ open, mouseY, dock, index }: RowProps) {
  const { invite } = useConfig();
  const { toast } = useToast();
  const ref = useRef<HTMLLIElement>(null);
  const scale = useDockScale(mouseY, ref, dock);
  const inner = (
    <>
      <Bubble scale={scale} tone="cherry">
        <PawPrintIcon size={24} weight="fill" />
      </Bubble>
      <RowLabel open={open} i={index}>
        fetch pup
      </RowLabel>
    </>
  );
  return (
    <li ref={ref} className="m-0 list-none">
      {invite ? (
        <a href="/invite" className={ROW} aria-label="fetch pup, add it to your server">
          {inner}
        </a>
      ) : (
        <button
          type="button"
          className={cn(ROW, "cursor-pointer border-0 bg-transparent")}
          onClick={() => toast("pup is still in the doghouse. the real button lands here the moment it is ready.", "paw")}
          aria-label="fetch pup (not out yet)"
        >
          {inner}
        </button>
      )}
    </li>
  );
}

export function Rail() {
  const { pathname } = useLocation();
  const { setOpen: openPalette } = usePalette();
  const { theme, toggleTheme, wiggles, toggleWiggles } = usePrefs();
  const reduce = useReducedMotion();
  const dock = wiggles && !reduce;

  const [hover, setHover] = useState(false);
  const [kbd, setKbd] = useState(false);
  const [pinned, setPinned] = useState(() => store.get("pup:rail") === "pinned");
  const open = hover || kbd || pinned;
  const openRef = useRef(open);
  openRef.current = open;

  const navRef = useRef<HTMLElement>(null);
  const hoverT = useRef(0);
  const flyT = useRef(0);
  const mouseY = useMotionValue(-9999);
  const [fly, setFly] = useState<{ id: NavId; centerY: number } | null>(null);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.4 });
  // a round linecap at length 0 still draws a dot, so the ring stays invisible until you move
  const ringOpacity = useTransform(progress, [0, 0.012], [0, 1]);

  // the rail opens a beat after the pointer arrives and shuts a beat after it leaves,
  // so a mouse passing over it on the way somewhere else does not make it flap
  const enter = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(hoverT.current);
    hoverT.current = window.setTimeout(() => setHover(true), 90);
  }, []);
  const leave = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(hoverT.current);
    hoverT.current = window.setTimeout(() => setHover(false), 260);
    mouseY.set(-9999);
  }, [mouseY]);

  const showFly = useCallback((id: NavId, el: HTMLElement) => {
    window.clearTimeout(flyT.current);
    flyT.current = window.setTimeout(() => {
      if (!openRef.current) return;
      const r = el.getBoundingClientRect();
      setFly({ id, centerY: r.top + r.height / 2 });
    }, 170);
  }, []);
  const hideFly = useCallback(() => {
    window.clearTimeout(flyT.current);
    flyT.current = window.setTimeout(() => setFly(null), 260);
  }, []);
  const keepFly = useCallback(() => window.clearTimeout(flyT.current), []);

  useEffect(() => {
    if (!open) setFly(null);
  }, [open]);
  useEffect(() => setFly(null), [pathname]);
  useEffect(
    () => () => {
      window.clearTimeout(hoverT.current);
      window.clearTimeout(flyT.current);
    },
    [],
  );

  const togglePin = () => {
    setPinned((p) => {
      store.set("pup:rail", p ? "free" : "pinned");
      return !p;
    });
  };

  const row = (index: number): RowProps => ({ mouseY, open, index, dock });
  const flyLeft = (navRef.current?.getBoundingClientRect().right ?? 16 + (open ? W_OPEN : W_SHUT)) - 6;

  return (
    <div className="pointer-events-none fixed inset-y-0 left-4 z-40 hidden items-center lg:flex">
      <motion.nav
        ref={navRef}
        aria-label="main"
        className="glass pointer-events-auto relative flex max-h-[calc(100dvh-2rem)] flex-col scrollbar-none overflow-y-auto overflow-x-hidden rounded-[38px] p-[6px] shadow-[inset_0_2px_0_var(--glass-rim),0_6px_0_var(--line),0_26px_44px_-18px_var(--soft-shadow)] scrollbar-none"
        initial={{ x: -120, opacity: 0, width: W_SHUT }}
        animate={{ x: 0, opacity: 1, width: open ? W_OPEN : W_SHUT }}
        transition={{
          x: { type: "spring", stiffness: 210, damping: 20, delay: 0.2 },
          opacity: { duration: 0.25, delay: 0.2 },
          width: { type: "spring", stiffness: 430, damping: 34 },
        }}
        onPointerEnter={enter}
        onPointerLeave={leave}
        onPointerMove={(e) => e.pointerType === "mouse" && mouseY.set(e.clientY)}
        onFocusCapture={(e) => e.target.matches(":focus-visible") && setKbd(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setKbd(false);
        }}
      >
        {/* the logo, ringed by how far down the page you are */}
        <Link to="/" aria-label="pup, back to the front page" className="relative flex h-[70px] w-full items-center rounded-[22px] no-underline rail-snug:h-[62px] rail-tight:h-[58px]">
          {/* 58px is the rail's whole inner width, so this sits on the same centre line as the rows below */}
          <span className="relative grid size-[58px] shrink-0 place-items-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 58 58" aria-hidden>
              <circle cx="29" cy="29" r="26.5" fill="none" stroke="var(--line)" strokeOpacity="0.14" strokeWidth="3" />
              <motion.circle cx="29" cy="29" r="26.5" fill="none" stroke="var(--cherry)" strokeWidth="3" strokeLinecap="round" style={{ pathLength: progress, opacity: ringOpacity }} />
            </svg>
            {/* what you see is the badge plus its 3px drop, so lift it by half the drop to sit dead centre in the ring */}
            <span className="grid size-11 -translate-y-[1.5px] place-items-center rounded-full border-[3px] border-line bg-paper shadow-[0_3px_0_var(--line)]">
              <BrandMark size={24} bare />
            </span>
          </span>
          <span
            className="ml-2 flex min-w-0 flex-col leading-none"
            style={{ opacity: open ? 1 : 0, transform: open ? "none" : "translateX(-8px)", transition: "opacity .2s ease .06s, transform .28s var(--ease-boing) .06s" }}
          >
            <span className="font-display text-[1.7rem] leading-[1] text-ink">pup</span>
            <span className="mt-1 text-[0.76rem] font-bold text-ink-soft">discord bot</span>
          </span>
        </Link>

        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {NAV.map((item, i) => (
            <NavRow key={item.id} item={item} {...row(i)} onHover={showFly} onLeave={hideFly} />
          ))}
        </ul>

        <div aria-hidden className="mx-2 my-1.5 border-t-[3px] border-dotted border-line/25" />

        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          <ActionRow {...row(NAV.length)} icon={MagnifyingGlassIcon} label="search" hint={isMac() ? "⌘K" : "ctrl K"} onClick={() => openPalette(true)} />
          <ActionRow {...row(NAV.length + 1)} icon={SparkleIcon} label={wiggles ? "wiggles on" : "calm mode"} onClick={toggleWiggles} pressed={wiggles} fill={wiggles} />
          <ActionRow {...row(NAV.length + 2)} icon={theme === "night" ? SunIcon : MoonIcon} label={theme === "night" ? "day mode" : "night mode"} onClick={toggleTheme} />
          <ActionRow {...row(NAV.length + 3)} icon={SidebarSimpleIcon} label={pinned ? "let it tuck" : "pin open"} onClick={togglePin} pressed={pinned} />
        </ul>

        <div aria-hidden className="mx-2 my-1.5 border-t-[3px] border-dotted border-line/25" />

        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          <CtaRow {...row(NAV.length + 4)} />
        </ul>
      </motion.nav>

      <AnimatePresence>
        {fly && open && (
          <Flyout key={fly.id} id={fly.id} centerY={fly.centerY} left={Math.max(flyLeft, 0)} onEnter={keepFly} onLeave={hideFly} />
        )}
      </AnimatePresence>
    </div>
  );
}

export { FLY_WIDTH };
