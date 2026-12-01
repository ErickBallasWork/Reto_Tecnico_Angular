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
src/
├── environments/
│   ├── environment.ts              # Configuración dev (useMockApi: true, modo 100% local)
│   └── environment.prod.ts         # Configuración prod (useMockApi: true, modo 100% local)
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

### 2. Servidor de desarrollo
```bash
npm start
```
Abre `http://localhost:4200/` en el navegador. La aplicación opera 100% en modo local a través de `HttpClient` + `mockApiInterceptor`.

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

# Ejecutar pruebas con reporte de cobertura
npm run test:coverage
```

---

## Arquitectura de Datos 100% Local (`HttpClient` + `mockApiInterceptor`)

La aplicación mantiene intacta la capa HTTP real (`ProductHttpRepository` usando `HttpClient` hacia `/ipf-msa-productosfinancieros/bp/products*`) con el orden de interceptores `[authHeaderInterceptor, mockApiInterceptor, httpErrorInterceptor]` en `app.config.ts`:

- `src/environments/environment.ts` y `src/environments/environment.prod.ts` configuran `apiUrl: '/ipf-msa-productosfinancieros'`, `defaultAuthorId: 'bp-officer-2026'` y `useMockApi: true`.
- `authHeaderInterceptor` adjunta el header `authorId`.
- `mockApiInterceptor` intercepta todas las rutas `/bp/products*`, valida `authorId` y ownership, simula `400ms` de latencia de red y persiste los datos en `localStorage` inicializados con 6 productos financieros de Banco Pichincha.
