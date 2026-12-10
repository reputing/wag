import { cn } from "@/lib/utils";
import { inkRing } from "@/lib/outline";

const ROUND = inkRing();

/** "wag" in the display face. The letters wag in a wave when you point at them.
 *  `round` swaps the ink outline for one with round corners, which big sizes need. */
export function Wordmark({ className, style, round = false }: { className?: string; style?: React.CSSProperties; round?: boolean }) {
  return (
    <span
      role="img"
      aria-label="wag"
      className={cn("wordmark inline-flex", className)}
      style={round ? { WebkitTextStroke: 0, textShadow: ROUND, ...style } : style}
    >
      {"wag".split("").map((ch, i) => (
        <span key={i} aria-hidden className="wm-letter" style={{ ["--i" as string]: i }}>
          {ch}
        </span>
      ))}
    </span>
  );
}
