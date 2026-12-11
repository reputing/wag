import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { Dialog } from "radix-ui";
import { DotsThreeOutlineIcon, HeartbeatIcon, LifebuoyIcon, MagnifyingGlassIcon, MoonIcon, PawPrintIcon, ScrollIcon, ShieldCheckIcon, SparkleIcon, SunIcon, XIcon, type Icon } from "@phosphor-icons/react";
import { NAV } from "@/components/shell/nav";
import { useConfig } from "@/lib/config";
import { usePalette } from "@/lib/palette";
import { usePrefs } from "@/lib/prefs";
import { useToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const MAIN = NAV.filter((n) => n.id === "home" || n.id === "commands" || n.id === "premium");

function Tab({ to, label, icon: Ico, end }: { to: string; label: string; icon: Icon; end?: boolean }) {
  return (
    <li className="m-0 list-none">
      <NavLink to={to} end={end} className="relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-[22px] no-underline tiny:h-12">
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                layoutId="dock-pill"
                className="absolute inset-x-1 inset-y-0.5 rounded-[20px] border-[3px] border-line bg-cherry shadow-[0_3px_0_var(--line)]"
                transition={{ type: "spring", stiffness: 520, damping: 34 }}
              />
            )}
            <Ico size={24} weight={isActive ? "fill" : "bold"} className={cn("relative z-10", isActive ? "text-on-accent" : "text-ink")} />
            <span className={cn("relative z-10 text-[0.7rem] font-extrabold leading-none tiny:sr-only", isActive ? "text-on-accent" : "text-ink")}>{label}</span>
          </>
        )}
      </NavLink>
    </li>
  );
}

function SheetRow({ icon: Ico, children, onClick, to, pressed }: { icon: Icon; children: React.ReactNode; onClick?: () => void; to?: string; pressed?: boolean }) {
  const cls = "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-2xl border-[3px] border-line bg-paper px-4 text-left text-[1.02rem] font-extrabold no-underline shadow-[0_3px_0_var(--line)] active:translate-y-0.5 active:shadow-none";
  const inner = (
    <>
      <span className="grid size-9 place-items-center rounded-xl border-[2.5px] border-line bg-t-butter text-ink">
        <Ico size={20} weight="bold" />
      </span>
      {children}
    </>
  );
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
  const { invite } = useConfig();
  const { toast } = useToast();
  const { setOpen: openPalette } = usePalette();
  const { theme, toggleTheme, wiggles, toggleWiggles } = usePrefs();
  const [more, setMore] = useState(false);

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
              className="flex h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[22px] border-0 bg-transparent tiny:h-12"
            >
              <DotsThreeOutlineIcon size={24} weight="bold" />
              <span className="text-[0.7rem] font-extrabold leading-none tiny:sr-only">more</span>
            </button>
          </li>
        </ul>
      </nav>

      <Dialog.Root open={more} onOpenChange={setMore}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-[rgb(58_40_34/0.38)] backdrop-blur-[3px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 lg:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="sticker fixed inset-x-3 bottom-3 z-[61] mx-auto max-w-md rounded-[32px] p-4 pb-5 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:slide-out-to-bottom-12 data-[state=open]:slide-in-from-bottom-12 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 lg:hidden"
          >
            <div className="mb-3 flex items-center justify-between">
              <Dialog.Title className="m-0 font-display text-[1.7rem]">more</Dialog.Title>
              <Dialog.Close className="grid size-11 cursor-pointer place-items-center rounded-full border-[3px] border-line bg-paper shadow-[0_3px_0_var(--line)]" aria-label="close">
                <XIcon size={20} weight="bold" />
              </Dialog.Close>
            </div>
            <div className="grid gap-2.5">
              <SheetRow icon={MagnifyingGlassIcon} onClick={() => { setMore(false); openPalette(true); }}>search commands</SheetRow>
              <SheetRow icon={HeartbeatIcon} to="/status" onClick={() => setMore(false)}>status</SheetRow>
              <SheetRow icon={SparkleIcon} onClick={toggleWiggles} pressed={wiggles}>{wiggles ? "wiggles are on" : "calm mode is on"}</SheetRow>
              <SheetRow icon={theme === "night" ? SunIcon : MoonIcon} onClick={toggleTheme}>{theme === "night" ? "switch to day" : "switch to night"}</SheetRow>
              <div className="grid grid-cols-2 gap-2.5">
                <SheetRow icon={ScrollIcon} to="/terms" onClick={() => setMore(false)}>terms</SheetRow>
                <SheetRow icon={ShieldCheckIcon} to="/privacy" onClick={() => setMore(false)}>privacy</SheetRow>
              </div>
              <SheetRow icon={LifebuoyIcon} onClick={() => toast("the support server is not open yet.", "paw")}>support (soon)</SheetRow>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
