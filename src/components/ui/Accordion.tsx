import { Accordion as A } from "radix-ui";
import { PlusIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export const Accordion = A.Root;

/** a flat row on a dotted rule, like a list in a notebook. Not another card. */
export function AccordionItem({ className, ...props }: React.ComponentProps<typeof A.Item>) {
  return <A.Item className={cn("border-b-[3px] border-dotted border-line/25 first:border-t-[3px]", className)} {...props} />;
}

export function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof A.Trigger>) {
  return (
    <A.Header className="m-0">
      <A.Trigger
        className={cn(
          "group flex min-h-16 w-full cursor-pointer items-center justify-between gap-5 bg-transparent py-4 text-left font-display text-[clamp(1.2rem,2.2vw,1.5rem)] leading-tight transition-colors hover:text-cherry-deep data-[state=open]:text-cherry-deep",
          className,
        )}
        {...props}
      >
        <span>{children}</span>
        <span className="grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-line bg-paper text-ink shadow-[0_3px_0_var(--line)] transition-[transform,background-color] duration-300 ease-boing group-data-[state=open]:rotate-[135deg] group-data-[state=open]:bg-cherry group-data-[state=open]:text-on-accent">
          <PlusIcon size={18} weight="bold" />
        </span>
      </A.Trigger>
    </A.Header>
  );
}

export function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof A.Content>) {
  return (
    <A.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down" {...props}>
      <div className={cn("max-w-[40rem] pb-6 pr-14 text-[1.06rem] text-ink-soft", className)}>{children}</div>
    </A.Content>
  );
}
