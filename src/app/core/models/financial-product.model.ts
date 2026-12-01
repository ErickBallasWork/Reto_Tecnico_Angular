export interface FinancialProduct {
  id: string;
  name: string;
  description: string;
  logo: string;
  date_release: string;
  date_revision: string;
}

export interface ApiError {
  status: number;
  message: string;
  originalError?: unknown;
}
