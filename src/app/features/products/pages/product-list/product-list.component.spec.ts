import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { ApiError, FinancialProduct } from '../../../../core/models/financial-product.model';
import { ProductRepository } from '../../../../core/repositories/product.repository';
import { NotificationService } from '../../../../core/services/notification.service';
import { ProductListComponent } from './product-list.component';

describe('ProductListComponent', () => {
  let fixture: ComponentFixture<ProductListComponent>;
  let component: ProductListComponent;
  let mockRepo: jest.Mocked<ProductRepository>;
  let router: Router;

  const sampleProducts: FinancialProduct[] = Array.from({ length: 6 }, (_, idx) => ({
    id: `bp-00${idx + 1}`,
    name: idx === 0 ? 'Tarjeta Visa Signature' : `Cuenta Ahorros ${idx + 1}`,
    description: `Descripción del producto financiero ${idx + 1}`,
    logo: idx === 5 ? '' : 'https://example.com/logo.png',
    date_release: '2026-12-01',
    date_revision: '2027-12-01',
  }));

  beforeEach(async () => {
    mockRepo = {
      getAll: jest.fn().mockReturnValue(of(sampleProducts)),
      verifyId: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn().mockReturnValue(of('Product successfully removed')),
    };

    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [
        provideRouter([]),
        NotificationService,
        { provide: ProductRepository, useValue: mockRepo },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ProductListComponent);
    component = fixture.componentInstance;
  });

  it('should render skeleton while loading and then display 5 products with formatted dates', () => {
    const pending$ = new Subject<FinancialProduct[]>();
    mockRepo.getAll.mockReturnValue(pending$.asObservable());

    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-table-skeleton')).not.toBeNull();

    pending$.next(sampleProducts);
    pending$.complete();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-table-skeleton')).toBeNull();
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(5);
    expect(fixture.nativeElement.textContent).toContain('01/12/2026');
    expect(fixture.nativeElement.textContent).toContain('01/12/2027');
    expect(fixture.nativeElement.textContent).toContain('5 Resultados');
  });

  it('should filter products by search input and change visible count on pageSize change', () => {
    fixture.detectChanges();

    const searchInput = fixture.nativeElement.querySelector(
      '.bp-list-page__search-input'
    ) as HTMLInputElement;
    searchInput.value = 'Visa';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('1 Resultados');

    searchInput.value = '';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector(
      '.bp-page-select'
    ) as HTMLSelectElement;
    select.value = '10';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(6);
    expect(fixture.nativeElement.textContent).toContain('6 Resultados');
  });

  it('should navigate to edit page and confirm product deletion via modal', () => {
    const navigateSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    component.onProductAction('edit', sampleProducts[0]);
    expect(navigateSpy).toHaveBeenCalledWith(['/products/edit', 'bp-001']);

    component.onProductAction('delete', sampleProducts[0]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      '¿Estás seguro de eliminar el producto Tarjeta Visa Signature?'
    );

    component.onConfirmDelete();
    fixture.detectChanges();

    expect(mockRepo.delete).toHaveBeenCalledWith('bp-001');
    expect(component.productToDelete()).toBeNull();
  });

  it('should show error alert banner when API fails and retry on click', () => {
    const err: ApiError = { status: 500, message: 'Error de conexión' };
    mockRepo.getAll.mockReturnValueOnce(throwError(() => err));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Error de conexión');

    mockRepo.getAll.mockReturnValueOnce(of(sampleProducts));
    const retryBtn = fixture.nativeElement.querySelector(
      '.bp-alert__retry'
    ) as HTMLButtonElement;
    retryBtn.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(5);
  });

  it('should fallback to initials avatar when logo is empty or errors', () => {
    fixture.detectChanges();
    expect(component.getProductInitials('Microcrédito Impulso')).toBe('MI');
    expect(component.getProductInitials('Visa')).toBe('VI');

    component.onLogoError('bp-001');
    fixture.detectChanges();
    expect(component.hasLogoImage(sampleProducts[0])).toBe(false);
  });

  it('should render floating info tooltip outside table wrapper without clipping', () => {
    fixture.detectChanges();
    const infoButtons = fixture.nativeElement.querySelectorAll(
      '.bp-info-badge'
    ) as NodeListOf<HTMLButtonElement>;
    expect(infoButtons).toHaveLength(3);

    infoButtons[0].click();
    fixture.detectChanges();

    const tooltip = fixture.nativeElement.querySelector(
      '.bp-tooltip[role="tooltip"]'
    ) as HTMLElement;
    expect(tooltip).not.toBeNull();
    expect(tooltip.textContent).toContain('Resumen comercial');
    expect(tooltip.closest('.bp-table-wrapper')).toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.bp-tooltip')).toBeNull();
  });
});
