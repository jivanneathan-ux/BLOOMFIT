import { Pinky } from "@/components/illustrations/pinky";
import { cn } from "@/lib/utils";

const initialOf = (name: string) => {
  const letter = [...name].find((character) => /\p{L}/u.test(character));
  return letter ? letter.toUpperCase() : "✿";
};

/**
 * Signed links expire, so photos are plain images and never cached by the image optimiser.
 * `pinky` gives her Pinky's face instead of an initial until she adds a photo of her own.
 */
export function Avatar({
  name,
  url,
  pinky = false,
  className,
}: {
  name: string;
  url: string | null;
  pinky?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "numeral relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-linear-to-br from-petal to-lavender text-xl text-foreground ring-3 ring-card",
        className,
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`${name}'s photo`} className="size-full object-cover" />
      ) : pinky ? (
        <Pinky variant="face" className="size-full rounded-none shadow-none" sizes="112px" />
      ) : (
        <span aria-hidden>{initialOf(name)}</span>
      )}
    </span>
  );
}
