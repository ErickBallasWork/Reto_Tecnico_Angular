import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { API_HEADERS } from '../constants/api.constants';
import { authHeaderInterceptor } from './auth-header.interceptor';

describe('authHeaderInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authHeaderInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should attach default authorId header to API requests', () => {
    http.get(`${environment.apiUrl}/bp/products`).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/bp/products`);
    expect(req.request.headers.get(API_HEADERS.AUTHOR_ID)).toBe(
      environment.defaultAuthorId
    );
    req.flush([]);
  });

  it('should preserve existing authorId header if already present', () => {
    http
      .get(`${environment.apiUrl}/bp/products`, {
        headers: { [API_HEADERS.AUTHOR_ID]: 'custom-author' },
      })
      .subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/bp/products`);
    expect(req.request.headers.get(API_HEADERS.AUTHOR_ID)).toBe('custom-author');
    req.flush([]);
  });

  it('should not attach authorId header to unrelated external URLs', () => {
    http.get('https://example.com/public-data').subscribe();

    const req = httpMock.expectOne('https://example.com/public-data');
    expect(req.request.headers.has(API_HEADERS.AUTHOR_ID)).toBe(false);
    req.flush({});
  });
});
