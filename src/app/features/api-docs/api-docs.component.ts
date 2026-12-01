import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_ENDPOINTS, API_HEADERS } from '../../core/constants/api.constants';
import {
  addOneYearToIsoDate,
  getTodayLocalIsoDate,
} from '../../shared/utils/date.util';

export type HttpMethodType = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface SwaggerEndpointDoc {
  id: string;
  method: HttpMethodType;
  path: string;
  summary: string;
  description: string;
  requiresAuthorId: boolean;
  queryParamName?: string;
  defaultQueryValue?: string;
  hasRequestBody?: boolean;
  defaultBody?: string;
  responses: { code: string; description: string }[];
}

interface ExecutionResult {
  status: string;
  durationMs: number;
  body: string;
  isError: boolean;
}

@Component({
  selector: 'app-api-docs',
  imports: [FormsModule, RouterLink],
  templateUrl: './api-docs.component.html',
  styleUrl: './api-docs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApiDocsComponent {
  private readonly http = inject(HttpClient);
  private readonly today = getTodayLocalIsoDate();
  private readonly nextYear = addOneYearToIsoDate(this.today);

  readonly baseUrl = environment.apiUrl;
  readonly authorId = signal<string>(environment.defaultAuthorId);
  readonly expandedIds = signal<Record<string, boolean>>({
    'get-products': true,
  });
  readonly showSpecModal = signal<boolean>(false);
  readonly executingId = signal<string | null>(null);
  readonly results = signal<Record<string, ExecutionResult>>({});

  readonly queryValues = signal<Record<string, string>>({
    'verify-id': 'bp-vsig-01',
    'delete-product': 'bp-crd-99',
  });

  readonly bodyValues = signal<Record<string, string>>({
    'create-product': JSON.stringify(
      {
        id: 'bp-crd-99',
        name: 'Tarjeta Oro Digital',
        description: 'Tarjeta digital sin costo de emisión y acumulación de puntos.',
        logo: '/logos/visa-signature.svg',
        date_release: this.today,
        date_revision: this.nextYear,
      },
      null,
      2
    ),
    'update-product': JSON.stringify(
      {
        id: 'bp-crd-99',
        name: 'Tarjeta Oro Digital Plus',
        description: 'Versión mejorada con cashback del 3% en compras internacionales.',
        logo: '/logos/visa-signature.svg',
        date_release: this.today,
        date_revision: this.nextYear,
      },
      null,
      2
    ),
  });

  readonly endpoints: SwaggerEndpointDoc[] = [
    {
      id: 'get-products',
      method: 'GET',
      path: `${API_ENDPOINTS.PRODUCTS}`,
      summary: 'Listar productos financieros',
      description:
        'Retorna el arreglo completo de productos persistidos en el simulador local.',
      requiresAuthorId: true,
      responses: [
        { code: '200', description: 'FinancialProduct[]' },
        { code: '400', description: "Header 'authorId' is missing" },
      ],
    },
    {
      id: 'verify-id',
      method: 'GET',
      path: `${API_ENDPOINTS.PRODUCT_VERIFICATION}`,
      summary: 'Verificar disponibilidad de ID',
      description:
        'Devuelve true si el ID ya existe (inválido) o false si está disponible.',
      requiresAuthorId: false,
      queryParamName: 'id',
      defaultQueryValue: 'bp-vsig-01',
      responses: [{ code: '200', description: 'boolean (true = existe, false = libre)' }],
    },
    {
      id: 'create-product',
      method: 'POST',
      path: `${API_ENDPOINTS.PRODUCTS}`,
      summary: 'Registrar nuevo producto',
      description:
        'Crea un producto validando campos requeridos, formato de ID, seguridad anti-SQLi y URL de logo.',
      requiresAuthorId: true,
      hasRequestBody: true,
      responses: [
        { code: '200', description: 'FinancialProduct creado' },
        { code: '206', description: 'Faltan campos obligatorios' },
        { code: '400', description: 'Payload inválido, ID duplicado o header authorId faltante' },
      ],
    },
    {
      id: 'update-product',
      method: 'PUT',
      path: `${API_ENDPOINTS.PRODUCTS}`,
      summary: 'Actualizar producto existente',
      description:
        'Actualiza un producto existente verificando ownership mediante el header authorId.',
      requiresAuthorId: true,
      hasRequestBody: true,
      responses: [
        { code: '200', description: 'FinancialProduct actualizado' },
        { code: '206', description: 'Faltan campos obligatorios' },
        { code: '400', description: 'Payload inválido o header authorId faltante' },
        { code: '401', description: 'You must be the owner' },
        { code: '404', description: 'Not product found with that id' },
      ],
    },
    {
      id: 'delete-product',
      method: 'DELETE',
      path: `${API_ENDPOINTS.PRODUCTS}`,
      summary: 'Eliminar producto por ID',
      description: 'Elimina un producto existente si el authorId coincide con el propietario.',
      requiresAuthorId: true,
      queryParamName: 'id',
      defaultQueryValue: 'bp-crd-99',
      responses: [
        { code: '200', description: 'Product successfully removed' },
        { code: '400', description: 'Header authorId faltante o id requerido' },
        { code: '401', description: 'You must be the owner' },
        { code: '404', description: 'Not product found with that id' },
      ],
    },
  ];

  readonly schemaFields = [
    {
      name: 'id',
      type: 'string',
      rules: 'Requerido, 3-10 caracteres, formato prefijo-código (ej. bp-crd-01), único en backend',
    },
    {
      name: 'name',
      type: 'string',
      rules: 'Requerido, 5-100 caracteres, sin patrones SQLi/XSS',
    },
    {
      name: 'description',
      type: 'string',
      rules: 'Requerido, 10-200 caracteres, sin patrones SQLi/XSS',
    },
    {
      name: 'logo',
      type: 'string (URI)',
      rules: 'Requerido, URL HTTPS pública válida o imagen base64 segura (bloquea javascript:/SVG malicioso/IPs privadas)',
    },
    {
      name: 'date_release',
      type: 'string (YYYY-MM-DD)',
      rules: 'Requerido, fecha local >= hoy',
    },
    {
      name: 'date_revision',
      type: 'string (YYYY-MM-DD)',
      rules: 'Requerido, calculado automáticamente como date_release + 1 año exacto',
    },
  ];

  toggleEndpoint(id: string): void {
    this.expandedIds.update((current) => ({
      ...current,
      [id]: !current[id],
    }));
  }

  updateQueryValue(endpointId: string, value: string): void {
    this.queryValues.update((current) => ({ ...current, [endpointId]: value }));
  }

  updateBodyValue(endpointId: string, value: string): void {
    this.bodyValues.update((current) => ({ ...current, [endpointId]: value }));
  }

  executeEndpoint(endpoint: SwaggerEndpointDoc): void {
    const start = performance.now();
    this.executingId.set(endpoint.id);

    const headers = endpoint.requiresAuthorId
      ? new HttpHeaders({ [API_HEADERS.AUTHOR_ID]: this.authorId().trim() })
      : new HttpHeaders();

    const url = `${this.baseUrl}${endpoint.path}`;
    const queryValue = this.queryValues()[endpoint.id] ?? '';
    const params = endpoint.queryParamName
      ? new HttpParams().set(endpoint.queryParamName, queryValue)
      : undefined;

    let parsedBody: unknown = undefined;
    if (endpoint.hasRequestBody) {
      try {
        parsedBody = JSON.parse(this.bodyValues()[endpoint.id] ?? '{}');
      } catch {
        this.executingId.set(null);
        this.results.update((current) => ({
          ...current,
          [endpoint.id]: {
            status: 'JSON inválido',
            durationMs: 0,
            body: 'El cuerpo de la petición no es un JSON válido.',
            isError: true,
          },
        }));
        return;
      }
    }

    const request$ = (() => {
      switch (endpoint.method) {
        case 'GET':
          return this.http.get(url, { headers, params });
        case 'POST':
          return this.http.post(url, parsedBody, { headers });
        case 'PUT':
          return this.http.put(url, parsedBody, { headers });
        case 'DELETE':
          return this.http.delete(url, { headers, params, responseType: 'text' });
      }
    })();

    request$
      .pipe(finalize(() => this.executingId.set(null)))
      .subscribe({
        next: (response) => {
          const durationMs = Math.round(performance.now() - start);
          const formatted =
            typeof response === 'string'
              ? response
              : JSON.stringify(response, null, 2);

          this.results.update((current) => ({
            ...current,
            [endpoint.id]: {
              status: '200 OK',
              durationMs,
              body: formatted,
              isError: false,
            },
          }));
        },
        error: (err: { status?: number; message?: string }) => {
          const durationMs = Math.round(performance.now() - start);
          this.results.update((current) => ({
            ...current,
            [endpoint.id]: {
              status: `Error ${err?.status ?? 500}`,
              durationMs,
              body: JSON.stringify(
                { status: err?.status ?? 500, message: err?.message ?? 'Error' },
                null,
                2
              ),
              isError: true,
            },
          }));
        },
      });
  }
}
