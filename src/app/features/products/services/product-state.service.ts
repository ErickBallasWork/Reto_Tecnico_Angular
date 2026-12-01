import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, tap, throwError } from 'rxjs';
import { normalizeHttpError } from '../../../core/interceptors/http-error.interceptor';
import { ApiError, FinancialProduct } from '../../../core/models/financial-product.model';
import { ProductRepository } from '../../../core/repositories/product.repository';
import { NotificationService } from '../../../core/services/notification.service';

@Injectable({ providedIn: 'root' })
export class ProductStateService {
  private readonly repository = inject(ProductRepository);
  private readonly notifications = inject(NotificationService);

  private readonly _products = signal<FinancialProduct[]>([]);
  private readonly _searchTerm = signal<string>('');
  private readonly _pageSize = signal<number>(5);
  private readonly _loading = signal<boolean>(false);
  private readonly _submitting = signal<boolean>(false);
  private readonly _deleting = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);

  readonly products = this._products.asReadonly();
  readonly searchTerm = this._searchTerm.asReadonly();
  readonly pageSize = this._pageSize.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly submitting = this._submitting.asReadonly();
  readonly deleting = this._deleting.asReadonly();
  readonly error = this._error.asReadonly();

  readonly filteredProducts = computed(() => {
    const query = this._searchTerm().trim().toLowerCase();
    const list = this._products();

    if (!query) {
      return list;
    }

    return list.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query)
    );
  });

  readonly visibleProducts = computed(() =>
    this.filteredProducts().slice(0, this._pageSize())
  );

  readonly totalVisibleCount = computed(() => this.visibleProducts().length);
  readonly totalFilteredCount = computed(() => this.filteredProducts().length);

  loadProducts(): void {
    this._loading.set(true);
    this._error.set(null);

    this.repository
      .getAll()
      .pipe(finalize(() => this._loading.set(false)))
      .subscribe({
        next: (products) => {
          this._products.set(products);
        },
        error: (err: unknown) => {
          this._error.set(
            this.extractErrorMessage(
              err,
              'No fue posible cargar los productos financieros.'
            )
          );
        },
      });
  }

  setSearchTerm(term: string): void {
    this._searchTerm.set(term);
  }

  setPageSize(size: number): void {
    if (Number.isFinite(size) && size > 0) {
      this._pageSize.set(size);
    }
  }

  getProductById(id: string): FinancialProduct | undefined {
    return this._products().find((product) => product.id === id);
  }

  ensureProductLoaded(id: string): Observable<FinancialProduct | null> {
    const existing = this.getProductById(id);
    if (existing) {
      return of(existing);
    }

    this._loading.set(true);
    this._error.set(null);

    return this.repository.getAll().pipe(
      tap((products) => this._products.set(products)),
      map((products) => products.find((product) => product.id === id) ?? null),
      catchError((err: unknown) => {
        const message = this.extractErrorMessage(
          err,
          'No se pudo obtener la información del producto.'
        );
        this._error.set(message);
        return throwError(() => err);
      }),
      finalize(() => this._loading.set(false))
    );
  }

  createProduct(product: FinancialProduct): Observable<FinancialProduct> {
    this._submitting.set(true);
    this._error.set(null);

    return this.repository.create(product).pipe(
      tap((created) => {
        this._products.update((current) => [...current, created]);
        this.notifications.showSuccess(
          `El producto "${created.name}" fue registrado correctamente.`
        );
      }),
      catchError((err: unknown) => {
        const message = this.extractErrorMessage(
          err,
          'Error al registrar el producto.'
        );
        this.notifications.showError(message);
        return throwError(() => err);
      }),
      finalize(() => this._submitting.set(false))
    );
  }

  updateProduct(product: FinancialProduct): Observable<FinancialProduct> {
    this._submitting.set(true);
    this._error.set(null);

    return this.repository.update(product).pipe(
      tap((updated) => {
        this._products.update((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
        this.notifications.showSuccess(
          `El producto "${updated.name}" fue actualizado correctamente.`
        );
      }),
      catchError((err: unknown) => {
        const message = this.extractErrorMessage(
          err,
          'Error al actualizar el producto.'
        );
        this.notifications.showError(message);
        return throwError(() => err);
      }),
      finalize(() => this._submitting.set(false))
    );
  }

  deleteProduct(id: string, productName?: string): Observable<string> {
    this._deleting.set(true);
    this._error.set(null);

    return this.repository.delete(id).pipe(
      tap(() => {
        this._products.update((current) =>
          current.filter((item) => item.id !== id)
        );
        const label = productName ? `"${productName}"` : id;
        this.notifications.showSuccess(
          `El producto ${label} fue eliminado correctamente.`
        );
      }),
      catchError((err: unknown) => {
        const message = this.extractErrorMessage(
          err,
          'Error al eliminar el producto.'
        );
        this.notifications.showError(message);
        return throwError(() => err);
      }),
      finalize(() => this._deleting.set(false))
    );
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      return normalizeHttpError(err).message;
    }
    if (err && typeof err === 'object' && 'message' in err) {
      const msg = (err as ApiError).message;
      if (typeof msg === 'string' && msg.trim().length > 0) {
        return msg;
      }
    }
    return fallback;
  }
}
