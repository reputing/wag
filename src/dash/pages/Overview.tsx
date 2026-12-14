import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightIcon,
  CheckIcon,
  GavelIcon,
  ListChecksIcon,
  PulseIcon,
  ShieldWarningIcon,
  SquaresFourIcon,
  UserMinusIcon,
  UserPlusIcon,
} from "@phosphor-icons/react";
import { Reveal } from "@/components/ui/Reveal";
import { Rich } from "@/components/ui/Rich";
import { Switch } from "@/components/ui/Switch";
import { PageHeader, useDashTitle } from "@/dash/DashShell";
import { Ring } from "@/dash/kit/charts";
import { Health } from "@/dash/kit/health";
import { Chip, Panel } from "@/dash/kit/layout";
import { toyPath, dashPath } from "@/dash/nav";
import { ago, nf } from "@/dash/format";
import { useCases, useDash, useGuild, useSettings } from "@/dash/store";
import { MODULES } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import { Glyph } from "@/components/ui/Glyph";
import { cn } from "@/lib/utils";

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="sticker flex h-full flex-col p-4 sm:p-5" style={{ borderRadius: 26 }}>
      <p className="label m-0">{label}</p>
      <p className="m-0 mt-1 font-display text-[clamp(1.9rem,3.4vw,2.5rem)] leading-none tabular-nums">{value}</p>
      <p className="m-0 mt-1.5 text-[0.86rem] font-bold text-ink-soft">{sub}</p>
    </div>
  );
}

const CASE_ICON = { warn: ShieldWarningIcon, timeout: ShieldWarningIcon, kick: UserMinusIcon, ban: GavelIcon, unban: UserPlusIcon } as const;

