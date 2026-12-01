import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FinancialProduct } from '../../../../core/models/financial-product.model';
import { AlertBannerComponent } from '../../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { DropdownMenuComponent } from '../../../../shared/components/dropdown-menu/dropdown-menu.component';
import { TableSkeletonComponent } from '../../../../shared/components/table-skeleton/table-skeleton.component';
import { formatDisplayDate } from '../../../../shared/utils/date.util';
import { ProductStateService } from '../../services/product-state.service';

@Component({
  selector: 'app-product-list',
  imports: [
    RouterLink,
    AlertBannerComponent,
    ConfirmModalComponent,
    DropdownMenuComponent,
    TableSkeletonComponent,
  ],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent implements OnInit {
  readonly state = inject(ProductStateService);
  private readonly router = inject(Router);

  readonly pageSizeOptions = [5, 10, 20] as const;
  readonly failedLogos = signal<Record<string, boolean>>({});
  readonly productToDelete = signal<FinancialProduct | null>(null);

  ngOnInit(): void {
    this.state.loadProducts();
  }

  onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.state.setSearchTerm(target.value);
  }

  onPageSizeChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const size = Number(target.value);
    this.state.setPageSize(size);
  }

  formatDate(value: string): string {
    return formatDisplayDate(value);
  }

  getProductInitials(name: string): string {
    const words = name
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0);

    if (words.length === 0) {
      return 'BP';
    }
    if (words.length === 1) {
      return words[0].slice(0, 2).toUpperCase();
    }
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  hasLogoImage(product: FinancialProduct): boolean {
    return Boolean(product.logo?.trim()) && !this.failedLogos()[product.id];
  }

  onLogoError(productId: string): void {
    this.failedLogos.update((current) => ({ ...current, [productId]: true }));
  }

  onProductAction(action: string, product: FinancialProduct): void {
    if (action === 'edit') {
      void this.router.navigate(['/products/edit', product.id]);
      return;
    }

    if (action === 'delete') {
      this.productToDelete.set(product);
    }
  }

  onCancelDelete(): void {
    this.productToDelete.set(null);
  }

  onConfirmDelete(): void {
    const product = this.productToDelete();
    if (!product) {
      return;
    }

    this.state.deleteProduct(product.id, product.name).subscribe({
      next: () => {
        this.productToDelete.set(null);
      },
      error: () => {
        this.productToDelete.set(null);
      },
    });
  }
}
