import { type Money, toDecimalString } from "@/domain/commerce/money";
import type { Funnel, FunnelStep } from "./funnel";

/**
 * CSV export of recorded analytics, for reporting tools such as spreadsheets or Looker
 * Studio. Pure functions only. Cells follow RFC 4180 quoting, and any cell a spreadsheet
 * could run as a formula is neutralised.
 */

export type CsvValue = string | number | null;

/** Leading characters that make spreadsheets treat a cell as a formula or command. */
const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(value: CsvValue): string {
  if (value === null) return "";
  let text = typeof value === "number" ? String(value) : value;
  // Numbers are written as plain numbers. Text that looks like a formula gets a leading
  // apostrophe, so a spreadsheet shows it instead of running it.
  if (typeof value === "string" && FORMULA_START.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(header: readonly string[], rows: readonly (readonly CsvValue[])[]): string {
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function funnelCsv(funnel: Funnel): string {
  return toCsv(
    ["step", "label", "sessions", "percent_of_previous", "percent_of_first", "drop_off"],
    funnel.rows.map((row) => [
      row.step,
      row.label,
      row.sessions,
      row.ofPrevious,
      row.ofFirst,
      row.dropOff,
    ]),
  );
}

export interface ExportedEvent {
  readonly createdAt: string;
  readonly sessionId: string;
  readonly name: FunnelStep;
  readonly productId: string | null;
  readonly quantity: number | null;
  readonly value: Money | null;
}

export function eventsCsv(events: readonly ExportedEvent[]): string {
  return toCsv(
    ["recorded_at_utc", "session_id", "event", "product_id", "quantity", "value", "currency"],
    events.map((event) => [
      event.createdAt,
      event.sessionId,
      event.name,
      event.productId,
      event.quantity,
      event.value ? toDecimalString(event.value) : null,
      event.value?.currency ?? null,
    ]),
  );
}
