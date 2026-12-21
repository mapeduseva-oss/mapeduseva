const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/g;

const SAFE_IMAGE_DATA_URL_RE =
  /^data:image\/(?:png|jpeg|jpg|webp|gif|avif|bmp);(?:charset=[^;,]+;)?base64,[A-Za-z0-9+/=\s]+$/i;

const SAFE_DOC_DATA_URL_RE =
  /^data:(?:application\/pdf|text\/plain|text\/csv|application\/msword|application\/vnd\.[a-zA-Z0-9.+-]+|image\/(?:png|jpeg|jpg|webp|gif|avif|bmp));/i;

const SAFE_SEGMENT_KEY_RE = /^[a-zA-Z0-9_-]{1,48}$/;

export const ALLOWED_CSS_BORDER_STYLES = new Set([
  'solid',
  'dashed',
  'dotted',
  'double',
  'none',
]);

export const ALLOWED_CSS_FONT_FAMILIES = new Set([
  'Plus Jakarta Sans',
  'DM Sans',
  'Inter',
  'Poppins',
  'Roboto',
  'Lato',
  'Merriweather',
  'Playfair Display',
  'JetBrains Mono',
]);

export const ALLOWED_CSS_WEIGHTS = new Set(['400', '500', '600', '700', '800']);
export const ALLOWED_CSS_FONT_STYLES = new Set(['normal', 'italic']);
export const ALLOWED_CSS_TEXT_TRANSFORMS = new Set([
  'none',
  'uppercase',
  'capitalize',
  'lowercase',
]);
export const ALLOWED_CSS_ALIGNS = new Set(['left', 'center', 'right', 'justify']);

export function stripControlChars(raw: string): string {
  return raw.replace(CONTROL_CHAR_RE, '');
}

function normalizeCandidate(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  return stripControlChars(raw).trim();
}

export function isSafeDocDataUrl(raw: string): boolean {
  const v = stripControlChars(raw).trim();
  const lower = v.toLowerCase();
  if (
    lower.startsWith('data:text/html') ||
    lower.startsWith('data:application/xhtml') ||
    lower.startsWith('data:image/svg+xml')
  ) {
    return false;
  }
  return SAFE_DOC_DATA_URL_RE.test(v);
}

export function isSafeImageDataUrl(raw: string): boolean {
  const v = stripControlChars(raw).trim();
  if (v.toLowerCase().startsWith('data:image/svg+xml')) {
    return false;
  }
  return SAFE_IMAGE_DATA_URL_RE.test(v);
}

