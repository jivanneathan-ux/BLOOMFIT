"use client";

import * as React from "react";
import { Label as LabelPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/* 16px text on touch screens stops iOS from zooming in when a field is focused. */
const controlClasses = cn(
  "w-full min-w-0 rounded-lg border border-input bg-card px-4 text-base text-foreground sm:text-[0.9375rem]",
  "transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground/70",
  "focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/25",
  "disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-destructive/20",
);

function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return <input data-slot="input" type={type} className={cn(controlClasses, "h-12", className)} {...props} />;
}

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        controlClasses,
        "field-sizing-content min-h-24 resize-none py-3 leading-relaxed",
        className,
      )}
      {...props}
    />
  );
}

/** A native select on purpose: the iPhone wheel picker is hard to beat. */
function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="select"
        className={cn(controlClasses, "h-12 appearance-none pr-10", className)}
        {...props}
      >
        {children}
      </select>
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn("text-[0.8125rem] font-semibold text-foreground", className)}
      {...props}
    />
  );
}

interface FieldProps {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  /** Unit shown inside the field, such as "kg". */
  suffix?: string;
  className?: string;
  optional?: boolean;
  children: React.ReactElement<
    React.InputHTMLAttributes<HTMLInputElement> & {
      id?: string;
      "aria-invalid"?: boolean;
      "aria-describedby"?: string;
    }
  >;
}

/** Connects a label, hint and error message to one control for screen readers. */
function Field({ label, hint, error, suffix, className, optional, children }: FieldProps) {
  const id = React.useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id} className="flex items-baseline justify-between gap-2">
        <span>{label}</span>
        {optional ? <span className="text-xs font-normal text-muted-foreground">Optional</span> : null}
      </Label>
      <div className="relative">
        {React.cloneElement(children, {
          id,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy,
          className: cn(children.props.className, suffix && "pr-14"),
        })}
        {suffix ? (
          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-muted-foreground">
            {suffix}
          </span>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-[0.8125rem] font-medium text-destructive">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="text-[0.8125rem] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export { Field, Input, Label, Select, Textarea };
