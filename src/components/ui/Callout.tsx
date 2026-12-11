import type { ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";
import type { Tint } from "@/data/types";
import { cn } from "@/lib/utils";

/** a short note in a sticker, for things worth reading that are not part of the main text */
export function Callout({ icon: Ico, children, tone = "butter", className }: { icon?: Icon; children: ReactNode; tone?: Tint; className?: string }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl border-[3px] border-line p-3.5 text-[0.98rem] font-bold leading-snug", className)} style={{ background: `color-mix(in oklab, var(--t-${tone}) 60%, var(--paper))` }}>
      {Ico && <Ico size={22} weight="bold" className="mt-0.5 shrink-0" />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
