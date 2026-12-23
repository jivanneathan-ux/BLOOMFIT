import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap",
    "transition-[transform,background-color,color,box-shadow,opacity] duration-200 ease-petal active:scale-[0.97]",
    "outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
    "disabled:pointer-events-none disabled:opacity-55 aria-busy:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.15em]",
  ],
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground shadow-card hover:bg-primary/92",
        soft: "bg-secondary text-secondary-foreground hover:bg-petal",
        lavender: "bg-accent text-accent-foreground hover:brightness-[0.97]",
        outline: "border border-input bg-card text-foreground hover:bg-muted",
        ghost: "text-foreground hover:bg-foreground/6",
        danger: "bg-destructive text-white hover:bg-destructive/90 dark:text-[#35202e]",
        link: "h-auto rounded-md px-0 text-rose-ink underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-4 text-[0.8125rem]",
        md: "h-11 px-5 text-sm",
        lg: "h-13 px-7 text-base",
        icon: "size-11 text-lg",
        "icon-sm": "size-9 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Shows a spinner and blocks a second tap while keeping the label readable. */
    pending?: boolean;
  };

function Button({
  className,
  variant,
  size,
  asChild = false,
  pending = false,
  children,
  type,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return (
      <Slot.Root data-slot="button" className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      data-slot="button"
      type={type ?? "button"}
      className={classes}
      aria-busy={pending || undefined}
      {...props}
      disabled={props.disabled || pending}
    >
      {pending ? <PetalSpinner /> : null}
      {children}
    </button>
  );
}

function PetalSpinner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("size-[1.15em] animate-spin [animation-duration:1.6s]", className)}
      aria-hidden
    >
      {[0, 60, 120, 180, 240, 300].map((angle, index) => (
        <ellipse
          key={angle}
          cx="12"
          cy="5.6"
          rx="2.5"
          ry="4"
          fill="currentColor"
          opacity={0.25 + index * 0.13}
          transform={`rotate(${angle} 12 12)`}
        />
      ))}
    </svg>
  );
}

export { Button, buttonVariants, PetalSpinner };
