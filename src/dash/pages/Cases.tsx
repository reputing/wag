import { useMemo, useState } from "react";
import { Dialog } from "radix-ui";
import { ArrowCounterClockwiseIcon, GavelIcon, MagnifyingGlassIcon, TimerIcon, UserMinusIcon, WarningCircleIcon, XIcon, type Icon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { PageHeader, PersonAvatar, useDashTitle } from "@/dash/DashShell";
import { field } from "@/dash/kit/controls";
import { Chip, Empty } from "@/dash/kit/layout";
import { ago, casesFor } from "@/dash/sample";
import { useGuild } from "@/dash/store";
import type { CaseKind, SampleCase } from "@/dash/types";
import type { Tint } from "@/data/types";
import { useToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const KIND: Record<CaseKind, { label: string; tint: Tint; icon: Icon }> = {
  warn: { label: "warning", tint: "butter", icon: WarningCircleIcon },
  timeout: { label: "timeout", tint: "sky", icon: TimerIcon },
  kick: { label: "kick", tint: "peach", icon: UserMinusIcon },
  ban: { label: "ban", tint: "pink", icon: GavelIcon },
  unban: { label: "unban", tint: "mint", icon: ArrowCounterClockwiseIcon },
};

const COLS = "md:grid-cols-[4rem_7.5rem_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,2fr)_5.5rem]";
const PAGE = 12;

function KindChip({ kind }: { kind: CaseKind }) {
  const k = KIND[kind];
  return (
    <Chip tone={k.tint}>
      <k.icon size={14} weight="bold" />
      {k.label}
    </Chip>
  );
}

export default function Cases() {
  const g = useGuild();
  const { toast } = useToast();
  useDashTitle("cases");
  const all = useMemo(() => casesFor(g.id), [g.id]);
  const [kind, setKind] = useState<CaseKind | "all">("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<SampleCase | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: all.length };
    for (const x of all) c[x.kind] = (c[x.kind] ?? 0) + 1;
    return c;
  }, [all]);

  const needle = q.trim().toLowerCase();
  const rows = all.filter((c) => (kind === "all" || c.kind === kind) && (!needle || `${c.n} ${c.member.name} ${c.mod.name} ${c.reason} ${KIND[c.kind].label}`.toLowerCase().includes(needle)));
  const visible = rows.slice(0, shown);

  return (
    <>
      <PageHeader icon={GavelIcon} tint="pink" title="cases" sub="every warning, timeout, kick and ban pup has written down, newest first. sample cases for now." />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3.5">
        <label className="relative block">
          <span className="sr-only">search cases</span>
          <MagnifyingGlassIcon aria-hidden size={20} weight="bold" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setShown(PAGE);
            }}
            placeholder="search by member, mod, reason or case number"
            autoComplete="off"
            spellCheck={false}
            className={cn(field, "pl-12 [&::-webkit-search-cancel-button]:hidden")}
          />
        </label>
        <div role="radiogroup" aria-label="kind of case" className="scrollbar-none -mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {(["all", "warn", "timeout", "kick", "ban", "unban"] as const).map((k) => {
            const on = kind === k;
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setKind(k);
                  setShown(PAGE);
                }}
                className={cn("inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border-[3px] border-line px-4 text-[0.95rem] font-extrabold shadow-[0_3px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none", on ? "bg-cherry text-on-accent" : "bg-paper text-ink")}
              >
                {k === "all" ? "all" : KIND[k].label}
                <span className={cn("text-[0.8rem] tabular-nums", !on && "text-ink-soft")}>{counts[k] ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="sticker mt-5 overflow-hidden p-0" style={{ borderRadius: 28 }}>
        <div aria-hidden className={cn("hidden gap-4 border-b-[3px] border-line bg-paper-2 px-5 py-3 md:grid", COLS)}>
          {["case", "what", "member", "moderator", "reason", "when"].map((h) => (
            <span key={h} className="label">{h}</span>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="p-6">
            <Empty icon={MagnifyingGlassIcon} title="no cases like that.">
              try a different word, or show every kind again.
            </Empty>
          </div>
        ) : (
          <ul className="m-0 list-none p-0">
            {visible.map((c, i) => (
              <li key={c.n} className={cn("m-0", i > 0 && "border-t-[3px] border-dotted border-line/20")}>
                <button type="button" onClick={() => setOpen(c)} className={cn("grid w-full cursor-pointer gap-x-4 gap-y-2 border-0 bg-transparent px-4 py-3.5 text-left text-ink transition-colors hover:bg-paper-2 md:items-center md:px-5", COLS)}>
                  <span className="flex items-center justify-between gap-3 md:contents">
                    <span className="flex items-center gap-2.5">
                      <span className="font-mono text-[0.92rem] font-medium tabular-nums text-ink-soft">#{c.n}</span>
                      <span className="md:hidden"><KindChip kind={c.kind} /></span>
                    </span>
                    <span className="hidden md:block"><KindChip kind={c.kind} /></span>
                    <span className="text-[0.8rem] font-bold tabular-nums text-ink-soft md:hidden">{ago(c.ago)}</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <PersonAvatar name={c.member.name} tint={c.member.tint} size={30} />
                    <span className="min-w-0 truncate text-[1rem] font-extrabold">{c.member.name}</span>
                    <span className="truncate text-[0.88rem] font-bold text-ink-soft md:hidden">by {c.mod.name}</span>
                  </span>
                  <span className="hidden min-w-0 truncate text-[0.95rem] font-bold md:block">{c.mod.name}</span>
                  <span className="min-w-0 text-[0.95rem] font-medium leading-snug text-ink-soft md:truncate">{c.reason}{c.length ? ` · ${c.length}` : ""}</span>
                  <span className="hidden text-[0.85rem] font-bold tabular-nums text-ink-soft md:block">{ago(c.ago)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {rows.length > shown && (
        <div className="mt-5 text-center">
          <Button onClick={() => setShown((n) => n + PAGE)}>show {Math.min(PAGE, rows.length - shown)} more</Button>
        </div>
      )}
      <p className="m-0 mt-4 text-center text-[0.85rem] font-medium text-ink-soft">showing {visible.length} of {rows.length}. sample cases, written fresh for each server.</p>

      <Dialog.Root open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] bg-[rgb(58_40_34/0.4)] backdrop-blur-[4px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <Dialog.Content aria-describedby={undefined} className="sticker fixed left-1/2 top-1/2 z-[71] max-h-[90dvh] w-[min(94vw,30rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-6 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95" style={{ borderRadius: 30 }}>
            {open && (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Dialog.Title className="m-0 font-display text-[1.7rem] leading-tight">case #{open.n}</Dialog.Title>
                    <div className="mt-2"><KindChip kind={open.kind} /></div>
                  </div>
                  <Dialog.Close aria-label="close" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-[3px] border-line bg-paper shadow-[0_3px_0_var(--line)]">
                    <XIcon size={20} weight="bold" />
                  </Dialog.Close>
                </div>
                <dl className="m-0 mt-5 grid gap-3.5">
                  {[
                    ["member", open.member.name],
                    ["moderator", open.mod.name],
                    ["reason", open.reason],
                    ...(open.length ? [["length", open.length]] : []),
                    ["when", `${ago(open.ago)}`],
                  ].map(([k, v]) => (
                    <div key={k} className="grid gap-0.5 border-t-[3px] border-dotted border-line/20 pt-3 first:border-0 first:pt-0">
                      <dt className="label">{k}</dt>
                      <dd className="m-0 text-[1.05rem] font-extrabold leading-snug">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button onClick={() => toast("sample case, so nothing was changed.", "paw")}>edit the reason</Button>
                  <Button tone="cherry" onClick={() => toast("sample case, so nothing was undone.", "paw")}>
                    undo this
                  </Button>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
