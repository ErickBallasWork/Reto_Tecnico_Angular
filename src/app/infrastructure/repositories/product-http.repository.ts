import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_ENDPOINTS } from '../../core/constants/api.constants';
import { FinancialProduct } from '../../core/models/financial-product.model';
import { ProductRepository } from '../../core/repositories/product.repository';
import { normalizeToIsoDate } from '../../shared/utils/date.util';

@Injectable()
export class ProductHttpRepository extends ProductRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getAll(): Observable<FinancialProduct[]> {
    return this.http
      .get<FinancialProduct[]>(`${this.baseUrl}${API_ENDPOINTS.PRODUCTS}`)
      .pipe(map((products) => products.map((product) => this.normalizeProduct(product))));
  }

  verifyId(id: string): Observable<boolean> {
    const params = new HttpParams().set('id', id.trim());
    return this.http.get<boolean>(
      `${this.baseUrl}${API_ENDPOINTS.PRODUCT_VERIFICATION}`,
      { params }
    );
  }

  create(product: FinancialProduct): Observable<FinancialProduct> {
    const payload = this.normalizeProduct(product);
    return this.http
      .post<FinancialProduct>(`${this.baseUrl}${API_ENDPOINTS.PRODUCTS}`, payload)
      .pipe(map((created) => this.normalizeProduct(created)));
  }

  update(product: FinancialProduct): Observable<FinancialProduct> {
    const payload = this.normalizeProduct(product);
    return this.http
      .put<FinancialProduct>(`${this.baseUrl}${API_ENDPOINTS.PRODUCTS}`, payload)
      .pipe(map((updated) => this.normalizeProduct(updated)));
  }

  delete(id: string): Observable<string> {
    const params = new HttpParams().set('id', id.trim());
    return this.http
      .delete(`${this.baseUrl}${API_ENDPOINTS.PRODUCTS}`, {
        params,
        responseType: 'text',
      })
      .pipe(map((response) => response.replace(/^"|"$/g, '').trim()));
  }

  private normalizeProduct(product: FinancialProduct): FinancialProduct {
    return {
      ...product,
      date_release: normalizeToIsoDate(product.date_release) || product.date_release,
      date_revision: normalizeToIsoDate(product.date_revision) || product.date_revision,
    };
  }
}
