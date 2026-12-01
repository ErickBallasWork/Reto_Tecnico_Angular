import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { authHeaderInterceptor } from './core/interceptors/auth-header.interceptor';
import { httpErrorInterceptor } from './core/interceptors/http-error.interceptor';
import { mockApiInterceptor } from './core/interceptors/mock-api.interceptor';
import { ProductRepository } from './core/repositories/product.repository';
import { ProductHttpRepository } from './infrastructure/repositories/product-http.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([
        authHeaderInterceptor,
        mockApiInterceptor,
        httpErrorInterceptor,
      ])
    ),
    {
      provide: ProductRepository,
      useClass: ProductHttpRepository,
    },
  ],
};
