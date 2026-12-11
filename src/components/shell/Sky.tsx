import { useMemo } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

/** a flat bottomed cloud with an ink outline */
function Cloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 224 112" className={className} aria-hidden>
      <path
        d="M38 100 C15 100 4 85 8 71 C12 57 28 53 41 57 C41 35 63 21 85 25 C97 8 130 6 144 27 C162 19 187 31 187 53 C207 53 221 69 215 85 C211 95 201 100 190 100 Z"
        fill="var(--cloud, #fff)"
        stroke="var(--line)"
        // a cloud is background, so its outline is softer than the stickers in front of it; a full ink line
        // drifting through a paragraph reads as a smudge on the words
        strokeOpacity="0.5"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M52 86 C46 86 42 82 43 77" fill="none" stroke="var(--line)" strokeOpacity="0.16" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** a small deterministic scatter, so the stars do not jump between renders */
function useStars(n: number) {
  return useMemo(() => {
    let s = 20261210;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff);
    return Array.from({ length: n }, () => ({ x: rnd() * 100, y: rnd() * 78, size: 2 + rnd() * 3.5, delay: rnd() * 4 }));
  }, [n]);
}

/** the sky behind every page: a gradient, comic halftone, drifting clouds, and stars at night */
export function Sky({ clouds = true }: { clouds?: boolean } = {}) {
  const { scrollY } = useScroll();
  const far = useTransform(scrollY, [0, 1600], [0, -170]);
  const near = useTransform(scrollY, [0, 1600], [0, -380]);
  const stars = useStars(46);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ background: "linear-gradient(180deg, var(--sky-1) 0%, var(--sky-2) 48%, var(--sky-3) 100%)" }}
    >
      <div className="grain absolute inset-0" />
      <div className="halftone absolute inset-x-0 top-0 h-[72%] opacity-70 [mask-image:linear-gradient(#000,transparent)]" />

      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: "var(--star-opacity)" }}>
        {stars.map((st, i) => (
          <span
            key={i}
            className="absolute animate-twinkle rounded-full bg-[#fff1d4]"
            style={{ left: `${st.x}%`, top: `${st.y}%`, width: st.size, height: st.size, animationDelay: `${st.delay}s` }}
          />
        ))}
      </div>

      {clouds && (
        <>
          <motion.div style={{ y: far }} className="absolute inset-0">
            {/* on a phone the headline spans the whole width, so the cloud is small and sits above it instead of behind it */}
            <div className="absolute left-[4%] top-[1.5%] w-32 animate-drift opacity-90 [animation-duration:120s] sm:top-[9%] sm:w-64">
              <Cloud />
            </div>
            <div className="absolute right-[3%] top-[56%] hidden w-44 animate-drift opacity-90 [animation-direction:alternate-reverse] [animation-duration:150s] sm:block sm:w-60">
              <Cloud />
            </div>
          </motion.div>
          <motion.div style={{ y: near }} className="absolute inset-0">
            <div className="absolute left-[72%] top-[4%] hidden w-56 animate-drift opacity-95 [animation-duration:100s] md:block lg:w-72">
              <Cloud />
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
