import { Link } from "react-router-dom";
import { BookOpenTextIcon, ChatCircleDotsIcon, ClipboardTextIcon, CopyIcon, HeartbeatIcon, type Icon } from "@phosphor-icons/react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/Accordion";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Glyph";
import { PageHead } from "@/components/ui/PageHead";
import { Reveal } from "@/components/ui/Reveal";
import type { Tint } from "@/data/types";
import { useConfig } from "@/lib/config";
import { useTitle } from "@/lib/title";
import { useToast } from "@/lib/toast";

/** what a person should tell whoever helps them, so the first reply is not "what happened?" */
const REPORT = `what i typed:
what i expected:
what happened instead:
the server and channel:
a screenshot, if there is one:`;

interface Quick {
  q: string;
  a: React.ReactNode;
}

const QUICK: readonly Quick[] = [
  {
    q: "pup is not answering",
    a: (
      <>
        check the <Link to="/status" className="font-extrabold text-ink underline decoration-[3px] underline-offset-4">status page</Link> first. if pup is up, make sure it can see and write in that channel, then try both the prefix and the slash version. the{" "}
        <Link to="/docs/troubleshooting" className="font-extrabold text-ink underline decoration-[3px] underline-offset-4">troubleshooting guide</Link> goes through it in order.
      </>
    ),
  },
  {
    q: "it says pup is missing a permission",
    a: (
      <>
        the <Link to="/docs/permissions" className="font-extrabold text-ink underline decoration-[3px] underline-offset-4">permissions guide</Link> lists what each one is for. you can also open the dashboard settings and read the permissions check, which names each missing one.
      </>
    ),
  },
  {
    q: "a role will not change, or pup cannot act on someone",
    a: "discord only lets a role manage roles below it. drag pup’s role above the roles it should manage, and remember it can never act on someone whose highest role sits above its own.",
  },
  {
    q: "how do i change the prefix?",
    a: "type the prefix command with the one you want, or change it under settings in the dashboard. the slash commands never change.",
  },
  {
    q: "how do i remove pup?",
    a: (
      <>
        kick it like any other bot, from your server’s integrations settings. what it keeps and for how long is written on the{" "}
        <Link to="/privacy" className="font-extrabold text-ink underline decoration-[3px] underline-offset-4">privacy page</Link>.
      </>
    ),
  },
  {
    q: "where do i get pup+?",
    a: (
      <>
        pup+ opens with the bot. the <Link to="/premium" className="font-extrabold text-ink underline decoration-[3px] underline-offset-4">premium page</Link> says what it adds, and the free plan never loses anything to it.
      </>
    ),
  },
];

function Way({ icon, tint, title, children, action, delay = 0 }: { icon: Icon; tint: Tint; title: string; children: React.ReactNode; action: React.ReactNode; delay?: number }) {
  return (
    <li className="m-0">
      <Reveal delay={delay} className="sticker flex h-full flex-col gap-3 p-5">
        <Glyph icon={icon} tint={tint} size={52} tilt={-3} weight="fill" />
        <h2 className="m-0 font-display text-[1.45rem] leading-tight">{title}</h2>
        <p className="m-0 text-[1.02rem] text-ink-soft">{children}</p>
        <div className="mt-auto pt-2">{action}</div>
      </Reveal>
    </li>
  );
}

export default function Help() {
  useTitle("help", { description: "quick fixes for the usual problems, and every way to reach a person when those do not do it." });
  const { support } = useConfig();
  const { toast } = useToast();

  const copy = () => {
    navigator.clipboard
      .writeText(REPORT)
      .then(() => toast("copied. fill it in and send it along.", "ok"))
      .catch(() => toast("could not copy that. select the box and copy it by hand.", "warn"));
  };

  return (
    <>
      <PageHead title="need a hand?">the usual fixes first, then the ways to reach a person.</PageHead>

      <div className="wrap pb-24 [--w:62rem]">
        <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-5 p-0 md:grid-cols-3">
          <Way
            icon={BookOpenTextIcon}
            tint="butter"
            title="read the guides"
            action={
              <ButtonLink to="/docs" size="sm">
                open the docs
              </ButtonLink>
            }
          >
            twelve short guides, one for each part of pup, with a search at the top.
          </Way>
          <Way
            icon={HeartbeatIcon}
            tint="mint"
            title="check on pup"
            delay={0.06}
            action={
              <ButtonLink to="/status" size="sm">
                open status
              </ButtonLink>
            }
          >
            a straight answer on whether the site and the bot are up right now.
          </Way>
          <Way
            icon={ChatCircleDotsIcon}
            tint="sky"
            title="ask a person"
            delay={0.12}
            action={
              support ? (
                <ButtonLink href="/support" tone="sky" size="sm">
                  join the support server
                </ButtonLink>
              ) : (
                <Button tone="sky" size="sm" onClick={() => toast("the support server is not open yet. its link lands here when it is.", "paw")}>
                  support server (soon)
                </Button>
              )
            }
          >
            the support server is where people and the pup team answer. it opens with the bot.
          </Way>
        </ul>

        <section aria-labelledby="quick" className="mt-20 grid gap-10 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 id="quick" className="text-[clamp(2.2rem,4vw,3rem)] leading-[1.14]">
              quick fixes.
            </h2>
            <p className="mt-3 text-[1.05rem] text-ink-soft">the things people ask most, in a few lines each.</p>
          </div>
          <Accordion type="single" collapsible>
            {QUICK.map((f, i) => (
              <AccordionItem key={f.q} value={`q-${i}`}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <Reveal className="sticker mt-20 grid gap-6 bg-t-butter p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center">
          <div>
            <div className="flex items-center gap-3">
              <Glyph icon={ClipboardTextIcon} tint="paper" size={48} tilt={3} />
              <h2 className="m-0 text-[clamp(1.7rem,3vw,2.2rem)] text-ink">found a bug?</h2>
            </div>
            <p className="mt-3 text-[1.05rem] font-bold text-ink">give whoever helps these five things, so the first reply can be an answer instead of a question.</p>
            <Button tone="ink" size="sm" className="mt-5" onClick={copy}>
              <CopyIcon size={18} weight="bold" />
              copy the template
            </Button>
          </div>
          <pre className="m-0 overflow-x-auto rounded-2xl border-[3px] border-line bg-paper p-4 font-mono text-[0.9rem] leading-relaxed text-ink">{REPORT}</pre>
        </Reveal>
      </div>
    </>
  );
}