export function sanitizeSafeExternalHttpUrl(raw?: string | null): string {
  const v = normalizeCandidate(raw);
  if (!v) return '';
  if (v.startsWith('//') || v.includes('\\')) return '';
  try {
    const parsed = new URL(v);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

export interface SafeHrefOptions {
  allowRelative?: boolean;
  allowHash?: boolean;
  allowMailto?: boolean;
  allowTel?: boolean;
  allowSafeDocData?: boolean;
  allowSafeImageData?: boolean;
}

export function sanitizeSafeHref(
  raw?: string | null,
  options: SafeHrefOptions = {}
): string {
  const {
    allowRelative = true,
    allowHash = false,
    allowMailto = false,
    allowTel = false,
    allowSafeDocData = false,
    allowSafeImageData = false,
  } = options;

  const v = normalizeCandidate(raw);
  if (!v) return '';

  // Reject backslash tricks and protocol-relative URLs
  if (v.startsWith('//') || (v.startsWith('/') && v.includes('\\'))) return '';

  // Decode-check dangerous scheme prefixes obfuscated with whitespace/case
  const compactLower = v.replace(/\s+/g, '').toLowerCase();
  if (
    compactLower.startsWith('javascript:') ||
    compactLower.startsWith('vbscript:') ||
    compactLower.startsWith('blob:javascript:') ||
    compactLower.startsWith('data:text/html') ||
    compactLower.startsWith('data:application/xhtml') ||
    compactLower.startsWith('data:image/svg+xml')
  ) {
    return '';
  }

  if (allowRelative && v.startsWith('/')) {
    return v;
  }

  if (allowHash && v.startsWith('#')) {
    return v;
  }

  if (allowMailto && /^mailto:/i.test(v)) {
    const addressPart = v.slice(7).split('?')[0].trim();
    if (/^[^\s<>'"\\]+@[^\s<>'"\\]+\.[^\s<>'"\\]+$/.test(addressPart)) {
      return v;
    }
    return '';
  }

  if (allowTel && /^tel:/i.test(v)) {
    const numPart = v.slice(4).trim();
    if (/^[0-9+\-().\s]{3,32}$/.test(numPart)) {
      return `tel:${numPart.replace(/\s+/g, '')}`;
    }
    return '';
  }

  if (compactLower.startsWith('data:')) {
    if (allowSafeDocData && isSafeDocDataUrl(v)) return v;
    if (allowSafeImageData && isSafeImageDataUrl(v)) return v;
    return '';
  }

  return sanitizeSafeExternalHttpUrl(v);
}

export function sanitizeSafeImageSrc(raw?: string | null): string {
  const v = normalizeCandidate(raw);
  if (!v) return '';
  if (v.startsWith('//') || (v.startsWith('/') && v.includes('\\'))) return '';
  if (v.startsWith('/')) return v;
  if (v.toLowerCase().startsWith('data:')) {
    return isSafeImageDataUrl(v) ? v : '';
  }
  return sanitizeSafeExternalHttpUrl(v);
}

export function sanitizeSafeMediaSrc(raw?: string | null): string {
  const v = normalizeCandidate(raw);
  if (!v) return '';
  if (v.startsWith('//') || (v.startsWith('/') && v.includes('\\'))) return '';
  if (v.startsWith('/')) return v;
  return sanitizeSafeExternalHttpUrl(v);
}

export function isSafeDocumentUrl(raw?: string | null): boolean {
  return Boolean(
    sanitizeSafeHref(raw, {
      allowRelative: true,
      allowSafeDocData: true,
    })
  );
}

export function sanitizeSafeDocHref(raw?: string | null): string {
  return sanitizeSafeHref(raw, {
    allowRelative: true,
    allowSafeDocData: true,
  });
}

export function sanitizeSafeNavigationTarget(
  raw?: string | null,
  fallback = '/courses'
): { href: string; isExternal: boolean } {
  const v = normalizeCandidate(raw);
  if (!v) return { href: fallback, isExternal: false };
  if (v.startsWith('/') && !v.startsWith('//') && !v.includes('\\')) {
    return { href: v, isExternal: false };
  }
  const external = sanitizeSafeExternalHttpUrl(v);
  if (external) {
    return { href: external, isExternal: true };
  }
  return { href: fallback, isExternal: false };
}

export function sanitizeCssSegmentKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return SAFE_SEGMENT_KEY_RE.test(trimmed) ? trimmed : null;
}

export function sanitizeCssBorderStyle(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  return ALLOWED_CSS_BORDER_STYLES.has(trimmed) ? trimmed : null;
}

export function sanitizeCssColorToken(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return trimmed;
  }
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^transparent$/i.test(trimmed)) return 'transparent';
  return null;
}

export function sanitizeCssFontFamilyToken(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return ALLOWED_CSS_FONT_FAMILIES.has(trimmed) ? trimmed : null;
}

export function sanitizeCssWeightToken(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return ALLOWED_CSS_WEIGHTS.has(trimmed) ? trimmed : null;
}

export function sanitizeCssFontStyleToken(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  return ALLOWED_CSS_FONT_STYLES.has(trimmed) ? trimmed : null;
}

export function sanitizeCssTextTransformToken(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  return ALLOWED_CSS_TEXT_TRANSFORMS.has(trimmed) ? trimmed : null;
}

export function sanitizeCssAlignToken(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  return ALLOWED_CSS_ALIGNS.has(trimmed) ? trimmed : null;
}

export function sanitizeSafeStyleText(css: string): string {
  if (!css) return '';
  return stripControlChars(css)
    .replace(/<\s*\/?\s*style\b[^>]*>/gi, '')
    .replace(/[<>]/g, '');
}

export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function sanitizeMailtoHref(email?: string | null): string {
  const v = normalizeCandidate(email);
  if (!v) return '';
  if (!/^[^\s<>'"\\?&#]+@[^\s<>'"\\?&#]+\.[^\s<>'"\\?&#]+$/.test(v)) return '';
  return `mailto:${v}`;
}

export function sanitizeTelHref(phone?: string | null): string {
  const v = normalizeCandidate(phone);
  if (!v) return '';
  const compact = v.replace(/\s+/g, '');
  if (!/^[0-9+\-().]{3,32}$/.test(compact)) return '';
  return `tel:${compact}`;
}
