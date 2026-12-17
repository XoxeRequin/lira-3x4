import { POLAROID_ALL_PRELOADED_FONTS } from '../types/layout';

const PRELOADED_FONT_SET = new Set(
  POLAROID_ALL_PRELOADED_FONTS.map((f) => f.id.toLowerCase())
);

export function normalizeGoogleFontName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function isPreloadedPolaroidFont(fontName: string): boolean {
  return PRELOADED_FONT_SET.has(normalizeGoogleFontName(fontName).toLowerCase());
}

export function buildGoogleFontCssUrl(fontName: string): string {
  const normalized = normalizeGoogleFontName(fontName);
  const familyParam = normalized
    .split(' ')
    .map((part) => encodeURIComponent(part))
    .join('+');
  return `https://fonts.googleapis.com/css2?family=${familyParam}&display=swap`;
}

function injectGoogleFontStylesheet(fontName: string): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);

  const normalized = normalizeGoogleFontName(fontName);
  if (!normalized) return Promise.resolve(false);
  if (isPreloadedPolaroidFont(normalized)) return Promise.resolve(true);

  const key = normalized.toLowerCase();
  const existing = document.head.querySelector<HTMLLinkElement>(
    `link[data-dynamic-gfont="${CSS.escape(key)}"]`
  );
  if (existing) {
    if (existing.dataset.status === 'loaded') return Promise.resolve(true);
    if (existing.dataset.status === 'error') {
      existing.remove();
    } else {
      return new Promise((resolve) => {
        existing.addEventListener('load', () => resolve(true), { once: true });
        existing.addEventListener('error', () => resolve(false), { once: true });
        setTimeout(() => resolve(true), 8000);
      });
    }
  }

  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = buildGoogleFontCssUrl(normalized);
    link.dataset.dynamicGfont = key;
    link.dataset.status = 'loading';

    const timer = window.setTimeout(() => {
      if (link.dataset.status === 'loading') {
        link.dataset.status = 'loaded';
        resolve(true);
      }
    }, 8000);

    link.onload = () => {
      window.clearTimeout(timer);
      link.dataset.status = 'loaded';
      resolve(true);
    };

    link.onerror = () => {
      window.clearTimeout(timer);
      link.dataset.status = 'error';
      link.remove();
      resolve(false);
    };

    document.head.appendChild(link);
  });
}

export async function ensureGoogleFontLoaded(
  rawFontName: string,
  weight = 400
): Promise<{ ok: boolean; fontName: string }> {
  const fontName = normalizeGoogleFontName(rawFontName);
  if (!fontName) {
    return { ok: false, fontName: '' };
  }

  const stylesheetOk = await injectGoogleFontStylesheet(fontName);
  if (!stylesheetOk) {
    return { ok: false, fontName };
  }

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      const faces = await document.fonts.load(
        `${weight} 48px "${fontName}"`,
        'AaBbCc123'
      );
      await document.fonts.ready;
      const available =
        faces.length > 0 ||
        document.fonts.check(`${weight} 48px "${fontName}"`, 'AaBbCc123');
      if (!available && !isPreloadedPolaroidFont(fontName)) {
        return { ok: false, fontName };
      }
    } catch {
      return { ok: false, fontName };
    }
  }

  return { ok: true, fontName };
}
