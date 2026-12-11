import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Select as RSelect, Slider as RSlider } from "radix-ui";
import { CaretUpDownIcon, CheckIcon, MinusIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { useRow } from "@/dash/kit/layout";
import { Switch } from "@/components/ui/Switch";
import { clamp, cn } from "@/lib/utils";

/** the one look every text-ish control shares: ink outline, hard drop, 48px tall */
export const field =
  "h-12 w-full min-w-0 rounded-2xl border-[3px] border-line bg-paper px-4 text-[1rem] font-bold text-ink shadow-[0_3px_0_var(--line)] outline-none placeholder:font-medium placeholder:text-ink-soft focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50";

const roundBtn =
  "grid size-12 shrink-0 cursor-pointer place-items-center rounded-full border-[3px] border-line bg-paper p-0 text-ink shadow-[0_3px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0";

/* ---------------------------------------------------------------------------- switch */

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  const { labelId, disabled } = useRow();
  return <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} {...(label ? { "aria-label": label } : labelId ? { "aria-labelledby": labelId } : {})} />;
}

/* ---------------------------------------------------------------------------- text */

export function TextInput({
  value,
  onChange,
  placeholder,
  max,
  mono,
  className,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  max?: number;
  mono?: boolean;
  className?: string;
  label?: string;
}) {
  const { labelId, disabled } = useRow();
  return (
    <input
      value={value}
      onChange={(e) => onChange(max ? e.target.value.slice(0, max) : e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      autoComplete="off"
      spellCheck={false}
      {...(label ? { "aria-label": label } : labelId ? { "aria-labelledby": labelId } : {})}
      className={cn(field, mono && "font-mono text-[0.95rem] font-medium", className)}
    />
  );
}

export function TextArea({
  value,
  onChange,
  placeholder,
  rows = 4,
  max,
  label,
  refEl,
  onFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  max?: number;
  label?: string;
  refEl?: (el: HTMLTextAreaElement | null) => void;
  onFocus?: () => void;
}) {
  const { labelId, disabled } = useRow();
  return (
    <div className="relative">
      <textarea
        ref={refEl}
        value={value}
        rows={rows}
        onFocus={onFocus}
        onChange={(e) => onChange(max ? e.target.value.slice(0, max) : e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        spellCheck
        {...(label ? { "aria-label": label } : labelId ? { "aria-labelledby": labelId } : {})}
        className={cn(field, "h-auto min-h-24 resize-y py-3 leading-relaxed")}
      />
      {max && <span className="pointer-events-none absolute bottom-2 right-3.5 text-[0.76rem] font-bold tabular-nums text-ink-soft">{value.length}/{max}</span>}
    </div>
  );
}

/* ---------------------------------------------------------------------------- numbers */

export function NumberInput({ value, onChange, min, max, unit, label }: { value: number; onChange: (v: number) => void; min: number; max: number; unit?: string; label?: string }) {
  const { labelId, disabled } = useRow();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = (n: number) => {
    const next = clamp(Math.round(Number.isFinite(n) ? n : min), min, max);
    onChange(next);
    setText(String(next));
  };
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="less" disabled={disabled || value <= min} onClick={() => commit(value - 1)} className={roundBtn}>
        <MinusIcon size={18} weight="bold" />
      </button>
      <input
        inputMode="numeric"
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value.replace(/[^\d-]/g, ""))}
        onBlur={() => commit(parseInt(text, 10))}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit(parseInt(text, 10));
          if (e.key === "ArrowUp") {
            e.preventDefault();
            commit(value + 1);
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            commit(value - 1);
          }
        }}
        {...(label ? { "aria-label": label } : labelId ? { "aria-labelledby": labelId } : {})}
        className={cn(field, "w-20 min-w-0 flex-1 px-2 text-center tabular-nums sm:flex-none")}
      />
      <button type="button" aria-label="more" disabled={disabled || value >= max} onClick={() => commit(value + 1)} className={roundBtn}>
        <PlusIcon size={18} weight="bold" />
      </button>
      {unit && <span className="min-w-0 text-[0.92rem] font-bold leading-tight text-ink-soft">{unit}</span>}
    </div>
  );
}

