const ISO_DATE_PREFIX_REGEX = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Checks whether year, month (1-12), and day (1-31) form a valid calendar date.
 */
export function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const probe = new Date(year, month - 1, day);
  return (
    probe.getFullYear() === year &&
    probe.getMonth() === month - 1 &&
    probe.getDate() === day
  );
}

/**
 * Normalizes a date string (YYYY-MM-DD or full ISO 8601) to YYYY-MM-DD
 * without applying UTC timezone conversions that could shift the calendar day.
 */
export function normalizeToIsoDate(value: string | null | undefined): string {
  if (!value) {
    return '';
  }

  const trimmed = value.trim();
  const match = ISO_DATE_PREFIX_REGEX.exec(trimmed);
  if (!match) {
    return '';
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!isValidCalendarDate(year, month, day)) {
    return '';
  }

  return `${match[1]}-${match[2]}-${match[3]}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD or ISO 8601) as DD/MM/YYYY
 * without UTC timezone shift.
 */
export function formatDisplayDate(value: string | null | undefined): string {
  const isoDate = normalizeToIsoDate(value);
  if (!isoDate) {
    return '';
  }

  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Returns today's local date formatted as YYYY-MM-DD.
 */
export function getTodayLocalIsoDate(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Adds exactly one calendar year to a YYYY-MM-DD date string without UTC shift.
 * Handles Feb 29 in leap years by clamping to Feb 28 in non-leap target years.
 */
export function addOneYearToIsoDate(value: string | null | undefined): string {
  const isoDate = normalizeToIsoDate(value);
  if (!isoDate) {
    return '';
  }

  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const targetYear = Number(yearStr) + 1;
  const month = Number(monthStr);
  let day = Number(dayStr);

  if (!isValidCalendarDate(targetYear, month, day)) {
    // Leap day (Feb 29) -> Feb 28 on non-leap years
    day = 28;
  }

  return `${String(targetYear).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Adds a number of local calendar days to a YYYY-MM-DD date string.
 */
export function addDaysToIsoDate(value: string, days: number): string {
  const isoDate = normalizeToIsoDate(value);
  if (!isoDate) {
    return '';
  }

  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day + days);
  return getTodayLocalIsoDate(date);
}
