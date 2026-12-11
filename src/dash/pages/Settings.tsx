import { AlertDialog } from "radix-ui";
import { ArrowCounterClockwiseIcon, CopySimpleIcon, DownloadSimpleIcon, GearSixIcon, ShieldCheckIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { PageHeader, useDashTitle } from "@/dash/DashShell";
import { ColorInput, SelectInput, TextInput, Toggle } from "@/dash/kit/controls";
import { Health } from "@/dash/kit/health";
import { Panel, Row } from "@/dash/kit/layout";
import { useDash, useGeneral } from "@/dash/store";
import { useToast } from "@/lib/toast";

const ZONES: readonly (readonly [string, string])[] = [
  ["utc", "utc"],
  ["america/new_york", "new york"],
  ["america/chicago", "chicago"],
  ["america/los_angeles", "los angeles"],
  ["europe/london", "london"],
  ["europe/paris", "paris"],
  ["asia/tokyo", "tokyo"],
  ["australia/sydney", "sydney"],
];

export default function Settings() {
  const { guild: g, general, set } = useGeneral();
  const d = useDash();
  const { toast } = useToast();
  useDashTitle("settings");

  const prefix = typeof general.prefix === "string" ? general.prefix : ",";
  const zone = typeof general.timezone === "string" ? general.timezone : "utc";
  const color = typeof general.embedColor === "string" ? general.embedColor : "#ff6b86";

  const json = () => d.exportJson(g.id);
  const copy = () => {
    navigator.clipboard
      .writeText(json())
      .then(() => toast("copied the saved settings.", "ok"))
      .catch(() => toast("could not copy that. use download instead.", "warn"));
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([json()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `pup-${g.id}-settings.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader icon={GearSixIcon} tint="lilac" title="settings" sub={`how pup behaves everywhere in ${g.name}, whichever toy is doing the talking.`} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <Panel icon={SlidersHorizontalIcon} tint="sky" title="the basics">
          <Row label="text command prefix" hint="what members type before a command. up to three characters." layout="side">
            <TextInput value={prefix} onChange={(v) => set("prefix", v.slice(0, 3))} max={3} mono placeholder="," />
          </Row>
          <Row label="slash commands" hint="let members use / commands as well as the prefix." layout="inline">
            <Toggle checked={general.slash === true} onChange={(v) => set("slash", v)} />
          </Row>
          <Row label="timezone" hint="used for birthdays, scheduled messages and the times in logs." layout="side">
            <SelectInput value={zone} onChange={(v) => set("timezone", v)} options={ZONES} />
          </Row>
          <Row label="embed colour" hint="the strip on pup’s replies, unless a toy sets its own." layout="stack">
            <ColorInput value={color} onChange={(v) => set("embedColor", v)} />
          </Row>
        </Panel>

        <Panel icon={ShieldCheckIcon} tint="mint" title="permissions" hint="what pup can and cannot do in this server right now">
          <div className="mt-2">
            <Health g={g} />
          </div>
        </Panel>

        <Panel icon={DownloadSimpleIcon} tint="butter" title="take your settings with you" hint="a copy of everything saved for this server, as a file.">
          <div className="mt-3 flex flex-wrap gap-3">
            <Button onClick={copy}>
              <CopySimpleIcon size={18} weight="bold" />
              copy as json
            </Button>
            <Button onClick={download}>
              <DownloadSimpleIcon size={18} weight="bold" />
              download the file
            </Button>
          </div>
        </Panel>

        <Panel icon={ArrowCounterClockwiseIcon} tint="peach" title="start over" hint="put every toy and setting of this server back to how it began.">
          <div className="mt-3">
            <AlertDialog.Root>
              <AlertDialog.Trigger asChild>
                <Button tone="cherry">reset this server</Button>
              </AlertDialog.Trigger>
              <AlertDialog.Portal>
                <AlertDialog.Overlay className="fixed inset-0 z-[70] bg-[rgb(58_40_34/0.4)] backdrop-blur-[4px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                <AlertDialog.Content className="sticker fixed left-1/2 top-1/2 z-[71] w-[min(94vw,28rem)] -translate-x-1/2 -translate-y-1/2 p-6 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95" style={{ borderRadius: 30 }}>
                  <AlertDialog.Title className="m-0 font-display text-[1.6rem] leading-tight">reset {g.name}?</AlertDialog.Title>
                  <AlertDialog.Description className="m-0 mt-2 text-[1.02rem] text-ink-soft">every toy goes back to its starting setup and anything you changed here is forgotten. this is a sample server, so nothing real is lost.</AlertDialog.Description>
                  <div className="mt-6 flex flex-wrap justify-end gap-3">
                    <AlertDialog.Cancel asChild>
                      <Button>keep my settings</Button>
                    </AlertDialog.Cancel>
                    <AlertDialog.Action asChild>
                      <Button
                        tone="cherry"
                        onClick={() => {
                          d.resetGuild(g.id);
                          toast("back to how it started.", "paw");
                        }}
                      >
                        reset it
                      </Button>
                    </AlertDialog.Action>
                  </div>
                </AlertDialog.Content>
              </AlertDialog.Portal>
            </AlertDialog.Root>
          </div>
        </Panel>
      </div>
    </>
  );
}
