import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Small charts drawn by hand. They use the page's own colours and outlines, so they sit in a sticker
 * like everything else, and they read as sample data because everything the dashboard shows right now is.
 */

/** a smooth line through the points: each segment is a curve that leans toward its neighbours */
function smooth(pts: readonly (readonly [number, number])[]): string {
  if (pts.length < 2) return "";
  const first = pts[0]!;
  let d = `M ${first[0]} ${first[1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const t = 0.18;
    d += ` C ${p1[0] + (p2[0] - p0[0]) * t} ${p1[1] + (p2[1] - p0[1]) * t}, ${p2[0] - (p3[0] - p1[0]) * t} ${p2[1] - (p3[1] - p1[1]) * t}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

export function Spark({ data, color = "var(--cherry)", className, label }: { data: readonly number[]; color?: string; className?: string; label: string }) {
  const id = useId();
  const w = 120;
  const h = 44;
  const pad = 5;
  const lo = Math.min(...data);
  const hi = Math.max(...data);
  const span = hi - lo || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - pad - ((v - lo) / span) * (h - pad * 2)] as const);
  const line = smooth(pts);
  const last = pts[pts.length - 1] ?? [w, h / 2];
  return (
    <div className={cn("relative", className)} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="block h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.38" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L ${w} ${h} L 0 ${h} Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke="var(--line)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span aria-hidden className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-line" style={{ left: `${(last[0] / w) * 100}%`, top: `${(last[1] / h) * 100}%`, background: color }} />
    </div>
  );
}

/** upright bars, the newest on the right, each outlined in ink */
export function Bars({ data, labels, color = "var(--cherry)", className, label }: { data: readonly number[]; labels?: readonly string[]; color?: string; className?: string; label: string }) {
  const hi = Math.max(...data, 1);
  return (
    <div className={cn("flex h-full min-h-32 items-end gap-1.5 sm:gap-2", className)} role="img" aria-label={label}>
      {data.map((v, i) => (
        <div key={i} className="group flex h-full min-w-0 flex-1 flex-col justify-end gap-1.5" title={`${labels?.[i] ?? `day ${i + 1}`}: ${v.toLocaleString("en-US")}`}>
          <div
            className="min-h-1.5 w-full rounded-t-lg border-[2.5px] border-b-0 border-line transition-transform duration-200 ease-boing group-hover:-translate-y-1"
            style={{ height: `${Math.max(4, (v / hi) * 100)}%`, background: i === data.length - 1 ? color : "color-mix(in oklab, var(--cherry) 38%, var(--paper))" }}
          />
          {labels && <span className="truncate text-center text-[0.72rem] font-bold text-ink-soft">{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
}

/** a progress ring with something in the middle */
export function Ring({ value, size = 92, stroke = 11, children, label }: { value: number; size?: number; stroke?: number; children?: ReactNode; label: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--paper-2)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeOpacity="0.14" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--cherry)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: "stroke-dashoffset .7s cubic-bezier(.34,1.56,.64,1)" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** a thin bar with a number, for xp and limits */
export function Meter({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-4 overflow-hidden rounded-full border-[2.5px] border-line bg-paper", className)} role="presentation">
      <div className="h-full rounded-full bg-cherry transition-[width] duration-700 ease-boing" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, borderRight: value > 0 ? "2.5px solid var(--line)" : "0" }} />
    </div>
  );
}
