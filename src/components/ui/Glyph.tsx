import type { Icon } from "@phosphor-icons/react";
import type { Tint } from "@/data/types";
import { cn } from "@/lib/utils";

/** an icon on a sticker: tinted, outlined, a little crooked, like it was stuck on by hand */
export function Glyph({
  icon: IconCmp,
  tint = "pink",
  size = 56,
  tilt = -4,
  weight = "bold",
  className,
}: {
  icon: Icon;
  tint?: Tint | "cherry" | "sun" | "paper";
  size?: number;
  tilt?: number;
  weight?: "bold" | "fill" | "duotone";
  className?: string;
}) {
  const bg = tint === "cherry" ? "var(--cherry)" : tint === "sun" ? "var(--sun)" : tint === "paper" ? "var(--paper)" : `var(--t-${tint})`;
  return (
    <span
      aria-hidden
      className={cn("inline-grid shrink-0 place-items-center border-[3px] border-line text-on-accent", className)}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        background: bg,
        boxShadow: "0 4px 0 var(--line)",
        transform: `rotate(${tilt}deg)`,
        color: tint === "paper" ? "var(--ink)" : "var(--on-accent)",
      }}
    >
      <IconCmp size={Math.round(size * 0.52)} weight={weight} />
    </span>
  );
}
