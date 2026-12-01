import { Environment } from './environment.model';

export type { Environment };

export const environment: Environment = {
  production: false,
  apiUrl: '/ipf-msa-productosfinancieros',
  defaultAuthorId: 'bp-officer-2026',
  useMockApi: true,
};
