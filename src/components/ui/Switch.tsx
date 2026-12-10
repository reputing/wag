import { Switch as RadixSwitch } from "radix-ui";
import { cn } from "@/lib/utils";

/** a chunky on/off toggle. The thumb overshoots a little when it lands. */
export function Switch({ className, ...props }: React.ComponentProps<typeof RadixSwitch.Root>) {
  return (
    <RadixSwitch.Root
      className={cn(
        "relative inline-flex h-9 w-[3.7rem] shrink-0 cursor-pointer items-center rounded-full border-[3px] border-line bg-paper-2 p-[3px] shadow-[0_3px_0_var(--line)] transition-colors data-[state=checked]:bg-cherry",
        className,
      )}
      {...props}
    >
      <RadixSwitch.Thumb className="block size-6 rounded-full border-[2.5px] border-line bg-paper shadow-[0_2px_0_var(--line)] transition-transform duration-300 ease-boing data-[state=checked]:translate-x-[1.55rem]" />
    </RadixSwitch.Root>
  );
}
