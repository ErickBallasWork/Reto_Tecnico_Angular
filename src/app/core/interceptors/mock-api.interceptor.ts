import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { delay, of, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  addDaysToIsoDate,
  addOneYearToIsoDate,
  getTodayLocalIsoDate,
  normalizeToIsoDate,
} from '../../shared/utils/date.util';
import {
  isSafeTextInput,
  isValidProductIdFormat,
  validateLogoUrlSecurity,
} from '../../shared/validators/security.validators';
import { API_ENDPOINTS, API_HEADERS, MOCK_API_CONFIG } from '../constants/api.constants';
import { FinancialProduct } from '../models/financial-product.model';

export function buildSeedProducts(): FinancialProduct[] {
  const today = getTodayLocalIsoDate();
  const rel1 = today;
  const rel2 = addDaysToIsoDate(today, 5);
  const rel3 = addDaysToIsoDate(today, 10);
  const rel4 = addDaysToIsoDate(today, 15);
  const rel5 = addDaysToIsoDate(today, 20);
  const rel6 = addDaysToIsoDate(today, 30);

  return [
    {
      id: 'bp-vsig-01',
      name: 'Tarjetas de Crédito Visa Signature',
      description:
        'Tarjeta premium con acceso ilimitado a salas VIP internacionales, acumulación de millas y seguros de viaje.',
      logo: '/logos/visa-signature.svg',
      date_release: rel1,
      date_revision: addOneYearToIsoDate(rel1),
    },
    {
      id: 'bp-ahfl-02',
      name: 'Cuenta Ahorros Flexible',
      description:
        'Cuenta de ahorros 100% digital sin monto mínimo de apertura con rentabilidad escalonada y retiros sin costo.',
      logo: '/logos/ahorros-flexible.svg',
      date_release: rel2,
      date_revision: addOneYearToIsoDate(rel2),
    },
    {
      id: 'bp-hipo-03',
      name: 'Crédito Hipotecario',
      description:
        'Financiamiento para vivienda nueva o usada con tasa preferencial fija y plazos flexibles de hasta 20 años.',
      logo: '/logos/credito-hipotecario.svg',
      date_release: rel3,
      date_revision: addOneYearToIsoDate(rel3),
    },
    {
      id: 'bp-plaz-04',
      name: 'Inversiones Plazo Fijo',
      description:
        'Depósito a plazo fijo con tasa garantizada desde 31 días, respaldo sólido y opción de renovación automática.',
      logo: '/logos/plazo-fijo.svg',
      date_release: rel4,
      date_revision: addOneYearToIsoDate(rel4),
    },
    {
      id: 'bp-ccem-05',
      name: 'Cuenta Corriente Empresarial',
      description:
        'Solución integral de liquidez corporativa con pagos masivos, recaudación en línea y banca empresarial.',
      logo: '/logos/cuenta-empresarial.svg',
      date_release: rel5,
      date_revision: addOneYearToIsoDate(rel5),
    },
    {
      id: 'bp-micr-06',
      name: 'Microcrédito Impulso',
      description:
        'Capital de trabajo e inversión productiva para emprendedores y microempresarios con aprobación ágil.',
      logo: '',
      date_release: rel6,
      date_revision: addOneYearToIsoDate(rel6),
    },
  ];
}

function getStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function loadProductsFromStorage(): FinancialProduct[] {
  const storage = getStorage();
  if (!storage) {
    return buildSeedProducts();
  }

  const raw = storage.getItem(MOCK_API_CONFIG.STORAGE_KEY);
  if (!raw) {
    const seed = buildSeedProducts();
    saveProductsToStorage(seed);
    const owners: Record<string, string> = {};
    for (const product of seed) {
      owners[product.id] = environment.defaultAuthorId;
    }
    saveOwnersToStorage(owners);
    return seed;
  }

  try {
    const parsed = JSON.parse(raw) as FinancialProduct[];
    return Array.isArray(parsed) ? parsed : buildSeedProducts();
  } catch {
    const seed = buildSeedProducts();
    saveProductsToStorage(seed);
    return seed;
  }
}

function saveProductsToStorage(products: FinancialProduct[]): void {
  const storage = getStorage();
  storage?.setItem(MOCK_API_CONFIG.STORAGE_KEY, JSON.stringify(products));
}

