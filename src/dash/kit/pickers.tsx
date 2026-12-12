import { useId, useMemo, useState, type ReactNode } from "react";
import { Command } from "cmdk";
import { Popover } from "radix-ui";
import { CaretUpDownIcon, CheckIcon, FolderSimpleIcon, HashIcon, PlusIcon, SpeakerHighIcon, XIcon } from "@phosphor-icons/react";
import { useGuildData } from "@/dash/store";
import { field } from "@/dash/kit/controls";
import { useRow } from "@/dash/kit/layout";
import type { Channel, ChannelKind, RoleItem } from "@/dash/types";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------- shared bits */

const GROUP =
  "[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[0.78rem] [&_[cmdk-group-heading]]:font-extrabold [&_[cmdk-group-heading]]:text-ink-soft";
const ITEM =
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border-[2.5px] border-transparent px-2.5 text-[0.98rem] font-bold data-[selected=true]:border-line data-[selected=true]:bg-t-butter data-[selected=true]:text-ink";

const POP =
  "z-[90] w-[min(92vw,21rem)] overflow-hidden rounded-2xl border-[3px] border-line bg-paper text-ink shadow-[0_6px_0_var(--line)] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95";

function ChannelGlyph({ kind, size = 16 }: { kind: ChannelKind; size?: number }) {
  if (kind === "voice") return <SpeakerHighIcon size={size} weight="bold" className="shrink-0" />;
  if (kind === "category") return <FolderSimpleIcon size={size} weight="bold" className="shrink-0" />;
  return <HashIcon size={size} weight="bold" className="shrink-0" />;
}

function RoleDot({ color }: { color: string }) {
  return <span aria-hidden className="size-3.5 shrink-0 rounded-full border-2 border-line" style={{ background: color }} />;
}

/** how a picked channel or role reads inside a trigger or a chip */
function ChannelLabel({ id }: { id: string }) {
  const c = useGuildData().channels.find((x) => x.id === id);
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <ChannelGlyph kind={c?.kind ?? "text"} />
      <span className="truncate">{c?.name ?? id}</span>
    </span>
  );
}
function RoleLabel({ id }: { id: string }) {
  const r = useGuildData().roles.find((x) => x.id === id);
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <RoleDot color={r?.color ?? "#9aa5b1"} />
      <span className="truncate">{r?.name ?? id}</span>
    </span>
  );
}

interface Entry {
  id: string;
  group: string;
  search: string;
  node: ReactNode;
}