export function SliderInput({ value, onChange, min, max, unit }: { value: number; onChange: (v: number) => void; min: number; max: number; unit?: string }) {
  const { labelId, disabled } = useRow();
  return (
    <div className="flex items-center gap-4">
      <RSlider.Root
        value={[value]}
        min={min}
        max={max}
        step={1}
        disabled={disabled}
        onValueChange={([n]) => onChange(n ?? value)}
        className="relative flex h-12 min-w-0 flex-1 touch-none select-none items-center"
      >
        <RSlider.Track className="relative h-4 grow rounded-full border-[3px] border-line bg-paper-2">
          <RSlider.Range className="absolute h-full rounded-full bg-cherry" />
        </RSlider.Track>
        <RSlider.Thumb
          {...(labelId ? { "aria-labelledby": labelId } : { "aria-label": "value" })}
          className="block size-8 cursor-grab rounded-full border-[3px] border-line bg-paper shadow-[0_3px_0_var(--line)] outline-none transition-transform duration-150 ease-boing hover:scale-110 focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-ring active:cursor-grabbing active:scale-95"
        />
      </RSlider.Root>
      <output className="w-20 shrink-0 text-right text-[1rem] font-extrabold tabular-nums">
        {value}
        {unit && <span className="ml-1 text-[0.82rem] font-bold text-ink-soft">{unit}</span>}
      </output>
    </div>
  );
}

/* ---------------------------------------------------------------------------- duration */

const UNITS = [
  { id: "s", label: "seconds", secs: 1 },
  { id: "m", label: "minutes", secs: 60 },
  { id: "h", label: "hours", secs: 3600 },
  { id: "d", label: "days", secs: 86400 },
] as const;
type UnitId = (typeof UNITS)[number]["id"];

function bestUnit(secs: number): UnitId {
  if (secs <= 0) return "m";
  for (const u of [...UNITS].reverse()) if (secs % u.secs === 0) return u.id;
  return "s";
}

/** a length of time, stored in seconds, shown in whichever unit reads best */
export function DurationInput({ value, onChange, max, compact, label }: { value: number; onChange: (secs: number) => void; max?: number; compact?: boolean; label?: string }) {
  const { labelId, disabled } = useRow();
  const [unit, setUnit] = useState<UnitId>(() => bestUnit(value));
  const secs = UNITS.find((u) => u.id === unit)?.secs ?? 60;

  // if the value changes from outside and no longer fits the unit, pick a unit that does
  useEffect(() => {
    if (value % secs !== 0) setUnit(bestUnit(value));
  }, [value, secs]);

  const shown = Math.round(value / secs);
  const [text, setText] = useState(String(shown));
  useEffect(() => setText(String(shown)), [shown]);
  const cap = max ?? 365 * 86400;
  const commit = (n: number, u = secs) => onChange(clamp((Number.isFinite(n) ? n : 0) * u, 0, cap));

  return (
    <div className="flex items-center gap-2">
      <input
        inputMode="numeric"
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value.replace(/\D/g, ""))}
        onBlur={() => commit(parseInt(text, 10))}
        onKeyDown={(e) => e.key === "Enter" && commit(parseInt(text, 10))}
        {...(label ? { "aria-label": label } : labelId ? { "aria-labelledby": labelId } : { "aria-label": "amount" })}
        className={cn(field, "text-center tabular-nums", compact ? "w-20" : "w-24")}
      />
      <SelectInput
        value={unit}
        onChange={(u) => {
          const next = UNITS.find((x) => x.id === u);
          if (!next) return;
          setUnit(next.id);
          commit(parseInt(text, 10), next.secs);
        }}
        options={UNITS.map((u) => [u.id, u.label] as const)}
        label="unit"
        className="min-w-0 flex-1"
      />
    </div>
  );
}

/* ---------------------------------------------------------------------------- select */

export function SelectInput({
  value,
  onChange,
  options,
  placeholder,
  className,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly (readonly [string, string])[];
  placeholder?: string;
  className?: string;
  label?: string;
}) {
  const { labelId, disabled } = useRow();
  return (
    <RSelect.Root value={value} onValueChange={onChange} disabled={disabled}>
      {/* a combobox is named by its label, never by what it shows: the chosen option is its value, which a screen reader reads on its own */}
      <RSelect.Trigger
        {...(label ? { "aria-label": label } : labelId ? { "aria-labelledby": labelId } : {})}
        className={cn(field, "flex cursor-pointer items-center justify-between gap-2 text-left data-[placeholder]:font-medium data-[placeholder]:text-ink-soft", className)}
      >
        <span className="min-w-0 truncate">
          <RSelect.Value placeholder={placeholder ?? "pick one"} />
        </span>
        <RSelect.Icon>
          <CaretUpDownIcon size={18} weight="bold" />
        </RSelect.Icon>
      </RSelect.Trigger>
      <RSelect.Portal>
        <RSelect.Content
          position="popper"
          sideOffset={8}
          collisionPadding={12}
          className="z-[95] w-[var(--radix-select-trigger-width)] min-w-[11rem] overflow-hidden rounded-2xl border-[3px] border-line bg-paper text-ink shadow-[0_6px_0_var(--line)] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <RSelect.Viewport className="max-h-[min(18rem,var(--radix-select-content-available-height))] p-1.5">
            {options.map(([v, l]) => (
              <RSelect.Item
                key={v}
                value={v}
                className="flex min-h-11 cursor-pointer select-none items-center justify-between gap-3 rounded-xl px-3 text-[0.98rem] font-bold outline-none data-[highlighted]:bg-t-butter data-[highlighted]:text-ink"
              >
                <RSelect.ItemText>{l}</RSelect.ItemText>
                <RSelect.ItemIndicator>
                  <CheckIcon size={16} weight="bold" />
                </RSelect.ItemIndicator>
              </RSelect.Item>
            ))}
          </RSelect.Viewport>
        </RSelect.Content>
      </RSelect.Portal>
    </RSelect.Root>
  );
}

