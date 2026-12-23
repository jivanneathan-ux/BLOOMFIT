"use client";

import { useState } from "react";
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm";
import { Field, Select } from "@/components/ui/field";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { deleteMeasurement } from "@/lib/actions/progress";
import { formatDate, type IsoDate } from "@/lib/dates";
import { CONTEXT_OPTIONS, METRICS, METRIC_INFO, signed, type Measurement } from "@/lib/progress";
import { compactNumber, round } from "@/lib/utils";
import { MeasurementForm } from "./measurement-form";

const SHOWN = 6;
const contextLabel = (value: string) =>
  CONTEXT_OPTIONS.find((option) => option.value === value)?.label ?? value;

export function CheckIns({ measurements, today }: { measurements: Measurement[]; today: IsoDate }) {
  const [form, setForm] = useState<{ open: boolean; entry: Measurement | null; run: number }>({
    open: false,
    entry: null,
    run: 0,
  });
  const [showAll, setShowAll] = useState(false);
  const { run } = useAction();
  const confirm = useConfirm();
  const shown = showAll ? measurements : measurements.slice(0, SHOWN);
  const edit = (entry: Measurement | null) =>
    setForm((current) => ({ open: true, entry, run: current.run + 1 }));

  const remove = async (entry: Measurement) => {
    const sure = await confirm({
      title: "Delete this check-in?",
      description: `${formatDate(entry.measured_on, "long")} will leave your history and your charts.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (sure) run(() => deleteMeasurement(entry.id), { success: "Check-in deleted" });
  };

  return (
    <>
      <Button size="lg" className="w-full" onClick={() => edit(null)}>
        <Plus aria-hidden /> Add a check-in
      </Button>

      {measurements.length > 0 ? (
        <Card>
          <CardHeader title="Your check-ins" className="mb-1" />
          <ul className="divide-y divide-border">
            {shown.map((entry) => (
              <li key={entry.id} className="flex items-start gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[0.8125rem] text-muted-foreground">
                    {formatDate(
                      entry.measured_on,
                      entry.measured_on.slice(0, 4) === today.slice(0, 4) ? "medium" : "long",
                    )}
                  </p>
                  <p className="flex flex-wrap gap-x-4 gap-y-0.5">
                    {METRICS.filter((metric) => entry[metric] !== null).map((metric) => (
                      <span key={metric}>
                        <span className="text-[0.8125rem] text-muted-foreground">
                          {METRIC_INFO[metric].label}
                        </span>{" "}
                        <span className="font-semibold">
                          {compactNumber(entry[metric] as number)} {METRIC_INFO[metric].unit}
                        </span>
                      </span>
                    ))}
                  </p>
                  {entry.context.length > 0 ? (
                    <p className="mt-1.5 flex flex-wrap gap-1.5">
                      {entry.context.map((value) => (
                        <span
                          key={value}
                          className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-medium text-lavender-ink"
                        >
                          {contextLabel(value)}
                        </span>
                      ))}
                    </p>
                  ) : null}
                  {entry.note ? (
                    <p className="mt-1.5 text-sm break-words text-muted-foreground italic">{entry.note}</p>
                  ) : null}
                </div>
                <Menu>
                  <MenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="-mr-2"
                      aria-label={`Options for ${formatDate(entry.measured_on, "medium")}`}
                    >
                      <MoreHorizontal className="size-5" aria-hidden />
                    </Button>
                  </MenuTrigger>
                  <MenuContent>
                    <MenuItem onSelect={() => edit(entry)}>
                      <Pencil aria-hidden /> Edit
                    </MenuItem>
                    <MenuItem danger onSelect={() => void remove(entry)}>
                      <Trash2 aria-hidden /> Delete
                    </MenuItem>
                  </MenuContent>
                </Menu>
              </li>
            ))}
          </ul>
          {measurements.length > SHOWN ? (
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setShowAll(!showAll)}>
              {showAll ? "Show fewer" : `Show all ${measurements.length}`}
            </Button>
          ) : null}
        </Card>
      ) : null}

      {measurements.length > 1 ? <CompareCard measurements={measurements} /> : null}

      <Sheet
        open={form.open}
        onOpenChange={(open) => setForm((current) => ({ ...current, open }))}
        title={form.entry ? "Edit check-in" : "A gentle check-in"}
      >
        <MeasurementForm
          key={form.run}
          entry={form.entry}
          today={today}
          latest={measurements[0] ?? null}
          onDone={() => setForm((current) => ({ ...current, open: false }))}
        />
      </Sheet>
    </>
  );
}

/** The oldest check-in that shares the most numbers with the newest one. */
function startingPoint(measurements: Measurement[]) {
  const [newest, ...older] = measurements;
  const shared = (entry: Measurement) =>
    METRICS.filter((metric) => entry[metric] !== null && newest[metric] !== null).length;
  return older.reduce((best, entry) => (shared(entry) >= shared(best) ? entry : best));
}

/** Newest first. Needs at least two check-ins. */
function CompareCard({ measurements }: { measurements: Measurement[] }) {
  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const first = measurements.find((entry) => entry.id === fromId) ?? startingPoint(measurements);
  const second = measurements.find((entry) => entry.id === toId) ?? measurements[0];
  const options = measurements.map((entry) => (
    <option key={entry.id} value={entry.id}>
      {formatDate(entry.measured_on, "shortYear")}
    </option>
  ));
  return (
    <Card>
      <CardHeader title="Compare two days" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="From">
          <Select value={first.id} onChange={(event) => setFromId(event.target.value)}>
            {options}
          </Select>
        </Field>
        <Field label="To">
          <Select value={second.id} onChange={(event) => setToId(event.target.value)}>
            {options}
          </Select>
        </Field>
      </div>
      <dl className="mt-4 divide-y divide-border">
        {METRICS.map((metric) => {
          const before = first[metric];
          const after = second[metric];
          const { label, unit } = METRIC_INFO[metric];
          return (
            <div key={metric} className="flex items-baseline justify-between gap-3 py-2.5">
              <dt>{label}</dt>
              <dd className="text-right">
                {before !== null && after !== null ? (
                  <>
                    <span className="text-[0.8125rem] text-muted-foreground">
                      {compactNumber(before)} → {compactNumber(after)}{" "}
                    </span>
                    <span className="ml-1 font-semibold">{signed(round(after - before, 1), unit)}</span>
                  </>
                ) : (
                  <span className="text-[0.8125rem] text-muted-foreground">Not measured on both days</span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </Card>
  );
}
