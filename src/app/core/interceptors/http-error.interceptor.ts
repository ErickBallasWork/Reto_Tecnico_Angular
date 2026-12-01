import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { ApiError } from '../models/financial-product.model';

function extractServerMessage(error: unknown): string | null {
  if (typeof error === 'string' && error.trim().length > 0) {
    return error.trim();
  }
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    if (typeof record['message'] === 'string' && record['message'].trim().length > 0) {
      return record['message'].trim();
    }
    if (typeof record['error'] === 'string' && record['error'].trim().length > 0) {
      return record['error'].trim();
    }
  }
  return null;
}

export function normalizeHttpError(error: HttpErrorResponse): ApiError {
  const serverMessage = extractServerMessage(error.error);

  switch (error.status) {
    case 0:
      return {
        status: 0,
        message: 'No se pudo conectar con el servidor. Verifica tu conexión o el estado del servicio.',
        originalError: error,
      };
    case 206:
      return {
        status: 206,
        message:
          serverMessage ??
          'La solicitud fue procesada parcialmente o faltan campos obligatorios (206).',
        originalError: error,
      };
    case 400:
      return {
        status: 400,
        message: serverMessage ?? 'Solicitud inválida. Verifica los datos enviados.',
        originalError: error,
      };
    case 401:
      return {
        status: 401,
        message: serverMessage ?? 'No autorizado: debes ser el propietario del producto.',
        originalError: error,
      };
    case 404:
      return {
        status: 404,
        message: serverMessage ?? 'No se encontró ningún producto con el identificador indicado.',
        originalError: error,
      };
    default:
      return {
        status: error.status || 500,
        message:
          serverMessage ??
          `Ocurrió un error inesperado en el servidor (código ${error.status || 'desconocido'}).`,
        originalError: error,
      };
  }
}

/**
 * Normalizes HTTP errors (0, 206, 400, 401, 404, 5xx) into structured ApiError instances.
 */
export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    map((event) => {
      if (event instanceof HttpResponse && event.status === 206) {
        throw new HttpErrorResponse({
          status: 206,
          statusText: 'Partial Content',
          url: req.url,
          error: event.body,
        });
      }
      return event;
    }),
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        return throwError(() => normalizeHttpError(error));
      }
      const fallbackError: ApiError = {
        status: 500,
        message: 'Ocurrió un error inesperado al procesar la solicitud.',
        originalError: error,
      };
      return throwError(() => fallbackError);
    })
  );
};
