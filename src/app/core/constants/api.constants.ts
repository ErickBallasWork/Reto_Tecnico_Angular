export const API_ENDPOINTS = {
  PRODUCTS: '/bp/products',
  PRODUCT_VERIFICATION: '/bp/products/verification',
} as const;

export const API_HEADERS = {
  AUTHOR_ID: 'authorId',
} as const;

export const MOCK_API_CONFIG = {
  STORAGE_KEY: 'bp_financial_products_v1',
  OWNERS_STORAGE_KEY: 'bp_financial_products_owners_v1',
  LATENCY_MS: 400,
} as const;
