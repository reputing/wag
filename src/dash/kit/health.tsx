import { Link } from "react-router-dom";
import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import type { SampleGuild } from "@/dash/types";
import { cn } from "@/lib/utils";

export interface Check {
  id: string;
  label: string;
  ok: boolean;
  fix?: string;
}

/** what pup would find if it looked at its own permissions in this server. Sample results, with two servers set up to have problems. */
export function checksFor(g: SampleGuild): Check[] {
  return [
    { id: "roles", label: "manage roles", ok: true },
    { id: "ban", label: "ban and kick members", ok: true },
    { id: "timeout", label: "time members out", ok: true },
    { id: "audit", label: "view the audit log", ok: true },
    {
      id: "channels",
      label: "manage channels",
      ok: g.id !== "late-night-club",
      fix: "pup’s role sits below @mods, so it cannot change channels they can see. drag pup higher in your server’s role list.",
    },
    {
      id: "webhooks",
      label: "manage webhooks",
      ok: g.id !== "pixel-pals",
      fix: "feed alerts and logs post through webhooks. turn this permission on for pup’s role.",
    },
    { id: "messages", label: "read and delete messages", ok: true },
  ];
}

export function Health({ g, compact }: { g: SampleGuild; compact?: boolean }) {
  const checks = checksFor(g);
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
      <p className="m-0 mt-3 text-[0.82rem] font-medium text-ink-soft">sample check. the real one reads pup’s actual permissions.</p>
    </div>
  );
}
