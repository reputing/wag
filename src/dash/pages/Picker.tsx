import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { PlusIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { ServerAvatar, useDashTitle } from "@/dash/DashShell";
import { Chip } from "@/dash/kit/layout";
import { dashPath } from "@/dash/nav";
import { nf } from "@/dash/format";
import { useDash } from "@/dash/store";
import { useConfig } from "@/lib/config";

const ROLE_LABEL = { owner: "owner", admin: "admin", manager: "manager" } as const;

export default function Picker() {
  useDashTitle("servers");
  const d = useDash();
  const { invite } = useConfig();

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} className="pb-7 pt-4 text-center sm:pt-8">
        <h1 className="m-0 text-[clamp(2.4rem,6vw,4.4rem)]">pick a server to look after.</h1>
        <p className="mx-auto mb-0 mt-4 max-w-[36rem] text-[1.12rem] text-ink-soft">every setting pup has, in one place. only servers where you can manage things are listed.</p>
      </motion.div>

      <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {d.guilds.map((g, i) => (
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
                  {g.members > 0 && (
                    <p className="m-0 mt-1 flex flex-wrap items-center gap-x-2.5 text-[0.9rem] font-bold text-ink-soft">
                      <span className="inline-flex items-center gap-1">
                        <UsersThreeIcon size={16} weight="bold" />
                        {nf.format(g.members)}
                      </span>
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone={g.pup ? "mint" : "paper"}>{g.pup ? "pup is here" : "pup is not here yet"}</Chip>
                <Chip tone="paper">{ROLE_LABEL[g.role]}</Chip>
              </div>
              <div className="mt-auto pt-1">
                {g.pup ? (
                  <Link to={dashPath(g.id)} className="btn btn-cherry w-full">
                    manage {g.name.split(" ")[0]}
                  </Link>
                ) : (
                  <a href={invite ?? "/invite"} className="btn btn-sky w-full">
                    <PlusIcon size={18} weight="bold" />
                    add pup
                  </a>
                )}
              </div>
            </article>
          </motion.li>
        ))}
      </ul>

      {d.guilds.length === 0 && (
        <p className="mx-auto mt-6 max-w-xl text-center text-[1.05rem] font-bold text-ink-soft">no servers yet. you need Manage Server in a server to see it here.</p>
      )}

      <p className="mt-8 text-center">
        <button type="button" onClick={() => void d.signOut()} className="cursor-pointer border-0 bg-transparent p-2 text-[0.92rem] font-bold text-ink-soft underline underline-offset-4">
          sign out
        </button>
      </p>
    </>
  );
}