/** the searchable list inside every picker */
function PickList({ entries, selected, onPick, clearLabel, onClear, empty }: { entries: Entry[]; selected: readonly string[]; onPick: (id: string) => void; clearLabel?: string; onClear?: () => void; empty: string }) {
  const groups = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of entries) m.set(e.group, [...(m.get(e.group) ?? []), e]);
    return [...m.entries()];
  }, [entries]);
  return (
    <Command label="search" loop className="flex max-h-[min(22rem,var(--radix-popover-content-available-height))] flex-col">
      <Command.Input
        placeholder="search"
        className="h-12 shrink-0 border-0 border-b-[3px] border-line bg-paper-2 px-4 text-[1rem] font-bold text-ink outline-none placeholder:font-medium placeholder:text-ink-soft"
      />
      <Command.List className="min-h-0 flex-1 overflow-y-auto p-1.5">
        <Command.Empty className="px-3 py-6 text-center text-[0.95rem] font-bold text-ink-soft">{empty}</Command.Empty>
        {onClear && (
          <Command.Item value="none clear off nothing" onSelect={onClear} className={ITEM}>
            <XIcon size={16} weight="bold" className="shrink-0" />
            {clearLabel ?? "none"}
          </Command.Item>
        )}
        {groups.map(([name, list]) => (
          <Command.Group key={name} heading={name} className={GROUP}>
            {list.map((e) => (
              <Command.Item key={e.id} value={`${e.search} ${e.id}`} onSelect={() => onPick(e.id)} className={ITEM}>
                <span className="min-w-0 flex-1">{e.node}</span>
                {selected.includes(e.id) && <CheckIcon size={16} weight="bold" className="shrink-0" />}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command>
  );
}

const channelEntries = (all: readonly Channel[], kinds?: readonly ChannelKind[]): Entry[] =>
  all
    .filter((c: Channel) => (kinds ? kinds.includes(c.kind) : c.kind !== "category"))
    .map((c) => ({
      id: c.id,
      group: c.kind === "category" ? "categories" : (all.find((x) => x.id === c.parent)?.name ?? "channels"),
      search: c.name,
      node: <ChannelLabel id={c.id} />,
    }));

const roleEntries = (all: readonly RoleItem[]): Entry[] => all.map((r) => ({ id: r.id, group: "roles", search: r.name, node: <RoleLabel id={r.id} /> }));

/* ---------------------------------------------------------------------------- one thing */

function SinglePicker({ value, onChange, placeholder, entries, clearable, label, empty, ariaLabel }: { value: string; onChange: (v: string) => void; placeholder: string; entries: Entry[]; clearable?: boolean; label: (id: string) => ReactNode; empty: string; ariaLabel?: string }) {
  const { labelId, disabled } = useRow();
  const [open, setOpen] = useState(false);
  const valueId = useId();
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      {/* the name is the field's label and then what is shown in it, so what a sighted person reads is always part of what a screen reader says */}
      <Popover.Trigger
        disabled={disabled}
        {...(!ariaLabel && labelId ? { "aria-labelledby": `${labelId} ${valueId}` } : {})}
        className={cn(field, "flex cursor-pointer items-center justify-between gap-2 text-left")}
      >
        {ariaLabel && <span className="sr-only">{ariaLabel}: </span>}
        <span id={valueId} className={cn("min-w-0 flex-1 truncate", !value && "font-medium text-ink-soft")}>{value ? label(value) : placeholder}</span>
        <CaretUpDownIcon size={18} weight="bold" className="shrink-0" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content aria-label={ariaLabel ?? placeholder} align="start" sideOffset={8} collisionPadding={12} className={POP}>
          <PickList
            entries={entries}
            selected={value ? [value] : []}
            empty={empty}
            onPick={(id) => {
              onChange(id);
              setOpen(false);
            }}
            {...(clearable ? { onClear: () => { onChange(""); setOpen(false); }, clearLabel: "none" } : {})}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function ChannelSelect({ value, onChange, kinds, clearable = true, placeholder, label }: { value: string; onChange: (v: string) => void; kinds?: readonly ChannelKind[]; clearable?: boolean; placeholder?: string; label?: string }) {
  const { channels } = useGuildData();
  const entries = useMemo(() => channelEntries(channels, kinds), [channels, kinds]);
  const fallback = kinds?.[0] === "category" ? "pick a category" : kinds?.[0] === "voice" ? "pick a voice channel" : "pick a channel";
  return <SinglePicker value={value} onChange={onChange} entries={entries} clearable={clearable} placeholder={placeholder ?? fallback} {...(label ? { ariaLabel: label } : {})} label={(id) => <ChannelLabel id={id} />} empty="no channel by that name." />;
}

export function RoleSelect({ value, onChange, clearable = true, placeholder, label }: { value: string; onChange: (v: string) => void; clearable?: boolean; placeholder?: string; label?: string }) {
  const { roles } = useGuildData();
  const entries = useMemo(() => roleEntries(roles), [roles]);
  return <SinglePicker value={value} onChange={onChange} entries={entries} clearable={clearable} placeholder={placeholder ?? "pick a role"} {...(label ? { ariaLabel: label } : {})} label={(id) => <RoleLabel id={id} />} empty="no role by that name." />;
}

/* ---------------------------------------------------------------------------- many things */

function MultiPicker({ value, onChange, entries, label, nameOf, addLabel, empty, none }: { value: string[]; onChange: (v: string[]) => void; entries: Entry[]; label: (id: string) => ReactNode; nameOf: (id: string) => string; addLabel: string; empty: string; none: string }) {
  const { disabled } = useRow();
  const [open, setOpen] = useState(false);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border-[3px] border-line bg-paper p-2 shadow-[0_3px_0_var(--line)]">
      {value.length === 0 && <span className="px-2 text-[0.95rem] font-medium text-ink-soft">{none}</span>}
      {value.map((id) => (
        <span key={id} className="inline-flex min-h-9 max-w-full items-center gap-1 rounded-full border-[2.5px] border-line bg-t-butter py-0.5 pl-3 pr-1 text-[0.92rem] font-extrabold">
          {label(id)}
          <button type="button" disabled={disabled} aria-label={`remove ${nameOf(id)}`} onClick={() => onChange(value.filter((x) => x !== id))} className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 hover:bg-paper">
            <XIcon size={13} weight="bold" />
          </button>
        </span>
      ))}
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger disabled={disabled} className="ml-auto inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border-[2.5px] border-line bg-paper px-3 text-[0.9rem] font-extrabold text-ink shadow-[0_2px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50">
          <PlusIcon size={14} weight="bold" />
          {addLabel}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content aria-label={addLabel} align="end" sideOffset={8} collisionPadding={12} className={POP}>
            <PickList entries={entries} selected={value} onPick={toggle} empty={empty} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

export function ChannelMulti({ value, onChange, kinds }: { value: string[]; onChange: (v: string[]) => void; kinds?: readonly ChannelKind[] }) {
  const { channels } = useGuildData();
  const entries = useMemo(() => channelEntries(channels, kinds), [channels, kinds]);
  return <MultiPicker value={value} onChange={onChange} entries={entries} label={(id) => <ChannelLabel id={id} />} nameOf={(id) => channels.find((x) => x.id === id)?.name ?? id} addLabel="add channel" empty="no channel by that name." none="no channels picked" />;
}

export function RoleMulti({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { roles } = useGuildData();
  const entries = useMemo(() => roleEntries(roles), [roles]);
  return <MultiPicker value={value} onChange={onChange} entries={entries} label={(id) => <RoleLabel id={id} />} nameOf={(id) => roles.find((x) => x.id === id)?.name ?? id} addLabel="add role" empty="no role by that name." none="no roles picked" />;
}

export { ChannelLabel, RoleLabel };
