import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { DiscordLogoIcon, PlusIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { ServerAvatar, useDashTitle } from "@/dash/DashShell";
import { Callout, Chip } from "@/dash/kit/layout";
import { dashPath } from "@/dash/nav";
import { GUILDS, nf } from "@/dash/sample";
import { useDash } from "@/dash/store";
import { useConfig } from "@/lib/config";
import { useToast } from "@/lib/toast";

const ROLE_LABEL = { owner: "owner", admin: "admin", manager: "manager" } as const;

export default function Picker() {
  useDashTitle("servers");
  const d = useDash();
  const { toast } = useToast();
  const { invite } = useConfig();

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} className="pb-7 pt-4 text-center sm:pt-8">
        <h1 className="m-0 text-[clamp(2.4rem,6vw,4.4rem)]">pick a server to look after.</h1>
        <p className="mx-auto mb-0 mt-4 max-w-[36rem] text-[1.12rem] text-ink-soft">every setting pup has, in one place, with a live look at what it will do. these are sample servers, so poke at anything.</p>
      </motion.div>

      <Callout tone="butter" className="mx-auto mb-8 max-w-3xl">
        <strong className="font-extrabold">this is a preview.</strong> the servers, members and numbers are made up, and what you change is saved in this browser only. the real thing switches on when pup launches.
      </Callout>

      <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {GUILDS.map((g, i) => (
          <motion.li
            key={g.id}
            initial={{ opacity: 0, y: 28, rotate: i % 2 ? 1.5 : -1.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 20, delay: 0.1 + i * 0.07 }}
            className="m-0"
          >
            <article className="sticker flex h-full flex-col gap-4 p-5 transition-transform duration-300 ease-boing hover:-translate-y-1 hover:rotate-[-0.6deg]" style={{ borderRadius: 30 }}>
              <div className="flex items-center gap-4">
                <ServerAvatar g={g} size={64} />
                <div className="min-w-0 flex-1">
                  <h2 className="m-0 truncate text-[1.45rem] leading-tight">{g.name}</h2>
                  <p className="m-0 mt-1 flex flex-wrap items-center gap-x-2.5 text-[0.9rem] font-bold text-ink-soft">
                    <span className="inline-flex items-center gap-1">
                      <UsersThreeIcon size={16} weight="bold" />
                      {nf.format(g.members)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full border-[1.5px] border-line bg-grass" />
                      {nf.format(g.online)} online
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone={g.pup ? "mint" : "paper"}>{g.pup ? "pup is here" : "pup is not here yet"}</Chip>
                <Chip tone="paper">{ROLE_LABEL[g.role]}</Chip>
                {g.plus && <Chip tone="sun">pup+</Chip>}
              </div>
              <div className="mt-auto pt-1">
                {g.pup ? (
                  <Link to={dashPath(g.id)} className="btn btn-cherry w-full">
                    manage {g.name.split(" ")[0]}
                  </Link>
                ) : invite ? (
                  <a href="/invite" className="btn btn-sky w-full">
                    <PlusIcon size={18} weight="bold" />
                    add pup
                  </a>
                ) : (
                  <Button tone="sky" className="w-full" onClick={() => toast("the invite opens when pup launches.", "paw")}>
                    <PlusIcon size={18} weight="bold" />
                    add pup
                  </Button>
                )}
              </div>
            </article>
          </motion.li>
        ))}
      </ul>

      <div className="mx-auto mt-10 grid max-w-3xl gap-4 rounded-[30px] border-[3px] border-dotted border-line/40 p-6 text-center sm:grid-cols-[1fr_auto] sm:items-center sm:text-left">
        <div>
          <p className="m-0 font-display text-[1.4rem]">your own servers show up here at launch</p>
          <p className="m-0 mt-1 text-[1rem] text-ink-soft">you will sign in with discord, and pup lists every server where you can manage things.</p>
        </div>
        <Button tone="sky" onClick={() => toast("sign in opens when pup launches.", "paw")}>
          <DiscordLogoIcon size={20} weight="fill" />
          sign in with discord
        </Button>
      </div>

      <p className="mt-6 text-center">
        <button
          type="button"
          onClick={() => {
            d.restoreSample();
            toast("sample data is back to how it started.", "paw");
          }}
          className="cursor-pointer border-0 bg-transparent p-2 text-[0.92rem] font-bold text-ink-soft underline underline-offset-4"
        >
          reset the sample data
        </button>
      </p>
    </>
  );
}
