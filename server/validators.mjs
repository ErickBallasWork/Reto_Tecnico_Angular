export const PRODUCT_ID_PATTERN =
  /^[a-zA-Z]{2,4}-[a-zA-Z0-9]{1,6}(?:-[a-zA-Z0-9]{1,3})?$/;

const SAFE_LOCAL_LOGO_PATH_PATTERN =
  /^\/logos\/[a-z0-9-]+\.(?:svg|png|jpg|jpeg|webp)$/i;
const SAFE_DATA_IMAGE_PATTERN =
  /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const ISO_DATE_PREFIX_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

const SQL_INJECTION_PATTERNS = [
  /(--|\/\*|\*\/)/,
  /;\s*(?:DROP|DELETE|INSERT|UPDATE|ALTER|CREATE|EXEC|EXECUTE|TRUNCATE|UNION)\b/i,
  /'\s*(?:OR|AND)\s+['"\w]+\s*=\s*['"\w]+/i,
  /\bUNION\s+(?:ALL\s+)?SELECT\b/i,
  /\b(?:SELECT\s+.+\s+FROM|INSERT\s+INTO|DELETE\s+FROM|UPDATE\s+.+\s+SET|DROP\s+(?:TABLE|DATABASE))\b/i,
  /\b(?:XP_CMDSHELL|WAITFOR\s+DELAY|BENCHMARK\s*\(|SLEEP\s*\()\b/i,
];

const XSS_PATTERNS = [
  /<\s*script\b/i,
  /<\s*\/?\s*(?:iframe|object|embed|svg|img)\b/i,
  /\bjavascript\s*:/i,
  /\bvbscript\s*:/i,
  /\bon(?:load|error|click|mouseover|focus)\s*=/i,
];

const PRIVATE_OR_LOCAL_HOST_PATTERN =
  /^(?:localhost|0\.0\.0\.0|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|::1)$/i;

export function normalizeIsoDate(value) {
  if (typeof value !== 'string') {
    return '';
  }
  const match = ISO_DATE_PREFIX_PATTERN.exec(value.trim());
  if (!match) {
    return '';
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return '';
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function isValidProductIdFormat(value) {
  if (typeof value !== 'string') {
    return false;
  }
  const trimmed = value.trim();
  return (
    trimmed.length >= 3 &&
    trimmed.length <= 10 &&
    PRODUCT_ID_PATTERN.test(trimmed)
  );
}

export function isSafeTextInput(value) {
  if (typeof value !== 'string' || !value) {
    return true;
  }
  return (
    !SQL_INJECTION_PATTERNS.some((pattern) => pattern.test(value)) &&
    !XSS_PATTERNS.some((pattern) => pattern.test(value))
  );
}

export function isSafeLogoUrl(value) {
  if (typeof value !== 'string') {
    return false;
  }
  const trimmed = value.trim();
  if (!trimmed || !isSafeTextInput(trimmed)) {
    return false;
  }
  if (SAFE_LOCAL_LOGO_PATH_PATTERN.test(trimmed)) {
    return true;
  }
  if (trimmed.toLowerCase().startsWith('data:')) {
    return SAFE_DATA_IMAGE_PATTERN.test(trimmed);
  }
  if (/[\s<>"'`\\]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return false;
    }
    return !PRIVATE_OR_LOCAL_HOST_PATTERN.test(parsed.hostname);
  } catch {
    return false;
  }
}

export function validateProductPayload(body) {
  if (!body || typeof body !== 'object') {
    return {
      ok: false,
      status: 206,
      message: 'Partial content: missing required product fields',
    };
  }

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description =
    typeof body.description === 'string' ? body.description.trim() : '';
  const logo = typeof body.logo === 'string' ? body.logo.trim() : '';
  const dateRelease = normalizeIsoDate(body.date_release);
  const dateRevision = normalizeIsoDate(body.date_revision);

  if (!id || !name || !description || !logo || !dateRelease || !dateRevision) {
    return {
      ok: false,
      status: 206,
      message: 'Partial content: missing required product fields',
    };
  }

  if (!isValidProductIdFormat(id)) {
    return {
      ok: false,
      status: 400,
      message:
        'Invalid product ID format. Expected prefix-code (3-10 chars, e.g. bp-crd-01).',
    };
  }

  if (name.length < 5 || name.length > 100) {
    return {
      ok: false,
      status: 400,
      message: 'Product name must be between 5 and 100 characters.',
    };
  }

  if (description.length < 10 || description.length > 200) {
    return {
      ok: false,
      status: 400,
      message: 'Product description must be between 10 and 200 characters.',
    };
  }

  if (!isSafeTextInput(id) || !isSafeTextInput(name) || !isSafeTextInput(description)) {
    return {
      ok: false,
      status: 400,
      message: 'Unsafe characters or injection pattern detected in payload.',
    };
  }

  if (!isSafeLogoUrl(logo)) {
    return {
      ok: false,
      status: 400,
      message: 'Invalid or potentially malicious logo URL.',
    };
  }

  return {
    ok: true,
    data: {
      id,
      name,
      description,
      logo,
      date_release: dateRelease,
      date_revision: dateRevision,
    },
  };
}
