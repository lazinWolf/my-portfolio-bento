/*
 * One date format across the site: yyyy-mm-dd for exact dates, yyyy-mm for
 * periods. Raw information, consistently formatted.
 */
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export const isoMonth = (d: Date) => d.toISOString().slice(0, 7);

export function period(start: Date, end?: Date, ongoing = false): string {
  const s = isoMonth(start);
  if (ongoing) return `${s} → now`;
  if (!end || isoMonth(end) === s) return s;
  return `${s} → ${isoMonth(end)}`;
}
