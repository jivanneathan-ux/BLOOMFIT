"use client";

import * as React from "react";
import { RadioGroup } from "radix-ui";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
}

/** iOS-style segmented control. A radio group underneath, so arrow keys work. */
function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  name,
}: {
  value: T;
  onChange: (value: T) => void;
  options: readonly SegmentedOption<T>[];
  label: string;
  className?: string;
  name?: string;
}) {
  return (
    <RadioGroup.Root
      value={value}
      onValueChange={(next) => onChange(next as T)}
      aria-label={label}
      name={name}
      className={cn("flex gap-1 rounded-full bg-foreground/6 p-1", className)}
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className={cn(
            "flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 truncate rounded-full px-3 text-[0.8125rem] font-semibold text-muted-foreground",
            "transition-colors duration-200 outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
            "data-[state=checked]:bg-thumb data-[state=checked]:text-foreground data-[state=checked]:shadow-card",
          )}
        >
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

/** Wrapping pills for longer sets of choices. */
function PillGroup<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: readonly SegmentedOption<T>[];
  label: string;
  className?: string;
}) {
  return (
    <RadioGroup.Root
      value={value}
      onValueChange={(next) => onChange(next as T)}
      aria-label={label}
      className={cn("flex flex-wrap gap-2", className)}
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className={cn(
            "flex h-10 items-center gap-1.5 rounded-full border border-input bg-card px-4 text-[0.8125rem] font-semibold text-muted-foreground",
            "transition-colors duration-200 outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
            "data-[state=checked]:border-transparent data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
          )}
        >
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

export { PillGroup, Segmented };
