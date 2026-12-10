import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/** pops into place once, the first time it scrolls into view */
export function Reveal({
  children,
  delay = 0,
  tilt = 0,
  y = 28,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  tilt?: number;
  y?: number;
  className?: string;
  as?: "div" | "li" | "section" | "article";
}) {
  const M = motion[as];
  return (
    <M
      className={cn(className)}
      initial={{ opacity: 0, y, scale: 0.96, rotate: tilt }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ type: "spring", stiffness: 240, damping: 22, delay }}
    >
      {children}
    </M>
  );
}
