import { PawPrintIcon } from "@phosphor-icons/react";
import { useConfig } from "@/lib/config";
import { useToast } from "@/lib/toast";
import { Button, ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/** "fetch wag": the real invite once the bot exists, a friendly "not yet" until then.
 *  The switch lives in the Worker (DISCORD_CLIENT_ID), so no rebuild is needed to flip it. */
export function FetchButton({
  size = "md",
  tone = "cherry",
  label = "fetch wag",
  className,
}: {
  size?: "sm" | "md" | "lg";
  tone?: "cherry" | "sun" | "paper";
  label?: string;
  className?: string;
}) {
  const { invite } = useConfig();
  const { toast } = useToast();

  if (invite) {
    return (
      <ButtonLink href="/invite" tone={tone} size={size} className={className}>
        <PawPrintIcon size={size === "lg" ? 24 : 20} weight="fill" />
        {label}
      </ButtonLink>
    );
  }

  return (
    <Button
      tone={tone}
      size={size}
      className={cn(className)}
      onClick={() => toast("wag is still in the doghouse. the real button lands here the moment it is ready.", "paw")}
      aria-describedby={undefined}
    >
      <PawPrintIcon size={size === "lg" ? 24 : 20} weight="fill" />
      {label}
    </Button>
  );
}
