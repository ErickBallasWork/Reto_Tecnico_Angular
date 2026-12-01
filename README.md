# Banco Pichincha — Catálogo de Productos Financieros (Angular 21)

Aplicación web desarrollada en **Angular 21 (Zoneless + Signals + Standalone Components)** con TypeScript estricto, estilos artesanales en **SCSS + CSS Custom Properties + BEM** (sin librerías externas de UI) y suite de pruebas unitarias en **Jest**.

## Funcionalidades Implementadas

- **F1 — Listado y Precarga Skeleton:** Tabla responsiva con avatar circular o iniciales de fallback, tooltips informativos en encabezados, formato `DD/MM/YYYY` sin desfase horario UTC y `TableSkeletonComponent` animado durante la carga.
- **F2 — Búsqueda en Tiempo Real:** Filtrado instantáneo por `name` y `description` usando `computed()` Signals sin mutar el estado maestro.
- **F3 — Selector de Cantidad de Registros:** Selector (`5`, `10`, `20`, valor inicial `5`) con contador dinámico `{totalVisible} Resultados`.
- **F4 — Registro de Producto:** Formulario reactivo con validaciones síncronas (`ID`, `Nombre`, `Descripción`, `Logo`, `Fecha Liberación >= hoy`), cálculo automático de `Fecha Revisión` (`+1 año`), validación asíncrona con debounce de `400ms` (`/bp/products/verification`) y sincronización inmediata en modo Zoneless.
- **F5 — Menú Contextual y Edición:** Menú desplegable `⋮` por fila (cierre con click externo o `Escape`), carga del producto en formulario unificado con `ID` bloqueado (sin validación remota de existencia) y restauración de valores originales con `Reiniciar`.
- **F6 — Eliminación con Modal de Confirmación:** Modal accesible con backdrop semitransparente, mensaje de confirmación exacto, ejecución de `DELETE /bp/products?id={id}` y alertas visuales de éxito/error.

---

## Arquitectura SOLID & Clean Feature-Based

```text
├── server/                         # Backend REST en Node 22 + SQLite nativo (node:sqlite)
│   ├── database.mjs                # Esquema SQLite (data/products.db) con prepared statements
│   ├── validators.mjs              # Validación de ID, URL segura de logo y anti-SQLi/XSS
│   ├── app.mjs                     # Router HTTP REST (/bp/products*) + CORS
│   ├── index.mjs                   # Servidor HTTP en http://127.0.0.1:3000
│   └── dev-runner.mjs              # Ejecución conjunta API SQLite + ng serve
├── public/
│   ├── logos/                      # Íconos SVG locales para productos semilla
│   └── openapi.json                # Especificación OpenAPI 3.0.3 (Swagger)
├── src/
│   ├── environments/
│   │   ├── environment.ts          # apiUrl: http://localhost:3000/ipf-msa-productosfinancieros
│   │   └── environment.prod.ts
├── app/
│   ├── core/
│   │   ├── constants/              # Endpoints, headers y claves de almacenamiento
│   │   ├── interceptors/           # authHeaderInterceptor, httpErrorInterceptor, mockApiInterceptor
│   │   ├── models/                 # FinancialProduct, ApiError
│   │   ├── repositories/           # ProductRepository (clase abstracta / Puerto - DIP)
│   │   └── services/               # NotificationService (estado global con Signals)
│   ├── infrastructure/
│   │   └── repositories/           # ProductHttpRepository (Adaptador HTTP concreto)
│   ├── shared/
│   │   ├── components/             # Header, DropdownMenu, ConfirmModal, TableSkeleton, AlertBanner
│   │   ├── validators/             # productIdExistsValidator, minTodayDateValidator, revisionDateMatchValidator
│   │   └── utils/                  # date.util.ts (formateo y aritmética de fechas sin desfase UTC)
│   └── features/
│       └── products/
│           ├── services/           # ProductStateService (store reactivo con Signals)
│           ├── pages/              # ProductListComponent, ProductFormComponent
│           └── products.routes.ts
```

### Principios Aplicados
- **SRP (Single Responsibility):** Componentes enfocados en presentación y orquestación; estado en `ProductStateService` y `NotificationService`; transformaciones de fechas en `date.util.ts`.
- **OCP & LSP:** Componentes compartidos desacoplados mediante `input()` / `output()`, y formulario unificado para creación/edición.
- **DIP (Dependency Inversion):** Las vistas, validadores y el store dependen exclusivamente de la abstracción `ProductRepository`, inyectada en `app.config.ts` mediante `{ provide: ProductRepository, useClass: ProductHttpRepository }`.

---

## Cómo Ejecutar el Proyecto

### 1. Instalar dependencias
```bash
npm install
```

### 2. Servidor completo (Backend SQLite + Frontend Angular)
```bash
npm start
```
Inicia simultáneamente el backend REST en `http://127.0.0.1:3000` (persistiendo en `data/products.db`) y la aplicación Angular en `http://localhost:4200/`.
- **Catálogo:** `http://localhost:4200/products`
- **Swagger / OpenAPI:** `http://localhost:4200/api-docs`

Si deseas iniciarlos por separado:
```bash
npm run start:api   # Solo API SQLite (puerto 3000)
npm run start:web   # Solo Angular (puerto 4200)
```

### 3. Compilación de producción
```bash
npm run build
```

---

## Pruebas Unitarias y Cobertura con Jest

El proyecto reemplaza el runner por defecto por **Jest** (`jest-preset-angular` en modo zoneless con `setupZonelessTestEnv`) y exige un umbral mínimo global de **70%** en `branches`, `functions`, `lines` y `statements`.

```bash
# Ejecutar pruebas unitarias
npm test

# Modo observador
npm run test:watch

# Pruebas unitarias del frontend (Jest + cobertura >= 70%)
npm run test:coverage

# Pruebas de integración del backend SQLite (node:test + node:sqlite)
npm run test:server
```

---

## Arquitectura de Persistencia SQLite y Seguridad

La aplicación mantiene intacta la capa HTTP (`ProductHttpRepository` usando `HttpClient`) y persiste los datos en una base de datos real **SQLite** (`data/products.db`) mediante el módulo nativo `node:sqlite` de Node 22+:

- **Inmunidad a SQL Injection:** todas las consultas en `server/database.mjs` usan **sentencias preparadas (`db.prepare(...).run/get/all` con marcadores `?`)**, complementadas por `noSqlInjectionValidator` en frontend y backend.
- **Formato estricto de ID:** `^[a-zA-Z]{2,4}-[a-zA-Z0-9]{1,6}(-[a-zA-Z0-9]{1,3})?$` (ej. `bp-crd-01`).
- **URLs seguras en Logo:** `safeLogoUrlValidator` restringe a `https://` público, imágenes raster `base64` o assets locales `/logos/*`, bloqueando `javascript:`, `data:text/html`, `data:image/svg+xml`, credenciales embebidas e IPs privadas.
- **Fallback sin servidor:** si en algún entorno estático deseas operar sin Node, cambia `useMockApi: true` en `environment.ts` para activar `mockApiInterceptor` con `localStorage`.
