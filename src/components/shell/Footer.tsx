import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { useCalm } from "@/lib/prefs";
import { PawPrintIcon } from "@phosphor-icons/react";
import { Wordmark } from "@/components/Wordmark";
import { useConfig } from "@/lib/config";
import { useToast } from "@/lib/toast";
import { site } from "@/lib/site";

function Col({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <nav aria-label={title}>
      <h2 className="m-0 mb-3 font-display text-[1.25rem] font-normal text-ink">{title}</h2>
      <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[1.02rem] font-bold">{children}</ul>
    </nav>
  );
}

const link = "inline-flex min-h-11 items-center text-ink no-underline decoration-[3px] underline-offset-4 hover:underline";

/** the end of every page: grass, links in labelled columns, and the big name */
export function Footer() {
  const { invite, support, prefix } = useConfig();
  const { toast } = useToast();
  const soon = (what: string) => toast(`${what} is not open yet. it will be right here.`, "paw");

  // the big name climbs out of the bottom edge as you reach the end of the page
  const ref = useRef<HTMLElement>(null);
  const reduce = useCalm();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const rise = useTransform(scrollYProgress, [0.3, 1], ["46%", "0%"]);

  return (
    <footer ref={ref} className="scallop-top grain relative overflow-x-clip bg-grass pt-20" style={{ ["--scallop-fill" as string]: "var(--grass)" }}>
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-10 pb-10 [--w:72rem] md:grid-cols-4 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-4 lg:col-span-1">
          <p className="m-0 flex items-center gap-2 font-display text-[1.9rem] leading-none">
            <PawPrintIcon size={28} weight="fill" />
            {site.name}
          </p>
          <p className="mt-3 max-w-xs text-[1.02rem] font-bold text-ink/80">{site.tagline}.</p>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-[0.95rem] font-bold text-ink/80">
            text prefix <span className="kbd">{prefix}</span> or just use <span className="kbd">/</span>
          </p>
        </div>

        <Col title="explore">
          <li><Link to="/" className={link}>front page</Link></li>
          <li><Link to="/commands" className={link}>commands</Link></li>
          <li><Link to="/dashboard" className={link}>dashboard</Link></li>
          <li><Link to="/premium" className={link}>premium</Link></li>
          <li><Link to="/tools/embed" className={link}>embed builder</Link></li>
        </Col>

        <Col title="learn">
          <li><Link to="/docs" className={link}>docs</Link></li>
          <li><Link to="/help" className={link}>help</Link></li>
          <li><Link to="/changelog" className={link}>what’s new</Link></li>
          <li><Link to="/status" className={link}>status</Link></li>
        </Col>

        <Col title="get pup">
          <li>
            {invite ? (
              <a href="/invite" className={link}>add to discord</a>
            ) : (
              <button type="button" onClick={() => soon("the invite")} className={`${link} cursor-pointer border-0 bg-transparent p-0 font-bold`}>add to discord (soon)</button>
            )}
          </li>
          <li>
            {support ? (
              <a href="/support" className={link}>support server</a>
            ) : (
              <button type="button" onClick={() => soon("the support server")} className={`${link} cursor-pointer border-0 bg-transparent p-0 font-bold`}>support server (soon)</button>
            )}
          </li>
        </Col>

        <Col title="small print">
          <li><Link to="/terms" className={link}>terms</Link></li>
          <li><Link to="/privacy" className={link}>privacy</Link></li>
        </Col>
      </div>

      {/* the big name, cropped by the bottom edge of the page */}
      <div className="-mb-[0.2em] flex h-[clamp(7rem,24vw,19rem)] justify-center overflow-hidden text-[clamp(9rem,33vw,27rem)]">
        <motion.div className="flex" style={reduce ? undefined : { y: rise }}>
          {/* --paper is cream by day but a deep plum at night, which would make the big name a silhouette on the grass, so night swaps in the cream ink */}
          <Wordmark className="pup-idle dark:[--wm-fill:var(--ink)]" round />
        </motion.div>
      </div>
    </footer>
  );
}
