import { PlanCard } from "@/components/home/PlanCard";
import { Reveal } from "@/components/ui/Reveal";
import { PLANS } from "@/data/plans";

export function Treats() {
  return (
    <section id="treats" aria-labelledby="treats-title" className="relative overflow-x-clip py-28 lg:py-32">
      <div className="wrap [--w:62rem]">
        <Reveal className="text-center">
          <h2 id="treats-title" className="text-[clamp(2.4rem,5vw,4rem)]">
            two collars to pick from.
          </h2>
          <p className="mx-auto mt-5 max-w-[34rem] text-[1.12rem] text-ink-soft">
            the free one is the whole bot. pup+ is for servers that want pup to feel like their own.
          </p>
        </Reveal>

        <ul className="m-0 mt-16 grid list-none gap-14 p-0 md:grid-cols-2 md:gap-10">
          {PLANS.map((p, i) => (
            <li key={p.id} className="m-0">
              <PlanCard plan={p} side={i % 2 === 0 ? -1 : 1} delay={i * 0.12} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
