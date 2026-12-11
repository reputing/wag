import { Link } from "react-router-dom";
import { BoneIcon, CheckCircleIcon, HeartIcon, MedalIcon, MoonIcon, PawPrintIcon, StarIcon, TennisBallIcon, type Icon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { PageHeader, useDashTitle } from "@/dash/DashShell";
import { Chip, Panel, Row } from "@/dash/kit/layout";
import { TextInput } from "@/dash/kit/controls";
import { MessagePreview } from "@/dash/kit/message";
import { toyPath } from "@/dash/nav";
import { useGeneral } from "@/dash/store";
import { useToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export const FACES: readonly { id: string; label: string; icon: Icon }[] = [
  { id: "paw", label: "paw", icon: PawPrintIcon },
  { id: "bone", label: "bone", icon: BoneIcon },
  { id: "ball", label: "ball", icon: TennisBallIcon },
  { id: "star", label: "star", icon: StarIcon },
  { id: "heart", label: "heart", icon: HeartIcon },
  { id: "moon", label: "moon", icon: MoonIcon },
];

export function FaceTile({ id, size = 42 }: { id: string; size?: number }) {
  const face = FACES.find((f) => f.id === id) ?? FACES[0]!;
  return (
    <span aria-hidden className="inline-grid shrink-0 place-items-center rounded-full border-[3px] border-line bg-cherry text-on-accent" style={{ width: size, height: size }}>
      <face.icon size={Math.round(size * 0.52)} weight="fill" />
    </span>
  );
}

const ROWS: readonly (readonly [string, string, string])[] = [
  ["every toy and every command", "yes", "yes"],
  ["servers pup works in", "unlimited", "unlimited"],
  ["accounts followed in social feeds", "5", "50"],
  ["autoresponders and custom commands", "10 each", "50 each"],
  ["scheduled messages", "none", "25"],
  ["your own bot name and face", "no", "yes"],
  ["rank card backgrounds", "no", "yes"],
  ["deleted pictures kept for a week", "no", "yes"],
  ["where your question waits in line", "with everyone", "at the front"],
];

export default function Plan() {
  const { guild: g, general, set } = useGeneral();
  const { toast } = useToast();
  useDashTitle("pup+");
  const name = typeof general.botName === "string" ? general.botName : "pup";
  const face = typeof general.botFace === "string" ? general.botFace : "paw";

  return (
    <>
      <PageHeader icon={BoneIcon} tint="butter" title="pup+" sub="the free pup is the whole bot. pup+ is for servers that want the finishing touches." />

      <section className="sticker relative overflow-hidden p-6 sm:p-8" style={{ borderRadius: 32, background: g.plus ? "color-mix(in oklab, var(--sun) var(--plus-mix), var(--paper))" : "var(--paper)" }}>
        <div className="flex flex-wrap items-center gap-5">
          <span className="grid size-16 shrink-0 -rotate-6 place-items-center rounded-full border-[3px] border-line bg-cherry text-on-accent shadow-[0_4px_0_var(--line)]">
            <MedalIcon size={32} weight="fill" />
          </span>
          <div className="min-w-0 flex-1 basis-64">
            <h2 className="m-0 text-[clamp(1.6rem,3.4vw,2.2rem)] leading-tight">{g.plus ? `pup+ is on for ${g.name}.` : `${g.name} is on the free plan.`}</h2>
            <p className="m-0 mt-1.5 text-[1.05rem] text-ink-soft">{g.plus ? "everything below is switched on for the whole server." : "everything in pup works here already. pup+ adds the extras below, and the price lands at launch."}</p>
          </div>
          {g.plus ? (
            <Button onClick={() => toast("billing opens at launch. nothing was charged.", "paw")}>manage billing</Button>
          ) : (
            <Button tone="sun" onClick={() => toast("pup+ opens at launch. nothing to pay for yet, and nothing was charged.", "paw")}>
              <PawPrintIcon size={18} weight="fill" />
              get pup+
            </Button>
          )}
        </div>
      </section>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5">
        <Panel icon={MedalIcon} tint="pink" title="your own name and face" hint="how pup shows up in this server" plus>
          <Row label="the name" hint="up to 32 letters. it shows on every message pup sends here." layout="side" locked={!g.plus} plus>
            <TextInput value={name} onChange={(v) => set("botName", v.slice(0, 32))} max={32} placeholder="pup" />
          </Row>
          <Row label="the face" hint="until you can upload your own picture, pick one of these." layout="stack" locked={!g.plus} plus>
            <div role="radiogroup" aria-label="the face" className="flex flex-wrap gap-2.5">
              {FACES.map((f) => {
                const on = face === f.id;
                return (
                  <button key={f.id} type="button" role="radio" aria-checked={on} aria-label={f.label} onClick={() => set("botFace", f.id)} className={cn("grid size-14 cursor-pointer place-items-center rounded-2xl border-[3px] border-line p-0 shadow-[0_3px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5", on ? "bg-cherry text-on-accent" : "bg-paper text-ink")}>
                    <f.icon size={26} weight={on ? "fill" : "bold"} />
                  </button>
                );
              })}
            </div>
          </Row>
          <div className="border-t-[3px] border-dotted border-line/20 pt-4">
            <p className="label m-0 mb-2">how it looks</p>
            <MessagePreview
              value={{ content: "welcome to the server! type ,help to see what i can do.", embed: false, title: "", description: "", color: "#ff6b86", footer: "", button: "" }}
              name={g.plus ? name || "pup" : "pup"}
              avatar={<FaceTile id={g.plus ? face : "paw"} />}
            />
          </div>
        </Panel>

        <Panel icon={CheckCircleIcon} tint="mint" title="free and pup+, side by side" flush>
          <div tabIndex={0} role="region" aria-label="free and pup+, compared" className="overflow-x-auto px-5 pb-1 sm:px-7">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th scope="col" className="label pb-2 pr-3 pt-1 font-extrabold">what you get</th>
                  <th scope="col" className="label w-16 pb-2 text-center font-extrabold sm:w-28">free</th>
                  <th scope="col" className="w-20 pb-2 text-center sm:w-28">
                    <Chip tone="sun">pup+</Chip>
                  </th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([what, free, plus]) => (
                  <tr key={what} className="border-t-[3px] border-dotted border-line/20">
                    <th scope="row" className="py-3 pr-3 text-[0.98rem] font-bold">{what}</th>
                    <td className="py-3 text-center text-[0.95rem] font-bold text-ink-soft">{free}</td>
                    <td className="py-3 text-center text-[0.95rem] font-extrabold">{plus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <p className="m-0 text-center text-[0.95rem] font-bold text-ink-soft">
          rank card backgrounds live in{" "}
          <Link to={toyPath(g.id, "levels")} className="font-extrabold text-ink underline decoration-[2.5px] underline-offset-4">
            levels
          </Link>
          , and scheduled messages in{" "}
          <Link to={toyPath(g.id, "tricks")} className="font-extrabold text-ink underline decoration-[2.5px] underline-offset-4">
            custom commands
          </Link>
          .
        </p>
      </div>
    </>
  );
}
