import type { ReactNode } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { useCalm } from "@/lib/prefs";
import { CheckIcon, MedalIcon } from "@phosphor-icons/react";
import { FetchButton } from "@/components/FetchButton";
import { ButtonLink } from "@/components/ui/Button";
import { priceLabel, type Plan } from "@/data/plans";
import { clamp } from "@/lib/utils";

/** one plan. It drops in when you reach it, leans into a fast scroll and settles back, and rises when you point at it. */
export function PlanCard({
  plan,
  side,
  delay,
  per = "monthly",
  action,
  heading: Heading = "h3",
}: {
  plan: Plan;
  side: 1 | -1;
  delay: number;
  per?: "monthly" | "yearly";
  action?: ReactNode;
  /** the plan name is a heading; pick the level that follows the one above it on the page */
  heading?: "h2" | "h3";
}) {
  const plus = plan.id === "plus";
  const price = priceLabel(plan, per);
  const reduce = useCalm();
  const rest = side * 0.9;

  const { scrollY } = useScroll();
  const speed = useVelocity(scrollY);
  const lean = useTransform(speed, (v) => rest + clamp(v * 0.0022, -5, 5));
  // loose on purpose: it overshoots and settles, the way something light does
  const tilt = useSpring(lean, { stiffness: 90, damping: 9, mass: 1 });
  const lift = useMotionValue(0);
  const rise = useSpring(lift, { stiffness: 260, damping: 16 });

  return (
    <motion.div
      className="mx-auto w-full max-w-[26rem]"
      initial={reduce ? false : { y: 80, opacity: 0 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ type: "spring", stiffness: 150, damping: 13, delay }}
    >
      <motion.article
        className="sticker relative w-full px-8 py-9 text-left"
        style={{
          borderRadius: 38,
          background: plus ? "color-mix(in oklab, var(--sun) var(--plus-mix), var(--paper))" : "var(--paper)",
          rotate: reduce ? rest : tilt,
          y: reduce ? 0 : rise,
        }}
        onPointerEnter={() => lift.set(-8)}
        onPointerLeave={() => lift.set(0)}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="label m-0">{plan.tag}</p>
          {plus && (
            <span aria-hidden className="-mb-2 -mt-2 grid size-11 -translate-y-1.5 rotate-[10deg] place-items-center rounded-full border-[3px] border-line bg-cherry text-on-accent shadow-[0_3px_0_var(--line)]">
              <MedalIcon size={22} weight="fill" />
            </span>
          )}
        </div>
        <Heading className="mt-1 text-[clamp(2.2rem,3.6vw,2.8rem)]">{plan.name}</Heading>
        <p className="mt-3 text-[1.06rem] text-ink-soft">{plan.blurb}</p>

        <ul className="m-0 mt-6 grid list-none gap-3 p-0">
          {plan.perks.map((perk) => (
            <li key={perk} className="m-0 flex items-start gap-3 text-[1rem] font-bold leading-snug">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 border-line bg-t-mint text-ink">
                <CheckIcon size={14} weight="bold" />
              </span>
              {perk}
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-5 gap-y-4">
          <p className="m-0 text-[1.05rem] font-bold">{plus ? (price ?? "price lands at launch") : "free, always"}</p>
          {action ?? (plus ? (
            <ButtonLink to="/premium" tone="sun">
              see pup+
            </ButtonLink>
          ) : (
            <FetchButton />
          ))}
        </div>
      </motion.article>
    </motion.div>
  );
}
