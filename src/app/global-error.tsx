"use client";

import { FULL_PAGE } from "@/components/shared/page-message";
import { Trouble } from "@/components/shared/trouble";
import "./globals.css";

/** The last resort, when even the frame around every page fails. It brings its own document. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body>
        <title>BLOOMFIT</title>
        <main className={FULL_PAGE}>
          <Trouble />
        </main>
      </body>
    </html>
  );
}
