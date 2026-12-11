import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Dialog } from "radix-ui";
import { DotsThreeOutlineIcon, HeartbeatIcon, LifebuoyIcon, MagnifyingGlassIcon, MoonIcon, PawPrintIcon, ScrollIcon, ShieldCheckIcon, SparkleIcon, SunIcon, XIcon, BoneIcon, BookOpenTextIcon, type Icon } from "@phosphor-icons/react";
import { MORE, NAV } from "@/components/shell/nav";
import { useConfig } from "@/lib/config";
import { usePalette } from "@/lib/palette";
import { usePrefs } from "@/lib/prefs";
import { useToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const MAIN = NAV.filter((n) => n.id === "home" || n.id === "commands" || n.id === "dashboard");

/** pages the sheet opens, so the "more" tab can light up while you are on one of them */
const IN_MORE = /^\/(docs|premium|status|help|changelog|tools)(\/|$)/;

const PILL = "absolute inset-x-1 inset-y-0.5 rounded-[20px] border-[3px] border-line bg-cherry shadow-[0_3px_0_var(--line)]";
const PILL_SPRING = { type: "spring", stiffness: 520, damping: 34 } as const;

function Tab({ to, label, icon: Ico, end }: { to: string; label: string; icon: Icon; end?: boolean }) {
  return (
    <li className="m-0 list-none">
      <NavLink to={to} end={end} className="relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-[22px] no-underline tiny:h-12">
        {({ isActive }) => (
          <>
            {isActive && <motion.span layoutId="dock-pill" className={PILL} transition={PILL_SPRING} />}
            <Ico size={24} weight={isActive ? "fill" : "bold"} className={cn("relative z-10", isActive ? "text-on-accent" : "text-ink")} />
            <span className={cn("relative z-10 text-[0.7rem] font-extrabold leading-none tiny:sr-only", isActive ? "text-on-accent" : "text-ink")}>{label}</span>
          </>
        )}
      </NavLink>
    </li>
  );
}

const TILE =
  "flex min-h-[5.25rem] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-[3px] border-line bg-paper px-1.5 py-2 text-center text-[0.86rem] font-extrabold leading-tight text-ink no-underline shadow-[0_3px_0_var(--line)] active:translate-y-0.5 active:shadow-none";

/** a page in the sheet: the icon on a tinted square, the name under it */
function Tile({ to, icon: Ico, children, onClick }: { to: string; icon: Icon; children: string; onClick: () => void }) {
  return (
    <Link to={to} className={TILE} onClick={onClick}>
      <span className="grid size-9 place-items-center rounded-xl border-[2.5px] border-line bg-t-butter text-ink">
        <Ico size={20} weight="bold" />
      </span>
      {children}
    </Link>
  );
}

function SheetRow({ icon: Ico, children, onClick, to, href, pressed, compact }: { icon: Icon; children: React.ReactNode; onClick?: () => void; to?: string; href?: string; pressed?: boolean; compact?: boolean }) {
  const cls = cn("flex min-h-14 w-full cursor-pointer items-center rounded-2xl border-[3px] border-line bg-paper text-left font-extrabold no-underline shadow-[0_3px_0_var(--line)] active:translate-y-0.5 active:shadow-none", compact ? "gap-2.5 px-3 text-[0.98rem]" : "gap-3 px-4 text-[1.02rem]");
  const inner = (
    <>
      <span className="grid size-9 place-items-center rounded-xl border-[2.5px] border-line bg-t-butter text-ink">
        <Ico size={20} weight="bold" />
      </span>
      {children}
    </>
  );
  if (href) {
    // the support link is answered by the Worker, so it is a plain anchor and not a route
    return (
      <a href={href} className={cls} onClick={onClick}>
        {inner}
      </a>
    );
  }
  return to ? (
    <Link to={to} className={cls} onClick={onClick}>
      {inner}
    </Link>
  ) : (
    <button type="button" className={cls} onClick={onClick} aria-pressed={pressed}>
      {inner}
    </button>
  );
}

/** below 1024px the rail becomes a floating dock along the bottom, with the fetch button
 *  raised out of it, and a sheet for everything else */
export function Dock() {
  const { invite, support } = useConfig();
  const { toast } = useToast();
  const { pathname } = useLocation();
  const { setOpen: openPalette } = usePalette();
  const { theme, toggleTheme, wiggles, toggleWiggles } = usePrefs();
  const [more, setMore] = useState(false);
  const inMore = IN_MORE.test(pathname);
  const shut = () => setMore(false);

  const fetchBtn = (
    <span className="grid size-16 place-items-center rounded-full border-[3px] border-line bg-cherry text-on-accent tiny:size-12 shadow-[0_5px_0_var(--line)] transition-transform duration-200 ease-boing active:translate-y-1 active:shadow-[0_1px_0_var(--line)]">
      <PawPrintIcon size={30} weight="fill" />
    </span>
  );

  return (
    <>
      <nav
        aria-label="main"
        className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-[32px] p-1.5 shadow-[inset_0_2px_0_var(--glass-rim),0_5px_0_var(--line),0_22px_40px_-16px_var(--soft-shadow)] lg:hidden"
      >
        <ul className="m-0 grid list-none grid-cols-5 items-end p-0">
          {MAIN.slice(0, 2).map((n) => (
            <Tab key={n.id} to={n.to} label={n.label} icon={n.icon} end={n.id === "home"} />
          ))}
          <li className="m-0 flex list-none justify-center">
            {invite ? (
              <a href="/invite" aria-label="fetch pup, add it to your server" className="-mt-7 no-underline tiny:-mt-4">
                {fetchBtn}
              </a>
            ) : (
              <button
                type="button"
                aria-label="fetch pup (not out yet)"
                className="-mt-7 cursor-pointer border-0 bg-transparent p-0 tiny:-mt-4"
                onClick={() => toast("pup is still in the doghouse. the real button lands here the moment it is ready.", "paw")}
              >
                {fetchBtn}
              </button>
            )}
          </li>
          {MAIN.slice(2).map((n) => (
            <Tab key={n.id} to={n.to} label={n.label} icon={n.icon} />
          ))}
          <li className="m-0 list-none">
            <button
              type="button"
              onClick={() => setMore(true)}
              aria-haspopup="dialog"
              className="relative flex h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[22px] border-0 bg-transparent tiny:h-12"
            >
              {inMore && <motion.span layoutId="dock-pill" className={PILL} transition={PILL_SPRING} />}
              <DotsThreeOutlineIcon size={24} weight={inMore ? "fill" : "bold"} className={cn("relative z-10", inMore ? "text-on-accent" : "text-ink")} />
              <span className={cn("relative z-10 text-[0.7rem] font-extrabold leading-none tiny:sr-only", inMore ? "text-on-accent" : "text-ink")}>more</span>
            </button>
          </li>
        </ul>
      </nav>

      <Dialog.Root open={more} onOpenChange={setMore}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-[rgb(58_40_34/0.38)] backdrop-blur-[3px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 lg:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="sticker fixed inset-x-3 bottom-3 z-[61] mx-auto max-h-[calc(100dvh-1.5rem)] max-w-md overflow-y-auto rounded-[32px] p-4 pb-5 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:slide-out-to-bottom-12 data-[state=open]:slide-in-from-bottom-12 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 lg:hidden"
          >
            <div className="mb-3 flex items-center justify-between">
              <Dialog.Title className="m-0 font-display text-[1.7rem]">more</Dialog.Title>
              <Dialog.Close className="grid size-11 cursor-pointer place-items-center rounded-full border-[3px] border-line bg-paper shadow-[0_3px_0_var(--line)]" aria-label="close">
                <XIcon size={20} weight="bold" />
              </Dialog.Close>
            </div>
            <div className="grid gap-2.5">
              <div className="grid grid-cols-3 gap-2.5">
                <Tile to="/docs" icon={BookOpenTextIcon} onClick={shut}>docs</Tile>
                <Tile to="/premium" icon={BoneIcon} onClick={shut}>premium</Tile>
                <Tile to="/status" icon={HeartbeatIcon} onClick={shut}>status</Tile>
                {MORE.map((m) => (
                  <Tile key={m.to} to={m.to} icon={m.icon} onClick={shut}>
                    {m.label}
                  </Tile>
                ))}
              </div>
              <SheetRow icon={MagnifyingGlassIcon} onClick={() => { shut(); openPalette(true); }}>search</SheetRow>
              <div className="grid grid-cols-2 gap-2.5">
                <SheetRow compact icon={SparkleIcon} onClick={toggleWiggles} pressed={wiggles}>{wiggles ? "wiggles on" : "calm mode"}</SheetRow>
                <SheetRow compact icon={theme === "night" ? SunIcon : MoonIcon} onClick={toggleTheme}>{theme === "night" ? "day" : "night"}</SheetRow>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <SheetRow compact icon={ScrollIcon} to="/terms" onClick={shut}>terms</SheetRow>
                <SheetRow compact icon={ShieldCheckIcon} to="/privacy" onClick={shut}>privacy</SheetRow>
              </div>
              {support ? (
                <SheetRow icon={LifebuoyIcon} href="/support">support server</SheetRow>
              ) : (
                <SheetRow icon={LifebuoyIcon} onClick={() => toast("the support server is not open yet.", "paw")}>support (soon)</SheetRow>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
