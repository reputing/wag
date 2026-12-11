import { Fragment, useRef, type ReactNode } from "react";
import { BrandMark } from "@/components/Mascot";
import { Switch } from "@/components/ui/Switch";
import { ColorInput, TextArea, field } from "@/dash/kit/controls";
import { useRow } from "@/dash/kit/layout";
import type { MessageValue } from "@/dash/types";
import { cn } from "@/lib/utils";

/** what the {variables} become in the preview. The real bot fills them in with the real member and server. */
export const SAMPLE_VARS: Readonly<Record<string, string>> = {
  user: "@mochi",
  "user.name": "mochi",
  server: "mochi’s den",
  "server.members": "1,284",
  count: "1,285th",
  level: "12",
  xp: "3,420",
  streamer: "mochi_plays",
  title: "late night cozy stream",
  url: "twitch.tv/mochi_plays",
  channel: "#general",
};

const VAR_HINT: Readonly<Record<string, string>> = {
  user: "mentions the member",
  "user.name": "their name, no mention",
  server: "the server’s name",
  "server.members": "how many people are in it",
  count: "which member they are",
  level: "the level they reached",
  xp: "their total xp",
  streamer: "who went live",
  title: "the stream or video title",
  url: "the link",
  channel: "a channel",
};

export const fill = (text: string): string => text.replace(/\{([\w.]+)\}/g, (m, k: string) => SAMPLE_VARS[k] ?? m);

export const EMPTY_MESSAGE: MessageValue = { content: "", embed: false, title: "", description: "", color: "#ff6b86", footer: "", button: "" };

