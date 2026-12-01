import { FormControl } from '@angular/forms';
import {
  isSafeTextInput,
  isValidProductIdFormat,
  noSqlInjectionValidator,
  productIdFormatValidator,
  safeLogoUrlValidator,
  validateLogoUrlSecurity,
} from './security.validators';

describe('security.validators', () => {
  describe('productIdFormatValidator', () => {
    const validator = productIdFormatValidator();

    it('should accept structured bank IDs (prefix-code)', () => {
      expect(isValidProductIdFormat('bp-crd-01')).toBe(true);
      expect(isValidProductIdFormat('trj-crd')).toBe(true);
      expect(isValidProductIdFormat('bp-001')).toBe(true);

      expect(validator(new FormControl('bp-crd-01'))).toBeNull();
      expect(validator(new FormControl('trj-crd'))).toBeNull();
    });

    it('should reject unstructured gibberish IDs like sdasdsadsa', () => {
      expect(isValidProductIdFormat('sdasdsadsa')).toBe(false);
      expect(validator(new FormControl('sdasdsadsa'))).toEqual({ idFormat: true });
      expect(validator(new FormControl('123456'))).toEqual({ idFormat: true });
    });
  });

  describe('noSqlInjectionValidator', () => {
    const validator = noSqlInjectionValidator();

    it('should allow normal banking text', () => {
      expect(isSafeTextInput('Tarjeta de Crédito Visa Signature')).toBe(true);
      expect(validator(new FormControl('Cuenta Ahorros Flexible 2026'))).toBeNull();
    });

    it('should block SQL injection and XSS payloads', () => {
      const payloads = [
        "' OR '1'='1",
        "'; DROP TABLE products; --",
        'test UNION SELECT * FROM users',
        '<script>alert(1)</script>',
        'javascript:alert(1)',
      ];

      for (const payload of payloads) {
        expect(isSafeTextInput(payload)).toBe(false);
        expect(validator(new FormControl(payload))).toEqual({ unsafeInput: true });
      }
    });
  });

  describe('safeLogoUrlValidator', () => {
    const validator = safeLogoUrlValidator();

    it('should allow public HTTPS URLs, safe raster base64, and vetted local /logos/ assets', () => {
      expect(validateLogoUrlSecurity('https://www.visa.com.ec/logo.png')).toBe('ok');
      expect(validateLogoUrlSecurity('/logos/visa-signature.svg')).toBe('ok');
      expect(
        validateLogoUrlSecurity('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAE=')
      ).toBe('ok');
      expect(validator(new FormControl('https://www.visa.com.ec/logo.png'))).toBeNull();
    });

    it('should block malicious schemes, SVG XSS, private IPs, and credentials in URL', () => {
      const maliciousUrls = [
        'javascript:alert(1)',
        'http://insecure-site.com/logo.png',
        'data:text/html,<script>alert(1)</script>',
        'data:image/svg+xml,<svg onload=alert(1)>',
        'https://user:pass@evil.com/logo.png',
        'https://127.0.0.1/logo.png',
        'https://localhost/logo.png',
        'https://192.168.1.10/logo.png',
      ];

      for (const url of maliciousUrls) {
        expect(validateLogoUrlSecurity(url)).toBe('unsafe');
        expect(validator(new FormControl(url))).toEqual({ unsafeLogoUrl: true });
      }
    });

    it('should mark malformed non-URL strings as invalidLogoUrl', () => {
      expect(validator(new FormControl('not-a-valid-url'))).toEqual({
        invalidLogoUrl: true,
      });
    });
  });
});
