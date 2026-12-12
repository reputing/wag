import type { ReactNode } from "react";
import { PawPrintIcon } from "@phosphor-icons/react";
import { mascot, type MascotSlot } from "@/lib/mascot";
import { cn } from "@/lib/utils";

/** Shows the art for a slot when there is some (see src/assets/mascot/README.md),
 *  and the fallback when there is not. */
export function Mascot({ slot, className, fallback, alt = "" }: { slot: MascotSlot; className?: string; fallback?: ReactNode; alt?: string }) {
  const src = mascot(slot);
  if (!src) return <>{fallback ?? null}</>;
  return <img src={src} alt={alt} className={className} draggable={false} decoding="async" />;
}

/** true when the owner has dropped in art for a slot */
export function hasMascot(slot: MascotSlot): boolean {
  return mascot(slot) !== undefined;
}

/** pup's little mark: the logo art if there is some, a paw on a cherry sticker if not */
export function BrandMark({ size = 44, className, bare = false }: { size?: number; className?: string; bare?: boolean }) {
  const src = mascot("logo");
  if (src) {
    // a round photo; inside a badge of the caller's own it fills the badge, on its own it gets an ink outline
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className={cn("shrink-0 rounded-full object-cover", !bare && "border-[3px] border-line shadow-[0_3px_0_var(--line)]", className)}
        draggable={false}
      />
    );
  }
  // inside a badge of the caller's own: just the paw, no second sticker
  if (bare) return <PawPrintIcon aria-hidden size={size} weight="fill" className={cn("shrink-0", className)} />;
  return (
    <span
      aria-hidden
      className={cn("inline-grid shrink-0 place-items-center border-[3px] border-line bg-cherry text-on-accent", className)}
      style={{ width: size, height: size, borderRadius: size * 0.36, boxShadow: "0 3px 0 var(--line)" }}
    >
      <PawPrintIcon size={Math.round(size * 0.58)} weight="fill" />
    </span>
  );
}
