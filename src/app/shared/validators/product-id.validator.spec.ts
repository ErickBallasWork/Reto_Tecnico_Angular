import { FormControl } from '@angular/forms';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { ProductRepository } from '../../core/repositories/product.repository';
import { productIdExistsValidator } from './product-id.validator';

describe('productIdExistsValidator', () => {
  let mockRepo: jest.Mocked<ProductRepository>;

  beforeEach(() => {
    mockRepo = {
      getAll: jest.fn(),
      verifyId: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
  });

  it('should return null immediately when control is disabled or length < 3', async () => {
    const validator = productIdExistsValidator(mockRepo, 0);

    const shortControl = new FormControl('ab');
    const shortResult = await firstValueFrom(validator(shortControl) as Observable<unknown>);
    expect(shortResult).toBeNull();
    expect(mockRepo.verifyId).not.toHaveBeenCalled();

    const disabledControl = new FormControl({ value: 'bp-100', disabled: true });
    const disabledResult = await firstValueFrom(
      validator(disabledControl) as Observable<unknown>
    );
    expect(disabledResult).toBeNull();
    expect(mockRepo.verifyId).not.toHaveBeenCalled();
  });

  it('should return { idNotAvailable: true } when repository.verifyId returns true', async () => {
    mockRepo.verifyId.mockReturnValue(of(true));
    const validator = productIdExistsValidator(mockRepo, 10);

    const control = new FormControl('bp-exists');
    const result = await firstValueFrom(validator(control) as Observable<unknown>);

    expect(mockRepo.verifyId).toHaveBeenCalledWith('bp-exists');
    expect(result).toEqual({ idNotAvailable: true });
  });

  it('should return null when repository.verifyId returns false', async () => {
    mockRepo.verifyId.mockReturnValue(of(false));
    const validator = productIdExistsValidator(mockRepo, 10);

    const control = new FormControl('bp-free');
    const result = await firstValueFrom(validator(control) as Observable<unknown>);

    expect(mockRepo.verifyId).toHaveBeenCalledWith('bp-free');
    expect(result).toBeNull();
  });

  it('should gracefully return null if verification request fails', async () => {
    mockRepo.verifyId.mockReturnValue(throwError(() => new Error('Network error')));
    const validator = productIdExistsValidator(mockRepo, 10);

    const control = new FormControl('bp-err');
    const result = await firstValueFrom(validator(control) as Observable<unknown>);

    expect(result).toBeNull();
  });
});
