import { useState } from "react";
import { ChatCircleDotsIcon, CookieIcon, GaugeIcon, LifebuoyIcon, PaletteIcon, PawPrintIcon, type Icon } from "@phosphor-icons/react";
import { PlanCard } from "@/components/home/PlanCard";
import { FetchButton } from "@/components/FetchButton";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Glyph";
import { PageHead } from "@/components/ui/PageHead";
import { Reveal } from "@/components/ui/Reveal";
import { PLANS, PRICES_SET } from "@/data/plans";
import type { Tint } from "@/data/types";
import { useConfig } from "@/lib/config";
import { useTitle } from "@/lib/title";
import { useToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const EXTRAS: readonly { icon: Icon; tint: Tint; title: string; copy: string }[] = [
  { icon: PaletteIcon, tint: "pink", title: "your own name and face", copy: "rename wag and give it your server’s avatar, so it feels like it was always yours." },
  { icon: CookieIcon, tint: "butter", title: "rank cards with a look", copy: "your own backgrounds on rank cards, plus xp boosts for the moments that deserve them." },
  { icon: GaugeIcon, tint: "sky", title: "more room to play", copy: "higher limits on feeds, autoresponders and scheduled messages, for servers that outgrow the basics." },
  { icon: LifebuoyIcon, tint: "mint", title: "help that comes first", copy: "when something is stuck, you go to the front of the line with the people who build wag." },
];

const STEPS = [
  { title: "pick a server", copy: "wag+ belongs to a server, so you choose which one gets the extras." },
  { title: "check out on stripe", copy: "payment happens on stripe’s own page, then you are sent straight back here." },
  { title: "it switches on", copy: "the extras appear in that server by themselves. nothing to set up first." },
] as const;

export default function Premium() {
  useTitle("premium", { description: "wag is free. wag+ adds your own bot name and avatar, rank card looks and more room to play. see what the extra gets you." });
  const { checkout, support } = useConfig();
  const { toast } = useToast();
  const [per, setPer] = useState<"monthly" | "yearly">("monthly");
  const [busy, setBusy] = useState(false);

  const buy = async () => {
    if (!checkout) {
      toast("wag+ opens at launch. nothing to pay for yet, and nothing was charged.", "paw");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan: "plus", per }) });
      // every rejection carries a reason, so read the body whatever the status was
      const j = (await r.json().catch(() => null)) as { url?: unknown; message?: unknown; error?: unknown } | null;
      if (r.ok && typeof j?.url === "string") {
        window.location.assign(j.url);
        return;
      }
      toast(typeof j?.message === "string" ? j.message : "checkout did not open. give it another try in a moment.", "warn");
    } catch {
      toast("could not reach checkout. check your connection and try again.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="make wag yours.">
        <p className="m-0">the free wag is the whole bot. wag+ is for servers that want the finishing touches: your own name, your own look and more room to play.</p>
      </PageHead>

      <section aria-label="plans" className="pb-24">
        <div className="wrap [--w:62rem]">
          {PRICES_SET && (
            <div role="group" aria-label="billing" className="mx-auto mb-12 flex w-fit rounded-full border-[3px] border-line bg-paper p-1 shadow-[0_4px_0_var(--line)]">
              {(["monthly", "yearly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={per === p}
                  onClick={() => setPer(p)}
                  className={cn("min-h-11 cursor-pointer rounded-full border-0 px-6 text-[1rem] font-extrabold transition-colors", per === p ? "bg-cherry text-on-accent" : "bg-transparent text-ink hover:bg-paper-2")}
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <ul className="m-0 grid list-none gap-14 p-0 md:grid-cols-2 md:gap-10">
            {PLANS.map((p, i) => (
              <li key={p.id} className="m-0">
                <PlanCard
                  plan={p}
                  heading="h2"
                  per={per}
                  side={i % 2 === 0 ? -1 : 1}
                  delay={i * 0.12}
                  action={
                    p.id === "plus" ? (
                      <Button tone="sun" onClick={buy} disabled={busy} aria-busy={busy}>
                        <PawPrintIcon size={20} weight="fill" />
                        {busy ? "opening checkout" : "get wag+"}
                      </Button>
                    ) : (
                      <FetchButton />
                    )
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="extras-title" className="scallop-top grain relative bg-paper pb-24 pt-28" style={{ ["--scallop-fill" as string]: "var(--paper)" }}>
        <div className="wrap [--w:62rem]">
          <Reveal className="text-center">
            <h2 id="extras-title" className="text-[clamp(2.2rem,4.6vw,3.4rem)]">
              what the extra gets you.
            </h2>
          </Reveal>
          <ul className="m-0 mt-14 grid list-none gap-6 p-0 sm:grid-cols-2">
            {EXTRAS.map((x, i) => (
              <li key={x.title} className="m-0">
                <Reveal delay={(i % 2) * 0.08} tilt={i % 2 ? 2 : -2} className="sticker flex h-full items-start gap-5 p-6">
                  <Glyph icon={x.icon} tint={x.tint} size={58} weight="fill" tilt={i % 2 ? 4 : -4} />
                  <div>
                    <h3 className="m-0 text-[1.45rem]">{x.title}</h3>
                    <p className="mb-0 mt-2 text-[1.02rem] text-ink-soft">{x.copy}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="how-title" className="bg-cream pb-28 pt-24 lg:pb-32">
        <div className="wrap [--w:62rem]">
          <Reveal className="text-center">
            <h2 id="how-title" className="text-[clamp(2.2rem,4.6vw,3.4rem)]">
              how it will go.
            </h2>
          </Reveal>
          <ol className="m-0 mt-14 grid list-none gap-10 p-0 md:grid-cols-3 md:gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title} className="m-0">
                <Reveal delay={i * 0.1} className="text-center">
                  <span aria-hidden className="mx-auto grid size-[3.75rem] place-items-center rounded-full border-[3px] border-line bg-paper font-display text-[1.7rem] shadow-[0_4px_0_var(--line)]">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-[1.5rem]">{s.title}</h3>
                  <p className="mx-auto mb-0 mt-2 max-w-[17rem] text-[1.02rem] text-ink-soft">{s.copy}</p>
                </Reveal>
              </li>
            ))}
          </ol>

          <Reveal className="mt-16 flex flex-wrap items-center justify-center gap-4">
            <Button tone="sun" size="lg" onClick={buy} disabled={busy}>
              <PawPrintIcon size={24} weight="fill" />
              get wag+
            </Button>
            {support ? (
              <ButtonLink href="/support" size="lg" tone="sky">
                <ChatCircleDotsIcon size={22} weight="fill" />
                ask a question first
              </ButtonLink>
            ) : (
              <Button size="lg" tone="sky" onClick={() => toast("the support server is not open yet. its link lands here when it is.", "paw")}>
                <ChatCircleDotsIcon size={22} weight="fill" />
                ask a question first
              </Button>
            )}
          </Reveal>
        </div>
      </section>
    </>
  );
}
