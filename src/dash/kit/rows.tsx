import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { DurationInput, NumberInput, SelectInput, TextInput } from "@/dash/kit/controls";
import { useRow } from "@/dash/kit/layout";
import { ChannelSelect, RoleSelect } from "@/dash/kit/pickers";
import type { Col, Values } from "@/dash/types";
import { cn } from "@/lib/utils";

/** a list of small records: warning steps, role rewards, autoresponders, alerts. One editor serves them all. */
export function RowsEditor({
  columns,
  value,
  onChange,
  add,
  max,
  empty,
}: {
  columns: readonly Col[];
  value: Values[];
  onChange: (v: Values[]) => void;
  add: string;
  max?: number;
  empty: string;
}) {
  const { disabled } = useRow();
  const full = max !== undefined && value.length >= max;
  const blank = (): Values => {
    const r: Values = {};
    for (const c of columns) r[c.key] = c.kind === "number" ? (c.min ?? 1) : c.kind === "duration" ? 0 : c.kind === "select" ? (c.options?.[0]?.[0] ?? "") : "";
    return r;
  };
  const set = (i: number, key: string, v: unknown) => onChange(value.map((r, j) => (j === i ? { ...r, [key]: v } : r)));
  // on a wide screen the columns sit in one line; wide ones take twice the room
  const template = [...columns.map((c) => (c.wide ? "minmax(0,2fr)" : "minmax(0,1fr)")), "auto"].join(" ");

  return (
    <div className="grid gap-3">
      {value.length === 0 && <p className="m-0 rounded-2xl border-[3px] border-dotted border-line/40 px-4 py-5 text-center text-[0.98rem] font-bold text-ink-soft">{empty}</p>}
      <ul className="m-0 grid list-none gap-3 p-0">
        {value.map((row, i) => (
          <li key={i} className="grid gap-3 rounded-2xl border-[3px] border-line bg-paper-2 p-3 md:items-end md:[grid-template-columns:var(--cols)]" style={{ ["--cols" as string]: template }}>
            {columns.map((c) => (
              <div key={c.key} className="min-w-0">
                <p className="label m-0 mb-1.5">{c.label}</p>
                {c.when && !c.when(row) ? (
                  <p className="m-0 flex h-12 items-center text-[0.95rem] font-bold text-ink-soft">not needed</p>
                ) : (
                  <Cell col={c} value={row[c.key]} onChange={(v) => set(i, c.key, v)} />
                )}
              </div>
            ))}
            <button
              type="button"
              disabled={disabled}
              aria-label={`remove row ${i + 1}`}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-[3px] border-line bg-paper px-3 text-[0.95rem] font-extrabold text-ink shadow-[0_3px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50 md:w-12 md:px-0"
            >
              <TrashIcon size={18} weight="bold" />
              <span className="md:hidden">remove</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" disabled={disabled || full} onClick={() => onChange([...value, blank()])}>
          <PlusIcon size={16} weight="bold" />
          {add}
        </Button>
        {full && <span className="text-[0.9rem] font-bold text-ink-soft">that is the limit for this server.</span>}
      </div>
    </div>
  );
}

function Cell({ col, value, onChange }: { col: Col; value: unknown; onChange: (v: unknown) => void }) {
  switch (col.kind) {
    case "text":
      return <TextInput value={typeof value === "string" ? value : ""} onChange={onChange} placeholder={col.placeholder} label={col.label} />;
    case "number":
      return <NumberInput value={typeof value === "number" ? value : (col.min ?? 1)} onChange={onChange} min={col.min ?? 0} max={col.max ?? 9999} label={col.label} />;
    case "select":
      return <SelectInput value={typeof value === "string" ? value : ""} onChange={onChange} options={col.options ?? []} label={col.label} />;
    case "channel":
      return <ChannelSelect value={typeof value === "string" ? value : ""} onChange={onChange} label={col.label} />;
    case "role":
      return <RoleSelect value={typeof value === "string" ? value : ""} onChange={onChange} label={col.label} />;
    case "duration":
      return <DurationInput value={typeof value === "number" ? value : 0} onChange={onChange} compact label={col.label} />;
  }
}

/** one channel per kind of event, from a fixed list */
export function EventsMatrix({ events, value, onChange }: { events: readonly { id: string; label: string; hint?: string }[]; value: Record<string, string>; onChange: (v: Record<string, string>) => void }) {
  return (
    <ul className="m-0 grid list-none gap-0 p-0">
      {events.map((e, i) => (
        <li key={e.id} className={cn("grid gap-2 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:items-center md:gap-6", i > 0 && "border-t-[3px] border-dotted border-line/20")}>
          <div className="min-w-0">
            <p className="m-0 text-[1.02rem] font-extrabold leading-snug">{e.label}</p>
            {e.hint && <p className="m-0 text-[0.9rem] font-medium text-ink-soft">{e.hint}</p>}
          </div>
          <ChannelSelect value={value[e.id] ?? ""} onChange={(v) => onChange({ ...value, [e.id]: v })} kinds={["text"]} placeholder="off" label={e.label} />
        </li>
      ))}
    </ul>
  );
}
