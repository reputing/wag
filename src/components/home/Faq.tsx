import { ChatCircleDotsIcon } from "@phosphor-icons/react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/Accordion";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { FAQ } from "@/data/faq";
import { useConfig } from "@/lib/config";
import { useToast } from "@/lib/toast";

export function Faq() {
  const { support } = useConfig();
  const { toast } = useToast();
  return (
    <section id="faq" aria-labelledby="faq-title" className="scallop-top grain relative bg-paper pb-24 pt-28 lg:pb-28 lg:pt-32" style={{ ["--scallop-fill" as string]: "var(--paper)" }}>
      <div className="wrap grid gap-12 [--w:64rem] lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-20">
        <Reveal className="lg:sticky lg:top-24 lg:self-start">
          <h2 id="faq-title" className="text-[clamp(2.4rem,4.4vw,3.4rem)]">
            good questions.
          </h2>
          <p className="mt-4 text-[1.08rem] text-ink-soft">the short answers. anything missing goes in the support server.</p>
          <div className="mt-7">
            {support ? (
              <ButtonLink href="/support" tone="sky">
                <ChatCircleDotsIcon size={20} weight="fill" />
                ask in the support server
              </ButtonLink>
            ) : (
              <Button tone="sky" onClick={() => toast("the support server is not open yet. its link lands here when it is.", "paw")}>
                <ChatCircleDotsIcon size={20} weight="fill" />
                ask in the support server
              </Button>
            )}
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <Accordion type="single" collapsible defaultValue="faq-0">
            {FAQ.map((f, i) => (
              <AccordionItem key={f.q} value={`faq-${i}`}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
