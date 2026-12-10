import Lenis from "lenis";

let lenis: Lenis | null = null;

/** smooth, inertial scrolling for wheels and trackpads. Phones keep their own scrolling,
 *  which is already smooth and already has momentum. */
export function startSmoothScroll(): () => void {
  const l = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    // the chat, the palette list and anything else that scrolls on its own keep doing so
    allowNestedScroll: true,
    // a dialog that locks the page (radix puts this on the body) leaves the page still
    prevent: () => document.body.hasAttribute("data-scroll-locked"),
    autoRaf: true,
  });
  lenis = l;
  return () => {
    l.destroy();
    if (lenis === l) lenis = null;
  };
}

export function scrollToY(y: number, opts: { immediate?: boolean } = {}): void {
  const immediate = opts.immediate ?? false;
  if (lenis) lenis.scrollTo(y, { immediate, duration: 1.15 });
  else window.scrollTo({ top: y, behavior: immediate ? "auto" : "smooth" });
}

export function scrollToElement(el: Element, offset = -24, opts: { immediate?: boolean } = {}): void {
  const y = el.getBoundingClientRect().top + window.scrollY + offset;
  scrollToY(Math.max(0, y), opts);
}
