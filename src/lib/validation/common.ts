import { z } from "zod";
import { isIsoDate } from "@/lib/dates";

/** Removes invisible control characters but keeps line breaks and emoji. */
export const cleanText = (value: string) =>
  value
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u2028\u2029\uFEFF]/g, "")
    .replace(/\r\n?/g, "\n")
    .trim();

export const requiredText = (max: number, message = "Please fill this in") =>
  z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(1, message).max(max, `Please keep this under ${max} characters`));

/** Empty text becomes null, so "nothing written" is stored in one way only. */
export const optionalText = (max: number) =>
  z
    .string()
    .nullish()
    .transform((value) => cleanText(value ?? "") || null)
    .pipe(z.string().max(max, `Please keep this under ${max} characters`).nullable());

/** Accepts numbers, "12.5" and the comma many keyboards type, "12,5". */
const toNumber = (value: unknown) => {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return value;
  const text = value.trim().replace(",", ".");
  return text === "" ? null : Number(text);
};

const range = (min: number, max: number, message?: string) =>
  z
    .number({ error: "Please enter a number" })
    .min(min, message ?? `This should be between ${min} and ${max}`)
    .max(max, message ?? `This should be between ${min} and ${max}`);

export const number = (min: number, max: number, message?: string) =>
  z.preprocess(toNumber, range(min, max, message));

export const integer = (min: number, max: number, message?: string) =>
  z.preprocess(toNumber, range(min, max, message).int("Please use a whole number"));

export const optionalNumber = (min: number, max: number, message?: string) =>
  z.preprocess((value) => toNumber(value ?? null), range(min, max, message).nullable());

export const optionalInteger = (min: number, max: number, message?: string) =>
  z.preprocess(
    (value) => toNumber(value ?? null),
    range(min, max, message).int("Please use a whole number").nullable(),
  );

export const isoDate = z.string().refine(isIsoDate, "Please choose a valid date");
export const uuid = z.uuid("Something about that item looks wrong. Please refresh and try again.");

export const mealSlot = z.enum(["breakfast", "lunch", "dinner", "snack"]);

/** First message per field, ready to show next to the inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    result[key] ??= issue.message;
  }
  return result;
}
