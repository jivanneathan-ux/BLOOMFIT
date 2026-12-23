import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageMessage } from "./page-message";

/** For addresses that lead nowhere, such as a workout that was deleted. */
export function NothingHere() {
  return (
    <PageMessage
      art={
        <Image
          src="/art/bouquet.webp"
          alt=""
          width={900}
          height={1080}
          sizes="200px"
          className="mx-auto h-52 w-auto"
        />
      }
      title="Nothing grows here"
      action={
        <Button asChild size="lg">
          <Link href="/home">Take me home</Link>
        </Button>
      }
    >
      This page may have moved, or it was removed.
    </PageMessage>
  );
}
