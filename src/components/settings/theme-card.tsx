"use client";

import { useOptimistic } from "react";
import { Moon, Smartphone, Sun } from "lucide-react";
import { ThemeSync } from "@/components/layout/theme-sync";
import { Card, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { useAction } from "@/hooks/use-action";
import { saveTheme } from "@/lib/actions/settings";
import type { Theme } from "@/lib/validation/schemas";

export function ThemeCard({ theme: saved }: { theme: Theme }) {
  const { run } = useAction();
  const [theme, choose] = useOptimistic(saved);
  return (
    <Card>
      <CardHeader title="Appearance" />
      <Segmented<Theme>
        label="Appearance"
        value={theme}
        onChange={(next) =>
          run(() => {
            choose(next);
            return saveTheme(next);
          })
        }
        options={[
          {
            value: "light",
            label: (
              <>
                <Sun className="size-4" aria-hidden /> Light
              </>
            ),
          },
          {
            value: "night",
            label: (
              <>
                <Moon className="size-4" aria-hidden /> Lavender
              </>
            ),
          },
          {
            value: "auto",
            label: (
              <>
                <Smartphone className="size-4" aria-hidden /> Phone
              </>
            ),
          },
        ]}
      />
      <p className="mt-3 text-[0.8125rem] text-muted-foreground">
        {theme === "auto"
          ? "Follows your phone's light and dark mode."
          : theme === "night"
            ? "Soft lavender, easy on the eyes at night."
            : "Warm cream and blush, all day long."}
      </p>
      <ThemeSync theme={theme} />
    </Card>
  );
}
