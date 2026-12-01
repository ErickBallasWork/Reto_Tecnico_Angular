import { Observable } from 'rxjs';
import { FinancialProduct } from '../models/financial-product.model';

export abstract class ProductRepository {
  abstract getAll(): Observable<FinancialProduct[]>;
  abstract verifyId(id: string): Observable<boolean>;
  abstract create(product: FinancialProduct): Observable<FinancialProduct>;
  abstract update(product: FinancialProduct): Observable<FinancialProduct>;
  abstract delete(id: string): Observable<string>;
}
