"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

const retried = new Set<string>();

/**
 * A photo behind a link that stops working after a few minutes. When it has expired, the
 * page is asked once for a fresh one.
 */
export function PrivateImage({
  url,
  alt,
  className,
}: {
  url: string | null;
  alt: string;
  className?: string;
}) {
  const router = useRouter();
  const [failed, setFailed] = useState<string | null>(null);
  if (!url || failed === url) {
    return (
      <span className={cn("grid place-items-center bg-muted text-muted-foreground", className)}>
        <ImageOff className="size-6" aria-hidden />
        <span className="sr-only">{alt}, not available right now</span>
      </span>
    );
  }
  return (
    // Signed links must not pass through the image optimiser, which would keep a copy.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => {
        setFailed(url);
        const file = url.split("?")[0];
        if (retried.has(file)) return;
        retried.add(file);
        router.refresh();
      }}
      className={cn("object-cover", className)}
    />
  );
}