/* ---------------------------------------------------------------------------- tags */

export function TagInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const { labelId, disabled } = useRow();
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const add = (raw: string) => {
    const parts = raw
      .split(/[,\n]/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p);
    onChange(next);
    setText("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(text);
    } else if (e.key === "Backspace" && !text && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div
      onClick={() => input.current?.focus()}
      className="flex min-h-12 cursor-text flex-wrap items-center gap-2 rounded-2xl border-[3px] border-line bg-paper px-2.5 py-2 shadow-[0_3px_0_var(--line)] focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-4 focus-within:outline-ring"
    >
      {value.map((t) => (
        <span key={t} className="inline-flex min-h-8 items-center gap-1 rounded-full border-[2.5px] border-line bg-t-butter py-0.5 pl-3 pr-1 text-[0.92rem] font-extrabold">
          {t}
          <button type="button" disabled={disabled} aria-label={`remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 hover:bg-paper">
            <XIcon size={13} weight="bold" />
          </button>
        </span>
      ))}
      <input
        ref={input}
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKey}
        onBlur={() => add(text)}
        placeholder={value.length ? "" : placeholder}
        {...(labelId ? { "aria-labelledby": labelId } : { "aria-label": "add" })}
        className="h-8 min-w-[8rem] flex-1 border-0 bg-transparent px-1.5 text-[1rem] font-bold text-ink outline-none placeholder:font-medium placeholder:text-ink-soft"
      />
    </div>
  );
}

/* ---------------------------------------------------------------------------- colour */

export const SWATCHES = ["#ff6b86", "#ffb347", "#ffd84d", "#6fd68a", "#5fb9ff", "#b49bff", "#ff9ecb", "#3a2822"] as const;

export function ColorInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { labelId, disabled } = useRow();
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const valid = (s: string) => /^#[0-9a-f]{6}$/i.test(s);
  return (
    <div className="flex flex-wrap items-center gap-2.5" role="radiogroup" {...(labelId ? { "aria-labelledby": labelId } : { "aria-label": "colour" })}>
      {SWATCHES.map((c) => {
        const on = c.toLowerCase() === value.toLowerCase();
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={c}
            disabled={disabled}
            onClick={() => onChange(c)}
            className={cn("grid size-10 cursor-pointer place-items-center rounded-full border-[3px] border-line p-0 shadow-[0_3px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5", on && "scale-110")}
            style={{ background: c, color: c === "#3a2822" ? "#fff1d4" : "#3a2822" }}
          >
            {on && <CheckIcon size={16} weight="bold" />}
          </button>
        );
      })}
      <input
        value={text}
        disabled={disabled}
        aria-label="hex colour"
        onChange={(e) => {
          setText(e.target.value);
          if (valid(e.target.value)) onChange(e.target.value);
        }}
        onBlur={() => setText(valid(text) ? text : value)}
        className={cn(field, "h-10 w-28 px-3 font-mono text-[0.9rem] font-medium uppercase", !valid(text) && "border-cherry-deep")}
        maxLength={7}
        spellCheck={false}
      />
    </div>
  );
}

/* ---------------------------------------------------------------------------- segmented */

/** a few options side by side, one of them picked */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border-[3px] border-line bg-paper-2 p-1 shadow-[0_3px_0_var(--line)]">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn("min-h-10 cursor-pointer rounded-full border-0 px-4 text-[0.95rem] font-extrabold transition-colors", value === v ? "bg-cherry text-on-accent" : "bg-transparent text-ink hover:bg-paper")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