export default function Overview() {
  const g = useGuild();
  const d = useDash();
  const s = useSettings();
  useDashTitle(g.name);
  const { cases, loading } = useCases(g.id);
  const recent = useMemo(() => (cases ?? []).slice(0, 8), [cases]);

  const on = MODULES.filter((m) => s.modules[m.id].enabled).length;
  const steps = [
    { id: "modlog", label: "pick a mod log channel", done: s.modules.guard.enabled && !!s.modules.guard.values.modlog, to: toyPath(g.id, "guard") },
    { id: "security", label: "turn on anti nuke or anti raid", done: s.modules.watch.enabled && (s.modules.watch.values.nuke === true || s.modules.watch.values.raid === true), to: toyPath(g.id, "watch") },
    { id: "logs", label: "choose where logs go", done: s.modules.trail.enabled && Object.values((s.modules.trail.values.events as Record<string, string>) ?? {}).some(Boolean), to: toyPath(g.id, "trail") },
    { id: "welcome", label: "greet new members", done: s.modules.welcome.enabled && s.modules.welcome.values.send === true && !!s.modules.welcome.values.wchannel, to: toyPath(g.id, "welcome") },
    { id: "roles", label: "hand out a starter role", done: s.modules.roles.enabled && ((s.modules.roles.values.autoroles as string[]) ?? []).length > 0, to: toyPath(g.id, "roles") },
    { id: "tickets", label: "open a support door", done: s.modules.tickets.enabled && !!s.modules.tickets.values.pchannel, to: toyPath(g.id, "tickets") },
  ];
  const done = steps.filter((x) => x.done).length;

  return (
    <>
      <PageHeader
        icon={SquaresFourIcon}
        tint={g.tint}
        title={g.name}
        sub={
          <>
            {nf.format(g.members)} members, {nf.format(g.online)} online.
          </>
        }
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Link to={dashPath(g.id, "settings")} className="btn btn-sm" aria-label="change the command prefix in settings">
              prefix <code className="font-mono">{typeof s.general.prefix === "string" ? s.general.prefix : ","}</code>
            </Link>
            <Chip tone={g.plus ? "sun" : "paper"}>{g.plus ? "pup+" : "free plan"}</Chip>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="members" value={nf.format(g.members)} sub="in the server" />
        <Stat label="online" value={nf.format(g.online)} sub="right now" />
        <Stat label="toys on" value={`${on}`} sub={`of ${MODULES.length}`} />
        <Stat label="cases" value={cases ? nf.format(cases.length) : "..."} sub="latest 100" />
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-3">
        <Reveal delay={0.05}>
          <Panel icon={ListChecksIcon} tint="mint" title="getting set up" hint={done === steps.length ? "all done. nice." : `${done} of ${steps.length} done`} className="h-full">
            <div className="mb-3 mt-1 flex items-center gap-4">
              <Ring value={done / steps.length} label={`${done} of ${steps.length} setup steps done`}>
                <span className="font-display text-[1.5rem] leading-none tabular-nums">{done}<span className="text-[1rem] text-ink-soft">/{steps.length}</span></span>
              </Ring>
              <p className="m-0 text-[0.95rem] font-medium leading-snug text-ink-soft">each step turns green as soon as you set it, saved or not.</p>
            </div>
            <ul className="m-0 grid list-none gap-1 p-0">
              {steps.map((x) => (
                <li key={x.id} className="m-0">
                  <Link to={x.to} className="flex min-h-11 items-center gap-3 rounded-2xl px-2 text-[0.98rem] font-bold text-ink no-underline hover:bg-paper-2">
                    <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border-[2.5px] border-line", x.done ? "bg-grass text-on-accent" : "bg-paper")}>{x.done && <CheckIcon size={13} weight="bold" />}</span>
                    <span className={cn("min-w-0 flex-1", x.done && "text-ink-soft line-through decoration-2")}>{x.label}</span>
                    {!x.done && <ArrowRightIcon size={15} weight="bold" className="shrink-0" />}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </Reveal>

        <Reveal className="lg:col-span-2">
          <Panel
            icon={SquaresFourIcon}
            tint="butter"
            title="your toys"
            hint={`${on} of ${MODULES.length} switched on`}
            right={
              <Link to={dashPath(g.id, "toys")} className="btn btn-sm">
                all toys
              </Link>
            }
            className="h-full"
          >
            <ul className="m-0 mt-2 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2">
              {MODULES.map((m) => {
                const enabled = s.modules[m.id].enabled;
                return (
                  <li key={m.id} className="m-0 flex items-center gap-3 rounded-2xl border-[3px] border-line bg-paper-2 p-2.5 pr-3">
                    <Link to={toyPath(g.id, m.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-ink no-underline">
                      <Glyph icon={MODULE_ICON[m.id]} tint={m.tint} size={42} tilt={-3} weight="fill" className="!shadow-[0_2px_0_var(--line)]" />
                      <span className="min-w-0 truncate text-[1rem] font-extrabold leading-tight">{m.name}</span>
                    </Link>
                    <Switch checked={enabled} onCheckedChange={(v) => d.setEnabled(g.id, m.id, v)} aria-label={`${m.name} is ${enabled ? "on" : "off"}`} />
                  </li>
                );
              })}
            </ul>
          </Panel>
        </Reveal>

        <Reveal delay={0.05}>
          <Panel icon={PulseIcon} tint="peach" title="what just happened" hint="the latest cases" className="h-full">
            {recent.length === 0 ? (
              <p className="m-0 mt-2 text-[0.98rem] font-medium text-ink-soft">{loading ? "fetching..." : "nothing yet. warnings, timeouts, kicks and bans show up here."}</p>
            ) : (
              <ul className="m-0 mt-1 grid list-none gap-0.5 p-0">
                {recent.map((a) => (
                  <li key={a.n} className="m-0 flex items-start gap-3 py-2">
                    <Glyph icon={CASE_ICON[a.kind]} tint="pink" size={32} tilt={0} className="!shadow-none" />
                    <p className="m-0 min-w-0 flex-1 text-[0.94rem] font-semibold leading-snug">
                      <Rich text={`**${a.member.name}** ${a.kind === "warn" ? "was warned" : a.kind === "timeout" ? "was timed out" : a.kind === "kick" ? "was kicked" : a.kind === "ban" ? "was banned" : "was unbanned"} by **${a.mod.name}**`} />
                    </p>
                    <span className="shrink-0 pt-0.5 text-[0.78rem] font-bold tabular-nums text-ink-soft">{ago(a.ago)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </Reveal>

        <Reveal className="lg:col-span-3">
          <Panel icon={ShieldWarningIcon} tint="sky" title="can pup do its job?" hint="a look at pup’s permissions in this server">
            <div className="mt-2">
              <Health />
            </div>
          </Panel>
        </Reveal>
      </div>
    </>
  );
}
