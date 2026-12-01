import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_HEADERS, MOCK_API_CONFIG } from '../constants/api.constants';
import { FinancialProduct } from '../models/financial-product.model';
import { mockApiInterceptor } from './mock-api.interceptor';

describe('mockApiInterceptor', () => {
  let http: HttpClient;
  const originalUseMock = environment.useMockApi;

  const newProduct: FinancialProduct = {
    id: 'bp-new-99',
    name: 'Fondo Crecimiento',
    description: 'Fondo de inversión diversificado para metas de mediano plazo.',
    logo: 'https://example.com/fondo.png',
    date_release: '2027-01-10',
    date_revision: '2028-01-10',
  };

  beforeEach(() => {
    environment.useMockApi = true;
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([mockApiInterceptor])),
      ],
    });
    http = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    environment.useMockApi = originalUseMock;
    localStorage.clear();
  });

  it('should seed 6 realistic products on GET /bp/products with valid authorId', async () => {
    const products = await firstValueFrom(
      http.get<FinancialProduct[]>(`${environment.apiUrl}/bp/products`, {
        headers: { [API_HEADERS.AUTHOR_ID]: environment.defaultAuthorId },
      })
    );

    expect(products).toHaveLength(6);
    expect(localStorage.getItem(MOCK_API_CONFIG.STORAGE_KEY)).toBeTruthy();
  });

  it('should return 400 when authorId header is missing', async () => {
    await expect(
      firstValueFrom(http.get(`${environment.apiUrl}/bp/products`))
    ).rejects.toMatchObject({
      status: 400,
      error: "Header 'authorId' is missing",
    });
  });

  it('should verify existing and non-existing IDs using both HttpParams and URL query string', async () => {
    const existing = await firstValueFrom(
      http.get<boolean>(`${environment.apiUrl}/bp/products/verification`, {
        params: { id: 'bp-vsig-01' },
      })
    );
    const available = await firstValueFrom(
      http.get<boolean>(`${environment.apiUrl}/bp/products/verification?id=bp-free-99`)
    );

    expect(existing).toBe(true);
    expect(available).toBe(false);
  });

  it('should return 206 for incomplete payloads and 400 for duplicate product ID on POST', async () => {
    const headers = { [API_HEADERS.AUTHOR_ID]: 'owner-1' };

    await expect(
      firstValueFrom(
        http.post(`${environment.apiUrl}/bp/products`, { id: 'abc' }, { headers })
      )
    ).rejects.toMatchObject({ status: 206 });

    await expect(
      firstValueFrom(
        http.post(
          `${environment.apiUrl}/bp/products`,
          { ...newProduct, id: 'sdasdsadsa' },
          { headers }
        )
      )
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      firstValueFrom(
        http.post(
          `${environment.apiUrl}/bp/products`,
          { ...newProduct, logo: 'javascript:alert(1)' },
          { headers }
        )
      )
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      firstValueFrom(
        http.post(
          `${environment.apiUrl}/bp/products`,
          { ...newProduct, id: 'bp-vsig-01' },
          { headers }
        )
      )
    ).rejects.toMatchObject({
      status: 400,
      error: 'Product already exists with that id',
    });
  });

  it('should create, update, enforce ownership (401), handle 404, and delete product', async () => {
    const headers = { [API_HEADERS.AUTHOR_ID]: 'owner-1' };

    const created = await firstValueFrom(
      http.post<FinancialProduct>(`${environment.apiUrl}/bp/products`, newProduct, {
        headers,
      })
    );
    expect(created.id).toBe('bp-new-99');

    const updated = await firstValueFrom(
      http.put<FinancialProduct>(
        `${environment.apiUrl}/bp/products`,
        { ...newProduct, name: 'Fondo Crecimiento Plus' },
        { headers }
      )
    );
    expect(updated.name).toBe('Fondo Crecimiento Plus');

    await expect(
      firstValueFrom(
        http.put(
          `${environment.apiUrl}/bp/products`,
          { ...newProduct, name: 'Intento No Autorizado' },
          { headers: { [API_HEADERS.AUTHOR_ID]: 'other-user' } }
        )
      )
    ).rejects.toMatchObject<Partial<HttpErrorResponse>>({
      status: 401,
      error: 'You must be the owner',
    });

    await expect(
      firstValueFrom(
        http.put(
          `${environment.apiUrl}/bp/products`,
          { ...newProduct, id: 'bp-miss-99' },
          { headers }
        )
      )
    ).rejects.toMatchObject({
      status: 404,
      error: 'Not product found with that id',
    });

    const deletedMsg = await firstValueFrom(
      http.delete(`${environment.apiUrl}/bp/products`, {
        params: { id: 'bp-new-99' },
        headers,
        responseType: 'text',
      })
    );
    expect(deletedMsg).toBe('Product successfully removed');

    await expect(
      firstValueFrom(
        http.delete(`${environment.apiUrl}/bp/products?id=bp-new-99`, {
          headers,
          responseType: 'text',
        })
      )
    ).rejects.toMatchObject({
      status: 404,
      error: 'Not product found with that id',
    });
  });
});
