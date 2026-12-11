import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, ArrowRightIcon, BookOpenTextIcon, LightbulbIcon } from "@phosphor-icons/react";
import { Switch } from "@/components/ui/Switch";
import { PageHeader, PersonAvatar, useDashTitle } from "@/dash/DashShell";
import { ColorInput, DurationInput, NumberInput, SelectInput, SliderInput, TagInput, TextInput, Toggle } from "@/dash/kit/controls";
import { Callout, Panel, Row } from "@/dash/kit/layout";
import { MessageBuilder } from "@/dash/kit/message";
import { ChannelMulti, ChannelSelect, RoleMulti, RoleSelect } from "@/dash/kit/pickers";
import { RankCard } from "@/dash/kit/rank";
import { EventsMatrix, RowsEditor } from "@/dash/kit/rows";
import { DOC_FOR, dashPath, toyPath } from "@/dash/nav";
import { SCHEMA, type FieldDef } from "@/dash/schema";
import { PREVIEW_USER } from "@/dash/sample";
import { useToy } from "@/dash/store";
import type { MessageValue, Values } from "@/dash/types";
import { MODULES, MODULE_BY_ID } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import type { ModuleId } from "@/data/types";

const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);
const num = (v: unknown, d = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : d);
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** one setting: the row around it, and the right control inside */
function FieldView({ f, values, set, plusOk }: { f: FieldDef; values: Values; set: (key: string, v: unknown) => void; plusOk: boolean }) {
  const dim = f.when ? !f.when(values) : false;
  const locked = !!f.plus && !plusOk;
  const base = { label: f.label, plus: f.plus, locked, dim, ...(f.hint ? { hint: f.hint } : {}) };
  const v = values[f.key];

  switch (f.type) {
    case "switch":
      return (
        <Row {...base} layout="inline">
          <Toggle checked={v === true} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "select":
      return (
        <Row {...base}>
          <SelectInput value={str(v, f.def)} onChange={(x) => set(f.key, x)} options={f.options} />
        </Row>
      );
    case "number":
      return (
        <Row {...base}>
          <NumberInput value={num(v, f.def)} min={f.min} max={f.max} unit={f.unit} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "slider":
      return (
        <Row {...base}>
          <SliderInput value={num(v, f.def)} min={f.min} max={f.max} unit={f.unit} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "duration":
      return (
        <Row {...base}>
          <DurationInput value={num(v, f.def)} max={f.max} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "text":
      return (
        <Row {...base}>
          <TextInput value={str(v, f.def)} placeholder={f.placeholder} max={f.max} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "channel":
      return (
        <Row {...base}>
          <ChannelSelect value={str(v, f.def)} kinds={f.kinds} clearable={f.clearable} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "channels":
      return (
        <Row {...base} layout="stack">
          <ChannelMulti value={list(v)} kinds={f.kinds} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "role":
      return (
        <Row {...base}>
          <RoleSelect value={str(v, f.def)} clearable={f.clearable} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "roles":
      return (
        <Row {...base} layout="stack">
          <RoleMulti value={list(v)} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "tags":
      return (
        <Row {...base} layout="stack">
          <TagInput value={list(v)} placeholder={f.placeholder} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "color":
      return (
        <Row {...base} layout="stack">
          <ColorInput value={str(v, f.def)} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "message":
      return (
        <Row {...base} layout="stack">
          <MessageBuilder value={(v as MessageValue | undefined) ?? f.def} vars={f.vars} {...(f.plain ? { plain: true } : {})} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "rows":
      return (
        <Row {...base} layout="stack">
          <RowsEditor columns={f.columns} value={Array.isArray(v) ? (v as Values[]) : f.def} add={f.add} empty={f.empty} {...(f.max ? { max: f.max } : {})} onChange={(x) => set(f.key, x)} />
        </Row>
      );
    case "events":
      return (
        <Row {...{ ...base, label: "channels" }} layout="stack" className="!border-0 !pt-0">
          <EventsMatrix events={f.events} value={(v as Record<string, string> | undefined) ?? f.def} onChange={(x) => set(f.key, x)} />
        </Row>
      );
  }
}

export default function Toy() {
  const { mod } = useParams();
  const m = mod ? MODULE_BY_ID[mod] : undefined;
  if (!m) return <Navigate to=".." replace />;
  return <ToyPage id={m.id} />;
}

function ToyPage({ id }: { id: ModuleId }) {
  const m = MODULE_BY_ID[id]!;
  const toy = useToy(id);
  const schema = SCHEMA[id];
  useDashTitle(m.name);
  const at = MODULES.findIndex((x) => x.id === id);
  const prev = MODULES[(at - 1 + MODULES.length) % MODULES.length]!;
  const next = MODULES[(at + 1) % MODULES.length]!;
  const doc = DOC_FOR[id];
  const plusOk = toy.guild.plus;
  const fancy = toy.values.cardbg === true && plusOk;

  const sections = (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {!toy.enabled && (
        <Callout tone="peach">
          <span className="font-extrabold">{m.name} is switched off.</span> you can still change its settings, but pup will not do any of this until you turn it on.
        </Callout>
      )}
      {schema.tips?.map((t) => (
        <Callout key={t} icon={LightbulbIcon} tone="butter">
          {t}
        </Callout>
      ))}
      {schema.sections.map((sec) => {
        const secLocked = !!sec.plus && !plusOk;
        return (
          <Panel key={sec.id} id={sec.id} title={sec.title} hint={sec.hint} plus={sec.plus}>
            {sec.fields.map((f) => (
              <FieldView key={f.key} f={secLocked ? { ...f, plus: true } : f} values={toy.values} set={toy.set} plusOk={plusOk} />
            ))}
          </Panel>
        );
      })}
    </div>
  );

  return (
    <>
      <PageHeader
        icon={MODULE_ICON[id]}
        tint={m.tint}
        title={m.name}
        sub={m.blurb}
        right={
          <div className="flex items-center gap-3 rounded-full border-[3px] border-line bg-paper py-1.5 pl-4 pr-2 shadow-[0_3px_0_var(--line)]">
            <span id="toy-switch" className="text-[1rem] font-extrabold">
              {toy.enabled ? "switched on" : "switched off"}
            </span>
            <Switch checked={toy.enabled} onCheckedChange={toy.setEnabled} aria-labelledby="toy-switch" />
          </div>
        }
      />

      {schema.aside === "rank" ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
          {sections}
          <aside aria-label="rank card" className="xl:sticky xl:top-6 xl:self-start">
            <Panel title="rank card" hint="as members see it" className="!p-4 sm:!p-5">
              <div className="mt-2">
                <RankCard name={PREVIEW_USER.name} tint={PREVIEW_USER.tint} color={str(toy.values.cardcolor, "#ff6b86")} {...(fancy ? { fancy: true } : {})} />
                <p className="m-0 mt-3 flex items-center gap-2 text-[0.84rem] font-medium text-ink-soft">
                  <PersonAvatar name="s" tint="butter" size={20} /> a sample member. the colour follows what you pick.
                </p>
              </div>
            </Panel>
          </aside>
        </div>
      ) : (
        sections
      )}

      <nav aria-label="more toys" className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link to={toyPath(toy.guild.id, prev.id)} className="sticker flex min-h-16 items-center gap-3 p-4 text-ink no-underline transition-transform duration-200 ease-boing hover:-translate-y-0.5" style={{ borderRadius: 24 }}>
          <ArrowLeftIcon size={20} weight="bold" className="shrink-0" />
          <span className="min-w-0">
            <span className="label block">before</span>
            <span className="block truncate text-[1.1rem] font-extrabold">{prev.name}</span>
          </span>
        </Link>
        <Link to={toyPath(toy.guild.id, next.id)} className="sticker flex min-h-16 items-center justify-end gap-3 p-4 text-right text-ink no-underline transition-transform duration-200 ease-boing hover:-translate-y-0.5" style={{ borderRadius: 24 }}>
          <span className="min-w-0">
            <span className="label block">next</span>
            <span className="block truncate text-[1.1rem] font-extrabold">{next.name}</span>
          </span>
          <ArrowRightIcon size={20} weight="bold" className="shrink-0" />
        </Link>
      </nav>
      <p className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-[0.95rem] font-bold">
        <Link to={doc ? `/docs/${doc}` : "/docs"} className="inline-flex min-h-11 items-center gap-2 text-ink underline decoration-[2.5px] underline-offset-4">
          <BookOpenTextIcon size={18} weight="bold" />
          read the guide for {m.name}
        </Link>
        <Link to={dashPath(toy.guild.id, "toys")} className="inline-flex min-h-11 items-center text-ink underline decoration-[2.5px] underline-offset-4">
          back to all toys
        </Link>
      </p>
    </>
  );
}
