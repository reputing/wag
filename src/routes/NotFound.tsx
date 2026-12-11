import { motion } from "framer-motion";
import { useCalm } from "@/lib/prefs";
import { useLocation } from "react-router-dom";
import { Mascot } from "@/components/Mascot";
import { ButtonLink } from "@/components/ui/Button";
import { inkRing } from "@/lib/outline";
import { useTitle } from "@/lib/title";

const OUTLINE = inkRing();

export default function NotFound() {
  useTitle("not found", { noindex: true });
  const { pathname } = useLocation();
  const reduce = useCalm();

  return (
    <section className="wrap flex min-h-[78dvh] flex-col items-center justify-center pb-24 pt-28 text-center [--w:50rem]">
      <p aria-hidden className="wordmark m-0 flex pb-[0.16em] text-[clamp(7rem,30vw,17rem)] [--wm-fill:var(--cherry)]" style={{ WebkitTextStroke: 0, textShadow: OUTLINE }}>
        {"404".split("").map((ch, i) => (
          <motion.span
            key={i}
            // framer makes anything with whileTap keyboard-focusable; this row is aria-hidden decoration, so keep it out of the tab order
            tabIndex={-1}
            className="inline-block cursor-default"
            style={{ rotate: i === 1 ? 4 : -3, translate: i === 1 ? "0 -0.03em" : "0 0.02em", transformOrigin: "50% 85%" }}
            initial={reduce ? false : { y: "-120%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            whileHover={reduce ? undefined : { y: "-0.06em", scaleY: 1.06 }}
            whileTap={reduce ? undefined : { scaleY: 0.86, scaleX: 1.08 }}
            transition={{ type: "spring", stiffness: 260, damping: 11, delay: 0.1 + i * 0.12 }}
          >
            {ch}
          </motion.span>
        ))}
      </p>
      <h1 className="m-0 mt-3 text-[clamp(1.9rem,5vw,3.1rem)]">this page ran off with a stick.</h1>
      <p className="mb-0 mt-4 max-w-[30rem] text-[1.12rem] text-ink-soft">
        nothing lives at <code className="kbd break-all">{pathname}</code>. the link might be old, or a letter slipped. the good stuff is right here.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
        <ButtonLink to="/" tone="cherry" size="lg">
          back to the front page
        </ButtonLink>
        <ButtonLink to="/commands" size="lg">
          see the commands
        </ButtonLink>
      </div>
      <Mascot slot="peek" className="pointer-events-none mt-10 w-40 object-contain" />
    </section>
  );
}
