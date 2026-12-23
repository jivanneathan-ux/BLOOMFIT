"use client";

import * as React from "react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative inline-flex h-8 w-13 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-300 ease-petal outline-none",
        "after:absolute after:-inset-2 after:content-['']",
        "focus-visible:ring-4 focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-50",
        "data-[state=checked]:bg-primary data-[state=unchecked]:bg-foreground/22",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-7 rounded-full bg-white shadow-sm transition-transform duration-300 ease-petal data-[state=checked]:translate-x-5 dark:data-[state=checked]:bg-[#35202e]" />
    </SwitchPrimitive.Root>
  );
}

/** A labelled row with a switch. The whole text acts as the label. */
function SwitchRow({
  label,
  description,
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  label: React.ReactNode;
  description?: React.ReactNode;
}) {
  const id = React.useId();
  return (
    <div className={cn("flex items-center justify-between gap-4 py-3", className)}>
      <label htmlFor={id} className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {description ? (
          <span className="block text-[0.8125rem] text-muted-foreground">{description}</span>
        ) : null}
      </label>
      <Switch id={id} {...props} />
    </div>
  );
}

export { Switch, SwitchRow };
