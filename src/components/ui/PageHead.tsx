import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { useCalm } from "@/lib/prefs";
import { cn } from "@/lib/utils";

/** the top of every inner page: the title, word by word, then a line under it */
export function PageHead({ title, children, className }: { title: string; children?: ReactNode; className?: string }) {
  const reduce = useCalm();
  return (
    <header className={cn("wrap pb-12 pt-28 text-center [--w:60rem] lg:pt-20", className)}>
      <h1 className="m-0 text-[clamp(2.7rem,6.6vw,5rem)]">
        {title.split(" ").map((word, i) => (
          <motion.span
            key={`${word}-${i}`}
            className="mr-[0.26em] inline-block last:mr-0"
            initial={reduce ? false : { y: 36, opacity: 0, rotate: i % 2 ? 3 : -3 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.05 + i * 0.07 }}
          >
            {word}
          </motion.span>
        ))}
      </h1>
      {children && <div className="mx-auto mt-5 max-w-[37rem] text-[1.15rem] text-ink-soft">{children}</div>}
    </header>
  );
}
