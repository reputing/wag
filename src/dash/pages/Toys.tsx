import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ToolboxIcon } from "@phosphor-icons/react";
import { Glyph } from "@/components/ui/Glyph";
import { Switch } from "@/components/ui/Switch";
import { PageHeader, useDashTitle } from "@/dash/DashShell";
import { Segmented } from "@/dash/kit/controls";
import { Chip, Empty } from "@/dash/kit/layout";
import { toyPath } from "@/dash/nav";
import { useDash, useGuild, useSettings } from "@/dash/store";
import { commandsIn } from "@/data/commands";
import { MODULES } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import { cn } from "@/lib/utils";

type Show = "all" | "on" | "off";

export default function Toys() {
  const g = useGuild();
  const d = useDash();
  const s = useSettings();
  useDashTitle("toys");
  const [show, setShow] = useState<Show>("all");
  const on = MODULES.filter((m) => s.modules[m.id].enabled).length;
  const list = MODULES.filter((m) => (show === "all" ? true : show === "on" ? s.modules[m.id].enabled : !s.modules[m.id].enabled));

  return (
    <>
      <PageHeader
        icon={ToolboxIcon}
        tint="butter"
        title="all toys"
        sub="switch on the ones you want and leave the rest in the box. every toy has its own settings page."
        right={<Segmented<Show> label="which toys to show" value={show} onChange={setShow} options={[["all", `all ${MODULES.length}`], ["on", `on ${on}`], ["off", `off ${MODULES.length - on}`]]} />}
      />

      {list.length === 0 ? (
        <Empty icon={ToolboxIcon} title="nothing here.">
          {show === "on" ? "no toy is switched on yet. turn one on from the list." : "every toy is switched on."}
        </Empty>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((m, i) => {
            const enabled = s.modules[m.id].enabled;
            return (
              <motion.li key={m.id} layout="position" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24, delay: Math.min(i, 8) * 0.03 }} className="m-0">
                <article
                  className={cn("sticker flex h-full flex-col gap-3 p-5 transition-[background-color,transform] duration-300 ease-boing", !enabled && "hover:-translate-y-0.5")}
                  style={{ borderRadius: 28, background: `color-mix(in oklab, var(--t-${m.tint}) ${enabled ? 34 : 14}%, var(--paper))` }}
                >
                  <div className="flex items-start gap-3.5">
                    <Glyph icon={MODULE_ICON[m.id]} tint={m.tint} size={52} weight="fill" tilt={i % 2 ? 3 : -3} />
                    {/* the name is plain words now and the line under it says the rest, so there is no second label to repeat it */}
                    <div className="min-w-0 flex-1 self-center">
                      <h2 className="m-0 break-words text-[1.3rem] leading-tight">{m.name}</h2>
                    </div>
                    <Switch checked={enabled} onCheckedChange={(v) => d.setEnabled(g.id, m.id, v)} aria-label={`${m.name} is ${enabled ? "on" : "off"}`} />
                  </div>
                  <p className="m-0 text-[0.98rem] leading-snug text-ink-soft">{m.blurb}</p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                    <Chip tone="paper">{commandsIn(m.id).length} commands</Chip>
                    <Link to={toyPath(g.id, m.id)} className="btn btn-sm">
                      settings
                    </Link>
                  </div>
                </article>
              </motion.li>
            );
          })}
        </ul>
      )}
    </>
  );
}
