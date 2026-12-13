import { z } from "zod";

export const VALIDATION_REGEX = {
  EMAIL: z.regexes.email,
  EVENT_CODE: /^[A-Za-z0-9][A-Za-z0-9-]{2,31}$/,
} as const;

export const emailSchema = z
  .string()
  .regex(VALIDATION_REGEX.EMAIL, "Enter a valid email address.");

export const eventCodeSchema = z
  .string()
  .trim()
  .regex(VALIDATION_REGEX.EVENT_CODE, "Use 3–32 letters, numbers or dashes, with no spaces.");

export const isoDateTimeSchema = z.iso.datetime({ offset: true });

const hasAtMostTwoDecimals = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

export const moneySchema = z
  .number({ error: "Enter a valid price." })
  .min(0, "Price can't be negative.")
  .refine(hasAtMostTwoDecimals, "Use at most 2 decimal places.");

export const moneyInputSchema = (emptyMessage: string) =>
  z.string().trim().min(1, emptyMessage).transform(Number).pipe(moneySchema);

export const trimmedTextSchema = ({
  minLength,
  maxLength,
  minMessage,
  maxMessage,
}: {
  minLength: number;
  maxLength: number;
  minMessage: string;
  maxMessage: string;
}) => z.string().trim().min(minLength, minMessage).max(maxLength, maxMessage);

export const userNameSchema = trimmedTextSchema({
  minLength: 2,
  maxLength: 80,
  minMessage: "Enter your name (at least 2 characters).",
  maxMessage: "That name is too long.",
});

export const positiveIdSchema = z.number().int().positive();

export const wholeNumberSchema = ({
  min,
  invalidMessage,
  integerMessage = invalidMessage,
  minMessage,
}: {
  min: number;
  invalidMessage: string;
  integerMessage?: string;
  minMessage: string;
}) =>
  z
    .number({ error: invalidMessage })
    .int(integerMessage)
    .min(min, minMessage);

export const wholeNumberInputSchema = (min: number, emptyMessage: string) =>
  z
    .string()
    .trim()
    .min(1, emptyMessage)
    .transform(Number)
    .pipe(
      wholeNumberSchema({
        min,
        invalidMessage: "Enter a whole number.",
        minMessage: min === 0 ? "Can't be negative." : `Enter at least ${min}.`,
      }),
    );
