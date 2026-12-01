import { Environment } from './environment.model';

export type { Environment };

export const environment: Environment = {
  production: false,
  apiUrl: 'http://localhost:3000/ipf-msa-productosfinancieros',
  defaultAuthorId: 'bp-officer-2026',
  useMockApi: false,
};
