import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { FinancialProduct } from '../../core/models/financial-product.model';
import { ProductHttpRepository } from './product-http.repository';

describe('ProductHttpRepository', () => {
  let repository: ProductHttpRepository;
  let httpMock: HttpTestingController;

  const sampleProduct: FinancialProduct = {
    id: 'bp-test-1',
    name: 'Tarjeta Oro Pichincha',
    description: 'Tarjeta de crédito con beneficios internacionales.',
    logo: 'https://example.com/logo.png',
    date_release: '2026-12-01',
    date_revision: '2027-12-01',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ProductHttpRepository,
      ],
    });
    repository = TestBed.inject(ProductHttpRepository);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch and normalize products on getAll()', () => {
    let result: FinancialProduct[] = [];
    repository.getAll().subscribe((data) => (result = data));

    const req = httpMock.expectOne(`${environment.apiUrl}/bp/products`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        ...sampleProduct,
        date_release: '2026-12-01T00:00:00.000+00:00',
        date_revision: '2027-12-01T00:00:00.000+00:00',
      },
    ]);

    expect(result).toEqual([sampleProduct]);
  });

  it('should verify product id via GET /bp/products/verification', () => {
    let exists: boolean | undefined;
    repository.verifyId('bp-test-1').subscribe((res) => (exists = res));

    const req = httpMock.expectOne(
      `${environment.apiUrl}/bp/products/verification?id=bp-test-1`
    );
    expect(req.request.method).toBe('GET');
    req.flush(true);

    expect(exists).toBe(true);
  });

  it('should create product via POST /bp/products', () => {
    let created: FinancialProduct | undefined;
    repository.create(sampleProduct).subscribe((res) => (created = res));

    const req = httpMock.expectOne(`${environment.apiUrl}/bp/products`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(sampleProduct);
    req.flush(sampleProduct);

    expect(created).toEqual(sampleProduct);
  });

  it('should update product via PUT /bp/products', () => {
    let updated: FinancialProduct | undefined;
    repository.update(sampleProduct).subscribe((res) => (updated = res));

    const req = httpMock.expectOne(`${environment.apiUrl}/bp/products`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(sampleProduct);
    req.flush(sampleProduct);

    expect(updated).toEqual(sampleProduct);
  });

  it('should delete product via DELETE /bp/products?id=...', () => {
    let message = '';
    repository.delete('bp-test-1').subscribe((res) => (message = res));

    const req = httpMock.expectOne(
      `${environment.apiUrl}/bp/products?id=bp-test-1`
    );
    expect(req.request.method).toBe('DELETE');
    expect(req.request.responseType).toBe('text');
    req.flush('Product successfully removed');

    expect(message).toBe('Product successfully removed');
  });
});
