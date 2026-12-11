import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowCounterClockwiseIcon, CopyIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { PageHead } from "@/components/ui/PageHead";
import { Reveal } from "@/components/ui/Reveal";
import { MessageBuilder } from "@/dash/kit/message";
import type { MessageValue } from "@/dash/types";
import { store } from "@/lib/storage";
import { useTitle } from "@/lib/title";
import { useToast } from "@/lib/toast";

const KEY = "pup:embed";

const START: MessageValue = {
  content: "game night is on.",
  embed: true,
  title: "friday at 8pm",
  description: "bring snacks and a friend. we start in #events and move to voice at 8:15.",
  color: "#ff6b86",
  footer: "see you there",
  button: "",
};

function isMessage(v: unknown): v is MessageValue {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.content === "string" && typeof o.embed === "boolean" && typeof o.title === "string" && typeof o.description === "string" && typeof o.color === "string" && typeof o.footer === "string";
}

function saved(): MessageValue {
  try {
    const raw = store.get(KEY);
    const v: unknown = raw ? JSON.parse(raw) : null;
    return isMessage(v) ? { ...v, button: "" } : START;
  } catch {
    return START;
  }
}

/** the message the way discord's api wants it: `content` and `embeds`, with the colour as a number */
export function toDiscord(v: MessageValue): { content?: string; embeds?: Record<string, unknown>[] } {
  const out: { content?: string; embeds?: Record<string, unknown>[] } = {};
  if (v.content.trim()) out.content = v.content;
  if (v.embed && (v.title.trim() || v.description.trim() || v.footer.trim())) {
    const color = /^#[0-9a-f]{6}$/i.test(v.color) ? parseInt(v.color.slice(1), 16) : 0xff6b86;
    out.embeds = [
      {
        ...(v.title.trim() ? { title: v.title } : {}),
        ...(v.description.trim() ? { description: v.description } : {}),
        color,
        ...(v.footer.trim() ? { footer: { text: v.footer } } : {}),
      },
    ];
  }
  return out;
}

export default function EmbedTool() {
  useTitle("embed builder", { description: "build a discord message with an embed, see it the way discord shows it, and copy the json. no login, nothing leaves your browser." });
  const { toast } = useToast();
  const [value, setValue] = useState<MessageValue>(saved);

  // the draft survives a reload, in this browser only
  useEffect(() => {
    store.set(KEY, JSON.stringify(value));
  }, [value]);

  const json = useMemo(() => {
    const out = toDiscord(value);
    return Object.keys(out).length ? JSON.stringify(out, null, 2) : "{}";
  }, [value]);

  const copy = () => {
    navigator.clipboard
      .writeText(json)
      .then(() => toast("copied the json.", "ok"))
      .catch(() => toast("could not copy that. select the box and copy it by hand.", "warn"));
  };

  return (
    <>
      <PageHead title="embed builder">write a message, see it the way discord shows it, then copy the json. no login, and nothing leaves your browser.</PageHead>

      <div className="wrap pb-24 [--w:68rem]">
        <Reveal className="sticker p-5 sm:p-7">
          <MessageBuilder value={value} onChange={setValue} vars={[]} buttons={false} />
        </Reveal>

        <Reveal className="sticker mt-8 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="m-0 text-[clamp(1.6rem,3vw,2.1rem)]">the json</h2>
            <div className="flex flex-wrap gap-2.5">
              <Button size="sm" onClick={() => setValue(START)}>
                <ArrowCounterClockwiseIcon size={18} weight="bold" />
                start over
              </Button>
              <Button tone="cherry" size="sm" onClick={copy}>
                <CopyIcon size={18} weight="bold" />
                copy json
              </Button>
            </div>
          </div>
          <pre tabIndex={0} aria-label="discord message json" className="mb-0 mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-2xl border-[3px] border-line bg-paper-2 p-4 font-mono text-[0.9rem] leading-relaxed">
            {json}
          </pre>
          <p className="m-0 mt-4 text-[1rem] text-ink-soft">
            post it to a webhook url, or send it to discord’s create message route from any script. to send it with pup instead, the{" "}
            <Link to="/docs/variables" className="font-extrabold text-ink underline decoration-[3px] underline-offset-4">
              variables and embeds guide
            </Link>{" "}
            shows the commands.
          </p>
        </Reveal>
      </div>
    </>
  );
}