function loadOwnersFromStorage(): Record<string, string> {
  const storage = getStorage();
  if (!storage) {
    return {};
  }
  const raw = storage.getItem(MOCK_API_CONFIG.OWNERS_STORAGE_KEY);
  if (!raw) {
    return {};
  }
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

function saveOwnersToStorage(owners: Record<string, string>): void {
  const storage = getStorage();
  storage?.setItem(MOCK_API_CONFIG.OWNERS_STORAGE_KEY, JSON.stringify(owners));
}

function createErrorResponse(req: HttpRequest<unknown>, status: number, body: unknown): HttpErrorResponse {
  return new HttpErrorResponse({
    status,
    statusText: String(status),
    url: req.url,
    error: body,
  });
}

function hasRequiredProductFields(body: unknown): body is FinancialProduct {
  if (!body || typeof body !== 'object') {
    return false;
  }
  const candidate = body as Partial<FinancialProduct>;
  return Boolean(
    candidate.id?.trim() &&
      candidate.name?.trim() &&
      candidate.description?.trim() &&
      candidate.logo?.trim() &&
      normalizeToIsoDate(candidate.date_release) &&
      normalizeToIsoDate(candidate.date_revision)
  );
}

function validateProductSecurity(product: FinancialProduct): string | null {
  if (!isValidProductIdFormat(product.id)) {
    return 'Invalid product ID format. Expected prefix-code (3-10 chars, e.g. bp-crd-01).';
  }
  if (
    !isSafeTextInput(product.id) ||
    !isSafeTextInput(product.name) ||
    !isSafeTextInput(product.description)
  ) {
    return 'Unsafe characters or injection pattern detected in payload.';
  }
  if (validateLogoUrlSecurity(product.logo) !== 'ok') {
    return 'Invalid or potentially malicious logo URL.';
  }
  return null;
}

function extractQueryParam(req: HttpRequest<unknown>, name: string): string {
  const fromHttpParams = req.params.get(name)?.trim();
  if (fromHttpParams) {
    return fromHttpParams;
  }

  try {
    const parsedUrl = new URL(req.urlWithParams, 'http://localhost');
    return parsedUrl.searchParams.get(name)?.trim() ?? '';
  } catch {
    return '';
  }
}

/**
 * Full local backend simulator for /bp/products* when environment.useMockApi === true.
 * Simulates 400ms latency, localStorage persistence, authorId validation, and ownership checks.
 */
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.useMockApi || !req.url.includes(API_ENDPOINTS.PRODUCTS)) {
    return next(req);
  }

  const isVerification = req.url.includes(API_ENDPOINTS.PRODUCT_VERIFICATION);

  return of(null).pipe(
    delay(MOCK_API_CONFIG.LATENCY_MS),
    switchMap(() => {
      if (isVerification && req.method === 'GET') {
        const id = extractQueryParam(req, 'id');
        const products = loadProductsFromStorage();
        const exists = products.some((item) => item.id === id);
        return of(new HttpResponse({ status: 200, body: exists }));
      }

      const authorId = req.headers.get(API_HEADERS.AUTHOR_ID)?.trim() ?? '';
      if (!authorId) {
        return throwError(() =>
          createErrorResponse(req, 400, "Header 'authorId' is missing")
        );
      }

      if (req.method === 'GET') {
        const products = loadProductsFromStorage();
        return of(new HttpResponse({ status: 200, body: products }));
      }

      if (req.method === 'POST') {
        if (!hasRequiredProductFields(req.body)) {
          return throwError(() =>
            createErrorResponse(req, 206, 'Partial content: missing required product fields')
          );
        }

        const payload: FinancialProduct = {
          ...req.body,
          id: req.body.id.trim(),
          name: req.body.name.trim(),
          description: req.body.description.trim(),
          logo: req.body.logo.trim(),
          date_release: normalizeToIsoDate(req.body.date_release),
          date_revision: normalizeToIsoDate(req.body.date_revision),
        };

        const securityError = validateProductSecurity(payload);
        if (securityError) {
          return throwError(() => createErrorResponse(req, 400, securityError));
        }

        const products = loadProductsFromStorage();
        if (products.some((item) => item.id === payload.id)) {
          return throwError(() =>
            createErrorResponse(req, 400, 'Product already exists with that id')
          );
        }

        const updatedProducts = [...products, payload];
        saveProductsToStorage(updatedProducts);

        const owners = loadOwnersFromStorage();
        owners[payload.id] = authorId;
        saveOwnersToStorage(owners);

        return of(new HttpResponse({ status: 200, body: payload }));
      }

      if (req.method === 'PUT') {
        if (!hasRequiredProductFields(req.body)) {
          return throwError(() =>
            createErrorResponse(req, 206, 'Partial content: missing required product fields')
          );
        }

        const payload: FinancialProduct = {
          ...req.body,
          id: req.body.id.trim(),
          name: req.body.name.trim(),
          description: req.body.description.trim(),
          logo: req.body.logo.trim(),
          date_release: normalizeToIsoDate(req.body.date_release),
          date_revision: normalizeToIsoDate(req.body.date_revision),
        };

        const securityError = validateProductSecurity(payload);
        if (securityError) {
          return throwError(() => createErrorResponse(req, 400, securityError));
        }

        const products = loadProductsFromStorage();
        const existingIndex = products.findIndex((item) => item.id === payload.id);
        if (existingIndex === -1) {
          return throwError(() =>
            createErrorResponse(req, 404, 'Not product found with that id')
          );
        }

        const owners = loadOwnersFromStorage();
        const owner = owners[payload.id];
        if (owner && owner !== authorId) {
          return throwError(() =>
            createErrorResponse(req, 401, 'You must be the owner')
          );
        }

        const updatedProducts = [...products];
        updatedProducts[existingIndex] = payload;
        saveProductsToStorage(updatedProducts);

        return of(new HttpResponse({ status: 200, body: payload }));
      }

      if (req.method === 'DELETE') {
        const id = extractQueryParam(req, 'id');
        if (!id) {
          return throwError(() =>
            createErrorResponse(req, 400, "Query param 'id' is required")
          );
        }

        const products = loadProductsFromStorage();
        const exists = products.some((item) => item.id === id);
        if (!exists) {
          return throwError(() =>
            createErrorResponse(req, 404, 'Not product found with that id')
          );
        }

        const owners = loadOwnersFromStorage();
        const owner = owners[id];
        if (owner && owner !== authorId) {
          return throwError(() =>
            createErrorResponse(req, 401, 'You must be the owner')
          );
        }

        const remaining = products.filter((item) => item.id !== id);
        saveProductsToStorage(remaining);
        delete owners[id];
        saveOwnersToStorage(owners);

        return of(
          new HttpResponse({
            status: 200,
            body: 'Product successfully removed',
          })
        );
      }

      return next(req);
    })
  );
};
