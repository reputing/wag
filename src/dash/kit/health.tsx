import { Link } from "react-router-dom";
import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { useGuildData, type GuildData } from "@/dash/store";
import type { SampleGuild } from "@/dash/types";
import { cn } from "@/lib/utils";

export interface Check {
  id: string;
  label: string;
  ok: boolean;
  fix?: string;
}

/** what pup can actually do in this server, read from its own permissions */
export function checksFor(can: GuildData["botCan"]): Check[] {
  const fix = "turn this permission on for pup's role, and keep pup's role above the roles it looks after.";
  return [
    { id: "roles", label: "manage roles", ok: can.roles, fix },
    { id: "ban", label: "ban and kick members", ok: can.ban, fix },
    { id: "timeout", label: "time members out", ok: can.timeout, fix },
    { id: "audit", label: "view the audit log", ok: can.audit, fix },
    { id: "channels", label: "manage channels", ok: can.channels, fix },
    { id: "webhooks", label: "manage webhooks", ok: can.webhooks, fix },
    { id: "messages", label: "read and delete messages", ok: can.messages, fix },
  ];
}

export function Health({ compact }: { g?: SampleGuild; compact?: boolean }) {
  const checks = checksFor(useGuildData().botCan);
  const bad = checks.filter((c) => !c.ok);
  return (
    <div>
      <p className={cn("m-0 text-[1rem] font-extrabold", bad.length === 0 ? "text-ink" : "text-cherry-deep")}>{bad.length === 0 ? "pup can do everything it needs to." : bad.length === 1 ? "one thing to fix" : `${bad.length} things to fix`}</p>
      <ul className="m-0 mt-3 grid list-none gap-1 p-0">
        {(compact ? [...bad, ...checks.filter((c) => c.ok).slice(0, Math.max(0, 4 - bad.length))] : checks).map((c) => (
          <li key={c.id} className="m-0 flex items-start gap-3 rounded-xl py-1.5">
            {c.ok ? <CheckCircleIcon size={22} weight="fill" className="mt-px shrink-0 text-grass-deep" /> : <WarningCircleIcon size={22} weight="fill" className="mt-px shrink-0 text-cherry-deep" />}
            <div className="min-w-0">
              <p className="m-0 text-[0.98rem] font-extrabold leading-snug">{c.label}</p>
              {!c.ok && c.fix && (
                <p className="m-0 mt-0.5 text-[0.9rem] font-medium leading-snug text-ink-soft">
                  {c.fix}{" "}
                  <Link to="/docs/permissions" className="font-extrabold text-ink underline decoration-[2.5px] underline-offset-4">
                    how to fix it
                  </Link>
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
