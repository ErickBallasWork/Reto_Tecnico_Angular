import {
  addDaysToIsoDate,
  addOneYearToIsoDate,
  formatDisplayDate,
  getTodayLocalIsoDate,
  isValidCalendarDate,
  normalizeToIsoDate,
} from './date.util';

describe('date.util', () => {
  describe('isValidCalendarDate', () => {
    it('should validate normal and leap-year calendar dates', () => {
      expect(isValidCalendarDate(2026, 12, 1)).toBe(true);
      expect(isValidCalendarDate(2024, 2, 29)).toBe(true);
      expect(isValidCalendarDate(2025, 2, 29)).toBe(false);
      expect(isValidCalendarDate(2026, 13, 1)).toBe(false);
      expect(isValidCalendarDate(2026, 4, 31)).toBe(false);
    });
  });

  describe('normalizeToIsoDate', () => {
    it('should normalize YYYY-MM-DD and full ISO 8601 strings without UTC shift', () => {
      expect(normalizeToIsoDate('2025-02-22')).toBe('2025-02-22');
      expect(normalizeToIsoDate('2025-02-22T00:00:00.000+00:00')).toBe('2025-02-22');
      expect(normalizeToIsoDate('2025-02-22T23:59:59.000Z')).toBe('2025-02-22');
    });

    it('should return empty string for invalid or empty inputs', () => {
      expect(normalizeToIsoDate('')).toBe('');
      expect(normalizeToIsoDate(null)).toBe('');
      expect(normalizeToIsoDate('invalid-date')).toBe('');
      expect(normalizeToIsoDate('2025-02-30')).toBe('');
    });
  });

  describe('formatDisplayDate', () => {
    it('should format YYYY-MM-DD and ISO 8601 strings as DD/MM/YYYY', () => {
      expect(formatDisplayDate('2023-02-22')).toBe('22/02/2023');
      expect(formatDisplayDate('2026-12-01T00:00:00.000Z')).toBe('01/12/2026');
    });

    it('should return empty string for invalid values', () => {
      expect(formatDisplayDate('')).toBe('');
      expect(formatDisplayDate(undefined)).toBe('');
      expect(formatDisplayDate('bad')).toBe('');
    });
  });

  describe('getTodayLocalIsoDate', () => {
    it('should return local YYYY-MM-DD from a reference Date', () => {
      const ref = new Date(2026, 0, 5, 23, 55, 0);
      expect(getTodayLocalIsoDate(ref)).toBe('2026-01-05');
    });
  });

  describe('addOneYearToIsoDate', () => {
    it('should add exactly one year to standard dates', () => {
      expect(addOneYearToIsoDate('2023-02-22')).toBe('2024-02-22');
      expect(addOneYearToIsoDate('2026-12-01T00:00:00.000Z')).toBe('2027-12-01');
    });

    it('should clamp Feb 29 leap day to Feb 28 on non-leap target year', () => {
      expect(addOneYearToIsoDate('2024-02-29')).toBe('2025-02-28');
    });

    it('should return empty string when input is invalid', () => {
      expect(addOneYearToIsoDate('')).toBe('');
      expect(addOneYearToIsoDate('invalid')).toBe('');
    });
  });

  describe('addDaysToIsoDate', () => {
    it('should add local calendar days cleanly', () => {
      expect(addDaysToIsoDate('2026-01-30', 3)).toBe('2026-02-02');
      expect(addDaysToIsoDate('invalid', 3)).toBe('');
    });
  });
});
