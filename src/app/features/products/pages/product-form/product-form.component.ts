import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FinancialProduct } from '../../../../core/models/financial-product.model';
import { ProductRepository } from '../../../../core/repositories/product.repository';
import { NotificationService } from '../../../../core/services/notification.service';
import { AlertBannerComponent } from '../../../../shared/components/alert-banner/alert-banner.component';
import {
  addOneYearToIsoDate,
  getTodayLocalIsoDate,
  normalizeToIsoDate,
} from '../../../../shared/utils/date.util';
import {
  minTodayDateValidator,
  revisionDateMatchValidator,
} from '../../../../shared/validators/date.validators';
import { productIdExistsValidator } from '../../../../shared/validators/product-id.validator';
import {
  noSqlInjectionValidator,
  productIdFormatValidator,
  safeLogoUrlValidator,
  validateLogoUrlSecurity,
} from '../../../../shared/validators/security.validators';
import { ProductStateService } from '../../services/product-state.service';

type FormFieldName =
  | 'id'
  | 'name'
  | 'description'
  | 'logo'
  | 'date_release'
  | 'date_revision';

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, RouterLink, AlertBannerComponent],
  templateUrl: './product-form.component.html',
  styleUrl: './product-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productRepository = inject(ProductRepository);
  private readonly notifications = inject(NotificationService);
  readonly state = inject(ProductStateService);

  readonly todayIso = getTodayLocalIsoDate();
  readonly isEditMode = signal(false);
  readonly loadingProduct = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly previewLoadFailed = signal(false);
  private readonly uiTick = signal(0);
  private initialEditValue: FinancialProduct | null = null;

  readonly productForm = this.fb.group(
    {
      id: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(10),
          productIdFormatValidator(),
          noSqlInjectionValidator(),
        ],
        [productIdExistsValidator(this.productRepository)],
      ],
      name: [
        '',
        [
          Validators.required,
          Validators.minLength(5),
          Validators.maxLength(100),
          noSqlInjectionValidator(),
        ],
      ],
      description: [
        '',
        [
          Validators.required,
          Validators.minLength(10),
          Validators.maxLength(200),
          noSqlInjectionValidator(),
        ],
      ],
      logo: [
        '',
        [
          Validators.required,
          safeLogoUrlValidator(),
          noSqlInjectionValidator(),
        ],
      ],
      date_release: ['', [Validators.required, minTodayDateValidator()]],
      date_revision: [{ value: '', disabled: true }, [Validators.required]],
    },
    {
      validators: [revisionDateMatchValidator('date_release', 'date_revision')],
    }
  );

  private readonly formEvents = toSignal(this.productForm.events, {
    initialValue: null,
  });

  readonly isSubmitDisabled = computed(() => {
    this.formEvents();
    this.uiTick();
    return (
      this.productForm.invalid ||
      this.productForm.pending ||
      this.state.submitting() ||
      this.loadingProduct() ||
      this.loadError() !== null
    );
  });

  readonly isIdChecking = computed(() => {
    this.formEvents();
    this.uiTick();
    return !this.isEditMode() && this.productForm.controls.id.pending;
  });

  readonly safePreviewLogoUrl = computed(() => {
    this.formEvents();
    this.uiTick();
    const raw = this.productForm.controls.logo.value.trim();
    if (!raw || this.previewLoadFailed()) {
      return null;
    }
    return validateLogoUrlSecurity(raw) === 'ok' ? raw : null;
  });

  ngOnInit(): void {
    this.setupReleaseDateListener();
    this.setupLogoPreviewResetListener();

    const productId = this.route.snapshot.paramMap.get('id');
    if (productId) {
      this.enterEditMode(productId);
    }
  }

  onFieldBlur(fieldName: FormFieldName): void {
    const control = this.productForm.controls[fieldName];
    control.markAsTouched();
    this.bumpUiState();
  }

  hasFieldError(fieldName: FormFieldName): boolean {
    return this.getFieldError(fieldName) !== null;
  }

  getFieldError(fieldName: FormFieldName): string | null {
    this.formEvents();
    this.uiTick();

    const control = this.productForm.controls[fieldName];
    if (control.disabled) {
      return null;
    }

    if (
      fieldName === 'date_revision' &&
      this.productForm.hasError('revisionDateMismatch') &&
      (control.touched || this.productForm.controls.date_release.touched)
    ) {
      return 'La fecha de revisión debe ser exactamente 1 año posterior a la liberación';
    }

    if (!control.invalid || (!control.touched && !control.dirty)) {
      return null;
    }

    const errors = control.errors;
    if (!errors) {
      return null;
    }

    if (errors['required']) {
      return 'Este campo es requerido!';
    }
    if (errors['unsafeInput']) {
      return 'El texto contiene patrones o caracteres no permitidos por seguridad.';
    }
    if (errors['idNotAvailable']) {
      return 'ID no válido!';
    }
    if (errors['minlength']) {
      const req = (errors['minlength'] as { requiredLength: number }).requiredLength;
      return `Debe tener al menos ${req} caracteres`;
    }
    if (errors['maxlength']) {
      const req = (errors['maxlength'] as { requiredLength: number }).requiredLength;
      return `No debe superar los ${req} caracteres`;
    }
    if (errors['idFormat']) {
      return 'Formato requerido: prefijo-código (ej. bp-crd-01 o trj-crd)';
    }
    if (errors['unsafeLogoUrl']) {
      return 'URL bloqueada por seguridad: usa solo https:// público o imagen base64 segura.';
    }
    if (errors['invalidLogoUrl']) {
      return 'Ingresa una URL HTTPS válida (ej. https://www.visa.com.ec/logo.png)';
    }
    if (errors['minToday']) {
      return 'La fecha debe ser igual o mayor a hoy';
    }
    if (errors['invalidDate']) {
      return 'La fecha ingresada no es válida';
    }

    return 'Campo inválido';
  }

  onReset(): void {
    this.previewLoadFailed.set(false);

    if (this.isEditMode() && this.initialEditValue) {
      this.applyProductToForm(this.initialEditValue);
      this.productForm.markAsPristine();
      this.productForm.markAsUntouched();
      this.bumpUiState();
      return;
    }

    this.productForm.reset({
      id: '',
      name: '',
      description: '',
      logo: '',
      date_release: '',
      date_revision: '',
    });
    this.productForm.markAsPristine();
    this.productForm.markAsUntouched();
    this.bumpUiState();
  }

  onSubmit(): void {
    if (this.productForm.invalid || this.productForm.pending) {
      this.productForm.markAllAsTouched();
      this.bumpUiState();
      return;
    }

    const raw = this.productForm.getRawValue();
    const payload: FinancialProduct = {
      id: raw.id.trim(),
      name: raw.name.trim(),
      description: raw.description.trim(),
      logo: raw.logo.trim(),
      date_release: normalizeToIsoDate(raw.date_release) || raw.date_release,
      date_revision: normalizeToIsoDate(raw.date_revision) || raw.date_revision,
    };

    const request$ = this.isEditMode()
      ? this.state.updateProduct(payload)
      : this.state.createProduct(payload);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        void this.router.navigate(['/products']);
      },
      error: () => {
        this.bumpUiState();
      },
    });
  }

  private setupReleaseDateListener(): void {
    this.productForm.controls.date_release.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((releaseValue) => {
        const nextRevision = addOneYearToIsoDate(releaseValue);
        this.productForm.controls.date_revision.setValue(nextRevision, {
          emitEvent: false,
        });
        this.productForm.updateValueAndValidity({ emitEvent: false });
        this.bumpUiState();
      });
  }

  private setupLogoPreviewResetListener(): void {
    this.productForm.controls.logo.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.previewLoadFailed.set(false);
      });
  }

  private enterEditMode(productId: string): void {
    this.isEditMode.set(true);
    this.loadingProduct.set(true);
    this.loadError.set(null);

    const idControl = this.productForm.controls.id;
    idControl.clearAsyncValidators();
    idControl.disable({ emitEvent: false });
    idControl.updateValueAndValidity({ emitEvent: false });

    this.state
      .ensureProductLoaded(productId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (product) => {
          this.loadingProduct.set(false);
          if (!product) {
            this.loadError.set(
              `No se encontró el producto con ID "${productId}".`
            );
            this.notifications.showError(
              `No se encontró el producto con ID "${productId}".`
            );
            this.bumpUiState();
            return;
          }

          this.initialEditValue = { ...product };
          this.applyProductToForm(product);
          this.bumpUiState();
        },
        error: () => {
          this.loadingProduct.set(false);
          this.loadError.set(
            'No se pudo cargar la información del producto para edición.'
          );
          this.bumpUiState();
        },
      });
  }

  private applyProductToForm(product: FinancialProduct): void {
    const normalizedRelease = normalizeToIsoDate(product.date_release);
    const normalizedRevision =
      normalizeToIsoDate(product.date_revision) ||
      addOneYearToIsoDate(normalizedRelease);

    this.productForm.patchValue(
      {
        id: product.id,
        name: product.name,
        description: product.description,
        logo: product.logo,
        date_release: normalizedRelease,
        date_revision: normalizedRevision,
      },
      { emitEvent: false }
    );
    this.productForm.updateValueAndValidity({ emitEvent: false });
  }

  private bumpUiState(): void {
    this.uiTick.update((count) => count + 1);
    this.cdr.markForCheck();
  }
}
