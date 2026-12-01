import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { Observable, of, timer } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { ProductRepository } from '../../core/repositories/product.repository';

/**
 * AsyncValidator that verifies against the repository whether a product ID already exists.
 * Uses a 400ms debounce window before issuing the verification request.
 * API contract: GET /bp/products/verification?id={id} -> true = exists (invalid), false = available (valid).
 */
export function productIdExistsValidator(
  productRepository: ProductRepository,
  debounceMs = 400
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    if (control.disabled) {
      return of(null);
    }

    const value = typeof control.value === 'string' ? control.value.trim() : '';
    if (!value || value.length < 3 || value.length > 10) {
      return of(null);
    }

    return timer(debounceMs).pipe(
      switchMap(() => productRepository.verifyId(value)),
      map((exists) => (exists ? { idNotAvailable: true } : null)),
      catchError(() => of(null))
    );
  };
}
