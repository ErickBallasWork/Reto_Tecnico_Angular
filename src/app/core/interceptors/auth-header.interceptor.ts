import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { API_ENDPOINTS, API_HEADERS } from '../constants/api.constants';

/**
 * Attaches the required 'authorId' header to all financial products API requests
 * when not already explicitly provided.
 */
export const authHeaderInterceptor: HttpInterceptorFn = (req, next) => {
  const isApiRequest =
    req.url.includes(environment.apiUrl) || req.url.includes(API_ENDPOINTS.PRODUCTS);

  if (!isApiRequest || req.headers.has(API_HEADERS.AUTHOR_ID)) {
    return next(req);
  }

  const authorizedRequest = req.clone({
    setHeaders: {
      [API_HEADERS.AUTHOR_ID]: environment.defaultAuthorId,
    },
  });

  return next(authorizedRequest);
};
