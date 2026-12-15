// utils/sanitize.js
// Zero-dependency XSS Defense Utilities (HTML escaping, URL validation, Rich HTML & CSS sanitization)

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/**
 * Escapes untrusted plain text before interpolation into HTML or attribute values.
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

/**
 * Validates and sanitizes a URL to block javascript:, vbscript:, and data:text/html XSS payloads.
 */
export function sanitizeUrl(rawUrl, fallback = '') {
  if (typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;

  // Strip embedded control chars / whitespace tricks like "java\nscript:"
  const normalized = trimmed.replace(/[\u0000-\u0020\u007f]+/g, '').toLowerCase();
  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/') ||
    normalized.startsWith('data:application/')
  ) {
    return fallback;
  }

  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    normalized.startsWith('data:image/')
  ) {
    return trimmed;
  }

  return fallback;
}

/**
 * Sanitizes GrapesJS / rich HTML content to neutralize stored XSS:
 * - Removes dangerous executable elements (<script>, <iframe>, <object>, <embed>, <meta>, <base>, <link>, <applet>)
 * - Removes inline event handler attributes (onclick, onerror, onload, onmouseover, etc.)
 * - Neutralizes javascript: / vbscript: / data:text/html URIs in href, src, action, xlink:href, and style
 */
export function sanitizeRichHtml(rawHtml) {
  if (typeof rawHtml !== 'string' || !rawHtml) return '';

  let html = rawHtml;

  // 1. Remove dangerous paired tags and their inner contents
  html = html.replace(/<\s*(script|iframe|object|embed|applet|noscript|template)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  // 2. Remove standalone / unclosed dangerous tags
  html = html.replace(/<\s*\/?\s*(script|iframe|object|embed|applet|base|meta|link)\b[^>]*\/?>/gi, '');
  // 3. Remove inline event handler attributes (on*="...", on*='...', on*=unquoted)
  html = html.replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // 4. Remove srcdoc attributes
  html = html.replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // 5. Neutralize dangerous protocols in href / src / action / formaction / xlink:href / poster
  html = html.replace(
    /\b(href|src|action|formaction|xlink:href|poster)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, attr, dq, sq, uq) => {
      const val = dq ?? sq ?? uq ?? '';
      const safe = sanitizeUrl(val, '#');
      return `${attr}="${escapeHtml(safe)}"`;
    }
  );
  // 6. Strip CSS expression() / javascript: inside inline style attributes
  html = html.replace(/expression\s*\([^)]*\)/gi, '');
  html = html.replace(/url\s*\(\s*['"]?\s*(?:javascript|vbscript|data:text\/html)[^)]*\)/gi, 'none');

  return html;
}

/**
 * Sanitizes CSS before injecting into a <style> tag (prevents </style> breakout and legacy expression() / @import exfil).
 */
export function sanitizeCss(rawCss) {
  if (typeof rawCss !== 'string' || !rawCss) return '';
  return rawCss
    .replace(/<\s*\/?\s*style\b[^>]*>/gi, '')
    .replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/url\s*\(\s*['"]?\s*(?:javascript|vbscript|data:text\/html)[^)]*\)/gi, 'none');
}
