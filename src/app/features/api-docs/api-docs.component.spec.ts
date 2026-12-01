import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ApiDocsComponent } from './api-docs.component';

describe('ApiDocsComponent', () => {
  let fixture: ComponentFixture<ApiDocsComponent>;
  let component: ApiDocsComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApiDocsComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ApiDocsComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should render all 5 documented endpoints and FinancialProduct schema', () => {
    const ops = fixture.nativeElement.querySelectorAll('.bp-op');
    expect(ops).toHaveLength(5);
    expect(fixture.nativeElement.textContent).toContain('FinancialProduct');
    expect(fixture.nativeElement.textContent).toContain('Ver openapi.json');
  });

  it('should execute GET /bp/products from Try it out and display JSON response', () => {
    const getEndpoint = component.endpoints[0];
    component.executeEndpoint(getEndpoint);

    const req = httpMock.expectOne(`${environment.apiUrl}/bp/products`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('authorId')).toBe(environment.defaultAuthorId);
    req.flush([{ id: 'bp-vsig-01', name: 'Visa Signature' }]);

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('200 OK');
    expect(fixture.nativeElement.textContent).toContain('bp-vsig-01');
  });

  it('should report invalid JSON in request body without sending HTTP request', () => {
    const postEndpoint = component.endpoints[2];
    component.toggleEndpoint(postEndpoint.id);
    component.updateBodyValue(postEndpoint.id, '{ invalid-json');
    component.executeEndpoint(postEndpoint);

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('JSON inválido');
  });
});
