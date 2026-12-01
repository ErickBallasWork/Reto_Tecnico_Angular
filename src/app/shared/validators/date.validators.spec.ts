import { FormControl, FormGroup } from '@angular/forms';
import {
  minTodayDateValidator,
  revisionDateMatchValidator,
} from './date.validators';

describe('date.validators', () => {
  describe('minTodayDateValidator', () => {
    const fixedToday = () => '2026-12-01';
    const validator = minTodayDateValidator(fixedToday);

    it('should return null for empty control values', () => {
      expect(validator(new FormControl(''))).toBeNull();
      expect(validator(new FormControl(null))).toBeNull();
    });

    it('should return null when date equals or is after today', () => {
      expect(validator(new FormControl('2026-12-01'))).toBeNull();
      expect(validator(new FormControl('2027-01-15'))).toBeNull();
    });

    it('should return minToday error when date is before today', () => {
      expect(validator(new FormControl('2026-11-30'))).toEqual({
        minToday: {
          requiredMinDate: '2026-12-01',
          actualDate: '2026-11-30',
        },
      });
    });

    it('should return invalidDate error when format is invalid', () => {
      expect(validator(new FormControl('2026-02-30'))).toEqual({ invalidDate: true });
    });
  });

  describe('revisionDateMatchValidator', () => {
    const groupValidator = revisionDateMatchValidator();

    it('should return null when either date is missing', () => {
      const group = new FormGroup(
        {
          date_release: new FormControl('2026-12-01'),
          date_revision: new FormControl(''),
        },
        { validators: [groupValidator] }
      );
      expect(group.errors).toBeNull();
    });

    it('should return null when date_revision is exactly 1 year after date_release', () => {
      const group = new FormGroup(
        {
          date_release: new FormControl('2026-12-01'),
          date_revision: new FormControl('2027-12-01'),
        },
        { validators: [groupValidator] }
      );
      expect(group.errors).toBeNull();
    });

    it('should return revisionDateMismatch when revision date does not match +1 year', () => {
      const group = new FormGroup(
        {
          date_release: new FormControl('2026-12-01'),
          date_revision: new FormControl('2027-12-02'),
        },
        { validators: [groupValidator] }
      );
      expect(group.errors).toEqual({
        revisionDateMismatch: {
          expected: '2027-12-01',
          actual: '2027-12-02',
        },
      });
    });

    it('should return null if expected controls are missing', () => {
      const group = new FormGroup({}, { validators: [groupValidator] });
      expect(group.errors).toBeNull();
    });
  });
});
