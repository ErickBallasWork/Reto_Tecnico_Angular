import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Required format for financial product IDs:
 * 2-4 letter prefix + '-' + 1-6 alphanumeric chars (+ optional '-' + 1-3 chars), 3 to 10 chars total.
 * Examples: bp-crd-01, trj-crd, bp-001.
 */
export const PRODUCT_ID_PATTERN = /^[a-zA-Z]{2,4}-[a-zA-Z0-9]{1,6}(?:-[a-zA-Z0-9]{1,3})?$/;

const SAFE_LOCAL_LOGO_PATH_PATTERN = /^\/logos\/[a-z0-9-]+\.(?:svg|png|jpg|jpeg|webp)$/i;
const SAFE_DATA_IMAGE_PATTERN = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

const SQL_INJECTION_PATTERNS: RegExp[] = [
  /(--|\/\*|\*\/)/,
  /;\s*(?:DROP|DELETE|INSERT|UPDATE|ALTER|CREATE|EXEC|EXECUTE|TRUNCATE|UNION)\b/i,
  /'\s*(?:OR|AND)\s+['"\w]+\s*=\s*['"\w]+/i,
  /\bUNION\s+(?:ALL\s+)?SELECT\b/i,
  /\b(?:SELECT\s+.+\s+FROM|INSERT\s+INTO|DELETE\s+FROM|UPDATE\s+.+\s+SET|DROP\s+(?:TABLE|DATABASE))\b/i,
  /\b(?:XP_CMDSHELL|WAITFOR\s+DELAY|BENCHMARK\s*\(|SLEEP\s*\()\b/i,
];

const XSS_PATTERNS: RegExp[] = [
  /<\s*script\b/i,
  /<\s*\/?\s*(?:iframe|object|embed|svg|img)\b/i,
  /\bjavascript\s*:/i,
  /\bvbscript\s*:/i,
  /\bon(?:load|error|click|mouseover|focus)\s*=/i,
];

const PRIVATE_OR_LOCAL_HOST_PATTERN =
  /^(?:localhost|0\.0\.0\.0|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|::1)$/i;

export function isValidProductIdFormat(value: string | null | undefined): boolean {
  if (!value) {
    return false;
  }
  const trimmed = value.trim();
  return trimmed.length >= 3 && trimmed.length <= 10 && PRODUCT_ID_PATTERN.test(trimmed);
}

export function isSafeTextInput(value: string | null | undefined): boolean {
  if (!value) {
    return true;
  }

  for (const pattern of SQL_INJECTION_PATTERNS) {
    if (pattern.test(value)) {
      return false;
    }
  }

  for (const pattern of XSS_PATTERNS) {
    if (pattern.test(value)) {
      return false;
    }
  }

  return true;
}

export function validateLogoUrlSecurity(
  value: string | null | undefined
): 'ok' | 'invalid' | 'unsafe' {
  const raw = value ?? '';
  const trimmed = raw.trim();

  if (!trimmed) {
    return 'invalid';
  }

  if (!isSafeTextInput(trimmed)) {
    return 'unsafe';
  }

  if (SAFE_LOCAL_LOGO_PATH_PATTERN.test(trimmed)) {
    return 'ok';
  }

  if (trimmed.toLowerCase().startsWith('data:')) {
    return SAFE_DATA_IMAGE_PATTERN.test(trimmed) ? 'ok' : 'unsafe';
  }

  if (/[\s<>"'`\\]/.test(trimmed)) {
    return 'unsafe';
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'invalid';
  }

  if (parsed.protocol !== 'https:') {
    return 'unsafe';
  }

  if (parsed.username || parsed.password) {
    return 'unsafe';
  }

  if (PRIVATE_OR_LOCAL_HOST_PATTERN.test(parsed.hostname)) {
    return 'unsafe';
  }

  return 'ok';
}

export function productIdFormatValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = (control.value as string | null | undefined) ?? '';
    const trimmed = raw.trim();

    if (!trimmed || trimmed.length < 3 || trimmed.length > 10) {
      return null;
    }

    return PRODUCT_ID_PATTERN.test(trimmed) ? null : { idFormat: true };
  };
}

export function noSqlInjectionValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = (control.value as string | null | undefined) ?? '';
    if (!raw.trim()) {
      return null;
    }

    return isSafeTextInput(raw) ? null : { unsafeInput: true };
  };
}

export function safeLogoUrlValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = (control.value as string | null | undefined) ?? '';
    const trimmed = raw.trim();

    if (raw.length > 0 && trimmed.length === 0) {
      return { required: true };
    }

    if (!trimmed) {
      return null;
    }

    const result = validateLogoUrlSecurity(trimmed);
    if (result === 'ok') {
      return null;
    }
    if (result === 'unsafe') {
      return { unsafeLogoUrl: true };
    }
    return { invalidLogoUrl: true };
  };
}
