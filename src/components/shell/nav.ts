import { scrollToElement } from "@/lib/scroll";
import { BoneIcon, BookOpenTextIcon, BracketsCurlyIcon, HeartbeatIcon, HouseLineIcon, LifebuoyIcon, MegaphoneSimpleIcon, SlidersHorizontalIcon, TerminalWindowIcon, type Icon } from "@phosphor-icons/react";

export type NavId = "home" | "commands" | "docs" | "dashboard" | "premium" | "status";

export interface NavItem {
  id: NavId;
  to: string;
  label: string;
  icon: Icon;
}

export const NAV: readonly NavItem[] = [
  { id: "home", to: "/", label: "home", icon: HouseLineIcon },
  { id: "commands", to: "/commands", label: "commands", icon: TerminalWindowIcon },
  { id: "docs", to: "/docs", label: "docs", icon: BookOpenTextIcon },
  { id: "dashboard", to: "/dashboard", label: "dashboard", icon: SlidersHorizontalIcon },
  { id: "premium", to: "/premium", label: "premium", icon: BoneIcon },
  { id: "status", to: "/status", label: "status", icon: HeartbeatIcon },
] as const;

/** pages that are not in the rail but are still part of the site: the dock's more sheet, the footer and the palette list them */
export interface MoreItem {
  to: string;
  label: string;
  icon: Icon;
}

export const MORE: readonly MoreItem[] = [
  { to: "/help", label: "help", icon: LifebuoyIcon },
  { to: "/changelog", label: "what’s new", icon: MegaphoneSimpleIcon },
  { to: "/tools/embed", label: "embed builder", icon: BracketsCurlyIcon },
] as const;

/** the sections of the home page, in order. The rail's home flyout and the palette jump to these. */
export const HOME_SECTIONS: readonly { id: string; label: string }[] = [
  { id: "top", label: "hello" },
  { id: "try", label: "try it" },
  { id: "toys", label: "toy box" },
  { id: "walkies", label: "setup" },
  { id: "control", label: "dashboard" },
  { id: "treats", label: "treats" },
  { id: "faq", label: "questions" },
] as const;

/** scroll to a section of the home page */
export function jumpTo(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  scrollToElement(el, 0, { immediate: window.matchMedia("(prefers-reduced-motion: reduce)").matches });
  // keyboard users land where they jumped to
  el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}

export const isMac = (): boolean => typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
