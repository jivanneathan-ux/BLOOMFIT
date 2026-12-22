import { cn } from "@/lib/utils";

const initialOf = (name: string) => {
  const letter = [...name].find((character) => /\p{L}/u.test(character));
  return letter ? letter.toUpperCase() : "✿";
};

/** Signed links expire, so photos are plain images and never cached by the image optimiser. */
export function Avatar({ name, url, className }: { name: string; url: string | null; className?: string }) {
  return (
    <span
      className={cn(
        "numeral grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-linear-to-br from-petal to-lavender text-xl text-foreground ring-3 ring-card",
        className,
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`${name}'s photo`} className="size-full object-cover" />
      ) : (
        <span aria-hidden>{initialOf(name)}</span>
      )}
    </span>
  );
}
