import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { ApiError, FinancialProduct } from '../../../core/models/financial-product.model';
import { ProductRepository } from '../../../core/repositories/product.repository';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductStateService } from './product-state.service';

describe('ProductStateService', () => {
  let service: ProductStateService;
  let mockRepo: jest.Mocked<ProductRepository>;
  let notificationService: NotificationService;

  const mockProducts: FinancialProduct[] = Array.from({ length: 6 }, (_, i) => ({
    id: `bp-00${i + 1}`,
    name: i === 0 ? 'Tarjeta Visa Signature' : `Producto Financiero ${i + 1}`,
    description: `Descripción completa del producto número ${i + 1}`,
    logo: 'https://example.com/logo.png',
    date_release: '2026-12-01',
    date_revision: '2027-12-01',
  }));

  beforeEach(() => {
    mockRepo = {
      getAll: jest.fn(),
      verifyId: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        ProductStateService,
        NotificationService,
        { provide: ProductRepository, useValue: mockRepo },
      ],
    });

    service = TestBed.inject(ProductStateService);
    notificationService = TestBed.inject(NotificationService);
  });

  it('should load products and compute visibleProducts based on pageSize and searchTerm', () => {
    mockRepo.getAll.mockReturnValue(of(mockProducts));

    service.loadProducts();

    expect(service.loading()).toBe(false);
    expect(service.products()).toHaveLength(6);
    expect(service.visibleProducts()).toHaveLength(5);
    expect(service.totalVisibleCount()).toBe(5);

    service.setPageSize(10);
    expect(service.visibleProducts()).toHaveLength(6);
    expect(service.totalVisibleCount()).toBe(6);

    service.setSearchTerm('visa');
    expect(service.visibleProducts()).toHaveLength(1);
    expect(service.visibleProducts()[0].id).toBe('bp-001');
  });

  it('should set error signal when loadProducts fails', () => {
    const apiError: ApiError = { status: 500, message: 'Error de servidor' };
    mockRepo.getAll.mockReturnValue(throwError(() => apiError));

    service.loadProducts();

    expect(service.loading()).toBe(false);
    expect(service.error()).toBe('Error de servidor');
  });

  it('should create, update, and delete products updating state and notifications', async () => {
    mockRepo.getAll.mockReturnValue(of(mockProducts));
    service.loadProducts();

    const newProduct: FinancialProduct = {
      id: 'bp-007',
      name: 'Cuenta Joven',
      description: 'Cuenta de ahorros digital para jóvenes profesionales.',
      logo: 'https://example.com/joven.png',
      date_release: '2026-12-10',
      date_revision: '2027-12-10',
    };

    mockRepo.create.mockReturnValue(of(newProduct));
    await firstValueFrom(service.createProduct(newProduct));
    expect(service.products()).toHaveLength(7);
    expect(notificationService.notification()?.type).toBe('success');

    const updatedProduct = { ...newProduct, name: 'Cuenta Joven Plus' };
    mockRepo.update.mockReturnValue(of(updatedProduct));
    await firstValueFrom(service.updateProduct(updatedProduct));
    expect(service.getProductById('bp-007')?.name).toBe('Cuenta Joven Plus');

    mockRepo.delete.mockReturnValue(of('Product successfully removed'));
    await firstValueFrom(service.deleteProduct('bp-007', 'Cuenta Joven Plus'));
    expect(service.getProductById('bp-007')).toBeUndefined();
    expect(service.products()).toHaveLength(6);
  });

  it('should ensure product is loaded from repository when not cached', async () => {
    mockRepo.getAll.mockReturnValue(of(mockProducts));

    const found = await firstValueFrom(service.ensureProductLoaded('bp-002'));
    expect(found?.id).toBe('bp-002');
    expect(mockRepo.getAll).toHaveBeenCalledTimes(1);

    const cached = await firstValueFrom(service.ensureProductLoaded('bp-002'));
    expect(cached?.id).toBe('bp-002');
    expect(mockRepo.getAll).toHaveBeenCalledTimes(1);
  });

  it('should notify error when create, update, or delete fails', async () => {
    const apiErr: ApiError = { status: 400, message: 'Operación rechazada' };
    mockRepo.create.mockReturnValue(throwError(() => apiErr));
    mockRepo.update.mockReturnValue(throwError(() => apiErr));
    mockRepo.delete.mockReturnValue(throwError(() => apiErr));

    await expect(
      firstValueFrom(service.createProduct(mockProducts[0]))
    ).rejects.toEqual(apiErr);
    expect(notificationService.notification()?.type).toBe('error');

    await expect(
      firstValueFrom(service.updateProduct(mockProducts[0]))
    ).rejects.toEqual(apiErr);
    expect(notificationService.notification()?.message).toBe('Operación rechazada');

    await expect(
      firstValueFrom(service.deleteProduct('bp-001'))
    ).rejects.toEqual(apiErr);
    expect(service.deleting()).toBe(false);
    expect(service.submitting()).toBe(false);
  });
});
