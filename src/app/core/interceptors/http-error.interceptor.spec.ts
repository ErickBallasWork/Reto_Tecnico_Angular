import { HttpClient, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiError } from '../models/financial-product.model';
import { httpErrorInterceptor } from './http-error.interceptor';

describe('httpErrorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should normalize 400 Bad Request errors', () => {
    let caught: ApiError | undefined;
    http.get('/bp/products').subscribe({
      error: (err: ApiError) => (caught = err),
    });

    const req = httpMock.expectOne('/bp/products');
    req.flush("Header 'authorId' is missing", {
      status: 400,
      statusText: 'Bad Request',
    });

    expect(caught?.status).toBe(400);
    expect(caught?.message).toBe("Header 'authorId' is missing");
  });

  it('should normalize 401 Unauthorized errors', () => {
    let caught: ApiError | undefined;
    http.put('/bp/products', {}).subscribe({
      error: (err: ApiError) => (caught = err),
    });

    const req = httpMock.expectOne('/bp/products');
    req.flush('You must be the owner', {
      status: 401,
      statusText: 'Unauthorized',
    });

    expect(caught?.status).toBe(401);
    expect(caught?.message).toBe('You must be the owner');
  });

  it('should normalize 404 Not Found errors', () => {
    let caught: ApiError | undefined;
    http.delete('/bp/products?id=unknown').subscribe({
      error: (err: ApiError) => (caught = err),
    });

    const req = httpMock.expectOne('/bp/products?id=unknown');
    req.flush('Not product found with that id', {
      status: 404,
      statusText: 'Not Found',
    });

    expect(caught?.status).toBe(404);
    expect(caught?.message).toBe('Not product found with that id');
  });

  it('should normalize 206 Partial Content responses as ApiError', () => {
    let caught: ApiError | undefined;
    http.post('/bp/products', {}).subscribe({
      error: (err: ApiError) => (caught = err),
    });

    const req = httpMock.expectOne('/bp/products');
    req.event(new HttpResponse({ status: 206, body: { message: 'Missing fields' } }));

    expect(caught?.status).toBe(206);
    expect(caught?.message).toBe('Missing fields');
  });

  it('should normalize status 0 network errors', () => {
    let caught: ApiError | undefined;
    http.get('/bp/products').subscribe({
      error: (err: ApiError) => (caught = err),
    });

    const req = httpMock.expectOne('/bp/products');
    req.error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });

    expect(caught?.status).toBe(0);
    expect(caught?.message).toContain('No se pudo conectar con el servidor');
  });
});
