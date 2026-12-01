import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { FinancialProduct } from '../../../../core/models/financial-product.model';
import { ProductRepository } from '../../../../core/repositories/product.repository';
import { NotificationService } from '../../../../core/services/notification.service';
import { addOneYearToIsoDate, getTodayLocalIsoDate } from '../../../../shared/utils/date.util';
import { ProductFormComponent } from './product-form.component';

describe('ProductFormComponent', () => {
  let mockRepo: jest.Mocked<ProductRepository>;
  let router: Router;
  const today = getTodayLocalIsoDate();
  const nextYear = addOneYearToIsoDate(today);

  const existingProduct: FinancialProduct = {
    id: 'bp-edit-1',
    name: 'Cuenta Corriente Plus',
    description: 'Cuenta corriente empresarial con cobertura nacional.',
    logo: 'https://example.com/logo.png',
    date_release: today,
    date_revision: nextYear,
  };

  function setupTestBed(routeId: string | null): void {
    mockRepo = {
      getAll: jest.fn().mockReturnValue(of([existingProduct])),
      verifyId: jest.fn().mockReturnValue(of(false)),
      create: jest.fn().mockImplementation((product) => of(product)),
      update: jest.fn().mockImplementation((product) => of(product)),
      delete: jest.fn(),
    };

    TestBed.configureTestingModule({
      imports: [ProductFormComponent],
      providers: [
        provideRouter([]),
        NotificationService,
        { provide: ProductRepository, useValue: mockRepo },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(routeId ? { id: routeId } : {}),
            },
          },
        },
      ],
    });
    router = TestBed.inject(Router);
  }

  describe('Create Mode (F4)', () => {
    let fixture: ComponentFixture<ProductFormComponent>;
    let component: ProductFormComponent;

    beforeEach(async () => {
      jest.useFakeTimers();
      setupTestBed(null);
      await TestBed.compileComponents();
      fixture = TestBed.createComponent(ProductFormComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should display Formulario de Registro and keep Submit disabled initially', () => {
      expect(fixture.nativeElement.textContent).toContain('Formulario de Registro');
      const submitBtn = fixture.nativeElement.querySelector(
        'button[type="submit"]'
      ) as HTMLButtonElement;
      expect(submitBtn.disabled).toBe(true);
      expect(component.productForm.controls.date_revision.disabled).toBe(true);
    });

    it('should auto-calculate date_revision (+1 year) when date_release changes', () => {
      component.productForm.controls.date_release.setValue(today);
      fixture.detectChanges();

      expect(component.productForm.controls.date_revision.value).toBe(nextYear);
    });

    it('should validate ID asynchronously and display "ID no válido!" when ID already exists', () => {
      mockRepo.verifyId.mockReturnValue(of(true));

      const idControl = component.productForm.controls.id;
      idControl.setValue('bp-taken');
      idControl.markAsTouched();
      fixture.detectChanges();

      jest.advanceTimersByTime(450);
      fixture.detectChanges();

      expect(mockRepo.verifyId).toHaveBeenCalledWith('bp-taken');
      expect(component.getFieldError('id')).toBe('ID no válido!');
      expect(fixture.nativeElement.textContent).toContain('ID no válido!');
    });

    it('should submit valid product and navigate to /products', () => {
      const navigateSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);

      component.productForm.patchValue({
        id: 'bp-new-1',
        name: 'Tarjeta Oro Digital',
        description: 'Tarjeta de crédito sin anualidad con cashback.',
        logo: 'https://example.com/oro.png',
        date_release: today,
      });

      jest.advanceTimersByTime(450);
      fixture.detectChanges();

      expect(component.productForm.valid).toBe(true);
      component.onSubmit();

      expect(mockRepo.create).toHaveBeenCalledWith({
        id: 'bp-new-1',
        name: 'Tarjeta Oro Digital',
        description: 'Tarjeta de crédito sin anualidad con cashback.',
        logo: 'https://example.com/oro.png',
        date_release: today,
        date_revision: nextYear,
      });
      expect(navigateSpy).toHaveBeenCalledWith(['/products']);
    });

    it('should reset fields and errors on Reiniciar click', () => {
      component.productForm.controls.name.setValue('abc');
      component.onFieldBlur('name');
      fixture.detectChanges();
      expect(component.getFieldError('name')).toContain('al menos 5 caracteres');

      component.onReset();
      fixture.detectChanges();
      expect(component.productForm.controls.name.value).toBe('');
      expect(component.getFieldError('name')).toBeNull();
    });

    it('should reject invalid ID format, SQL injection, and malicious logo URLs', () => {
      component.productForm.controls.id.setValue('sdasdsadsa');
      component.onFieldBlur('id');
      fixture.detectChanges();
      expect(component.getFieldError('id')).toContain('Formato requerido');

      component.productForm.controls.name.setValue("Producto '; DROP TABLE products; --");
      component.onFieldBlur('name');
      fixture.detectChanges();
      expect(component.getFieldError('name')).toContain('seguridad');

      component.productForm.controls.logo.setValue('javascript:alert(1)');
      component.onFieldBlur('logo');
      fixture.detectChanges();
      expect(component.getFieldError('logo')).toContain('seguridad');

      component.productForm.controls.logo.setValue('http://insecure-site.com/logo.png');
      component.onFieldBlur('logo');
      fixture.detectChanges();
      expect(component.getFieldError('logo')).toContain('bloqueada por seguridad');

      component.productForm.controls.logo.setValue('https://www.visa.com.ec/logo.png');
      fixture.detectChanges();
      expect(component.safePreviewLogoUrl()).toBe('https://www.visa.com.ec/logo.png');
    });
  });

  describe('Edit Mode (F5)', () => {
    let fixture: ComponentFixture<ProductFormComponent>;
    let component: ProductFormComponent;

    beforeEach(async () => {
      setupTestBed('bp-edit-1');
      await TestBed.compileComponents();
      fixture = TestBed.createComponent(ProductFormComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('should load product, disable ID without verifying, and update on submit', () => {
      const navigateSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);

      expect(fixture.nativeElement.textContent).toContain('Formulario de Edición');
      expect(component.productForm.controls.id.disabled).toBe(true);
      expect(component.productForm.controls.id.value).toBe('bp-edit-1');
      expect(mockRepo.verifyId).not.toHaveBeenCalled();

      component.productForm.controls.name.setValue('Cuenta Corriente Renovada');
      component.onSubmit();

      expect(mockRepo.update).toHaveBeenCalledWith({
        ...existingProduct,
        name: 'Cuenta Corriente Renovada',
      });
      expect(navigateSpy).toHaveBeenCalledWith(['/products']);
    });

    it('should restore initial edited product values on Reiniciar keeping ID intact', () => {
      component.productForm.controls.name.setValue('Nombre Temporal');
      component.onReset();

      expect(component.productForm.controls.id.value).toBe('bp-edit-1');
      expect(component.productForm.controls.name.value).toBe('Cuenta Corriente Plus');
    });
  });
});