/** mentions and channels get the little tinted pill they have in a real chat */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(@[\w.]+|#[\w-]+|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={i} className="font-extrabold">{p.slice(2, -2)}</strong>;
        if (/^[@#][\w.-]+$/.test(p)) return <span key={i} className="rounded-md bg-t-sky px-1 font-extrabold text-ink">{p}</span>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

/** the message as people will see it, in the same bubble style as the chat on the front page */
export function MessagePreview({ value, name = "pup", avatar, className }: { value: MessageValue; name?: string; avatar?: ReactNode; className?: string }) {
  const content = fill(value.content);
  const title = fill(value.title);
  const description = fill(value.description);
  const footer = fill(value.footer);
  const hasEmbed = value.embed && (title || description || footer);
  const nothing = !content && !hasEmbed && !value.button;
  return (
    <div className={cn("rounded-2xl border-[3px] border-line bg-paper p-4 shadow-[0_3px_0_var(--line)]", className)}>
      <div className="flex gap-3">
        {avatar ?? <BrandMark size={42} />}
        <div className="min-w-0 flex-1">
          <p className="m-0 flex flex-wrap items-center gap-x-2 text-[0.98rem] font-extrabold leading-tight">
            {name}
            <span className="rounded-md border-2 border-line bg-cherry px-1.5 py-px text-[0.68rem] font-bold leading-snug text-on-accent">bot</span>
            <span className="text-[0.78rem] font-medium text-ink-soft">just now</span>
          </p>
          {nothing && <p className="m-0 mt-1 text-[0.95rem] font-semibold italic text-ink-soft">an empty message. write something and it shows up here.</p>}
          {content && <p className="m-0 mt-0.5 whitespace-pre-line break-words text-[0.98rem] font-semibold leading-relaxed"><Inline text={content} /></p>}
          {hasEmbed && (
            <div className="mt-1.5 max-w-[34rem] overflow-hidden rounded-2xl border-[2.5px] border-line bg-paper-2" style={{ borderLeft: `7px solid ${value.color}` }}>
              <div className="grid gap-1.5 px-3.5 py-3">
                {title && <p className="m-0 break-words text-[1.02rem] font-extrabold leading-snug"><Inline text={title} /></p>}
                {description && <p className="m-0 whitespace-pre-line break-words text-[0.96rem] font-semibold leading-relaxed text-ink-soft"><Inline text={description} /></p>}
                {footer && <p className="m-0 mt-0.5 break-words text-[0.8rem] text-ink-soft">{footer}</p>}
              </div>
            </div>
          )}
          {value.button && (
            <div className="mt-2">
              <span className="inline-flex min-h-9 items-center rounded-full border-[2.5px] border-line bg-cherry px-4 text-[0.88rem] font-extrabold text-on-accent shadow-[0_3px_0_var(--line)]">{fill(value.button)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type FieldKey = "content" | "title" | "description" | "footer" | "button";

/** the editor: text, an optional embed, a button, and a row of variables that drop into whatever you last typed in */
export function MessageBuilder({ value, onChange, vars, plain, buttons = true, preview = "side", name }: { value: MessageValue; onChange: (v: MessageValue) => void; vars: readonly string[]; plain?: boolean; buttons?: boolean; preview?: "side" | "below"; name?: string }) {
  const { disabled } = useRow();
  const els = useRef<Partial<Record<FieldKey, HTMLInputElement | HTMLTextAreaElement | null>>>({});
  const last = useRef<FieldKey>("content");
  const set = (patch: Partial<MessageValue>) => onChange({ ...value, ...patch });

  const insert = (token: string) => {
    const key = last.current;
    const el = els.current[key];
    const text = value[key];
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const next = text.slice(0, start) + token + text.slice(end);
    set({ [key]: next } as Partial<MessageValue>);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const input = (key: Exclude<FieldKey, "content" | "description">, label: string, placeholder: string, max: number) => (
    <label className="grid gap-1.5">
      <span className="label">{label}</span>
      <input
        ref={(el) => void (els.current[key] = el)}
        value={value[key]}
        disabled={disabled}
        maxLength={max}
        placeholder={placeholder}
        onFocus={() => void (last.current = key)}
        onChange={(e) => set({ [key]: e.target.value } as Partial<MessageValue>)}
        className={field}
      />
    </label>
  );

  const form = (
    <div className="grid min-w-0 gap-4">
      <label className="grid gap-1.5">
        <span className="label">message text</span>
        <TextArea label="message text" value={value.content} onChange={(v) => set({ content: v })} rows={3} max={2000} placeholder="what pup says" refEl={(el) => void (els.current.content = el)} onFocus={() => void (last.current = "content")} />
      </label>

      {!plain && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border-[3px] border-line bg-paper-2 px-4 py-3">
          <span id="embed-switch" className="text-[1rem] font-extrabold">add an embed</span>
          <Switch checked={value.embed} disabled={disabled} onCheckedChange={(v) => set({ embed: v })} aria-labelledby="embed-switch" />
        </div>
      )}

      {!plain && value.embed && (
        <div className="grid gap-4 rounded-2xl border-[3px] border-line bg-paper-2 p-4">
          {input("title", "embed title", "a short title", 256)}
          <label className="grid gap-1.5">
            <span className="label">embed text</span>
            <TextArea label="embed text" value={value.description} onChange={(v) => set({ description: v })} rows={4} max={4000} placeholder="the main text" refEl={(el) => void (els.current.description = el)} onFocus={() => void (last.current = "description")} />
          </label>
          <div className="grid gap-1.5">
            <span className="label">strip colour</span>
            <ColorInput value={value.color} onChange={(c) => set({ color: c })} />
          </div>
          {input("footer", "footer", "small print under the embed", 256)}
        </div>
      )}

      {buttons && input("button", "button under the message", "leave empty for no button", 40)}

      {vars.length > 0 && (
        <div>
          <p className="label m-0 mb-2">drop in a variable</p>
          <div className="flex flex-wrap gap-2">
            {vars.map((v) => (
              <button
                key={v}
                type="button"
                disabled={disabled}
                title={VAR_HINT[v]}
                onClick={() => insert(`{${v}}`)}
                className="inline-flex min-h-10 cursor-pointer items-center rounded-full border-[2.5px] border-line bg-t-butter px-3 font-mono text-[0.86rem] font-medium text-ink shadow-[0_2px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              >
                {`{${v}}`}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const view = (
    <div className={cn("min-w-0", preview === "side" && "lg:sticky lg:top-24 lg:self-start")}>
      <p className="label m-0 mb-2">how it looks</p>
      <MessagePreview value={value} {...(name ? { name } : {})} />
      <p className="m-0 mt-2 text-[0.84rem] font-medium text-ink-soft">sample names and numbers, so you can see the shape.</p>
    </div>
  );

  return <div className={cn("grid gap-5", preview === "side" && "lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]")}>{form}{view}</div>;
}
