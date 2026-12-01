import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import {
  addOneYearToIsoDate,
  getTodayLocalIsoDate,
  normalizeToIsoDate,
} from '../utils/date.util';

/**
 * Validates that a date control value is greater than or equal to today's local date (YYYY-MM-DD).
 */
export function minTodayDateValidator(
  todayProvider: () => string = getTodayLocalIsoDate
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const rawValue = control.value as string | null | undefined;
    if (!rawValue || rawValue.trim() === '') {
      return null;
    }

    const normalizedDate = normalizeToIsoDate(rawValue);
    if (!normalizedDate) {
      return { invalidDate: true };
    }

    const today = todayProvider();
    if (normalizedDate < today) {
      return {
        minToday: {
          requiredMinDate: today,
          actualDate: normalizedDate,
        },
      };
    }

    return null;
  };
}

/**
 * Validates at the FormGroup level that the revision date is exactly +1 year
 * after the release date.
 */
export function revisionDateMatchValidator(
  releaseControlName = 'date_release',
  revisionControlName = 'date_revision'
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const releaseControl = group.get(releaseControlName);
    const revisionControl = group.get(revisionControlName);

    if (!releaseControl || !revisionControl) {
      return null;
    }

    const releaseDate = normalizeToIsoDate(releaseControl.value as string | null | undefined);
    const revisionDate = normalizeToIsoDate(revisionControl.value as string | null | undefined);

    if (!releaseDate || !revisionDate) {
      return null;
    }

    const expectedRevisionDate = addOneYearToIsoDate(releaseDate);
    if (revisionDate !== expectedRevisionDate) {
      return {
        revisionDateMismatch: {
          expected: expectedRevisionDate,
          actual: revisionDate,
        },
      };
    }

    return null;
  };
}
