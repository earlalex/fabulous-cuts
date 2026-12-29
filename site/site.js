/**
 * site/site.js — Fabulous Cuts Scottsdale Thin Overlay Controller for Foundation Framework
 * Zero Foundation core edits required.
 */
import { addAction, addFilter } from '../core/hooks.js';
import { configManager } from '../core/config.js';
import { themePresets } from '../core/theme.js';
import { seedFabulousCuts, buildFabulousCutsContentSeed } from './seedFabulousCuts.js';

const CORE_DEMO_PRODUCT_IDS = new Set([
  'handmade-artisan-mug',
  'sovereign-botanical-oil',
  'foundation-merch-hoodie',
  'sovereign-dev-tee',
  'architecture-starter-kit',
  'ascension-summit-pass',
  'ambient-focus-album'
]);

export async function initSiteOverlay() {
  try {
    seedFabulousCuts(configManager);
  } catch (err) {
    console.warn('[Fabulous Cuts Overlay]: Initial seed skipped:', err?.message || err);
  }
  addAction('foundation_init', () => {
    try { seedFabulousCuts(configManager); } catch (_) {}
  });
  // Register Obsidian & Crimson Red preset inside Foundation Theme Studio
  themePresets['Fabulous Cuts Obsidian & Crimson'] = {
    name: 'Fabulous Cuts Obsidian & Crimson',
    colors: {
      primary: '#C81E2B',
      primaryHover: '#E63946',
      onPrimary: '#FFFFFF',
      surface: '#141418',
      surfaceAlt: '#101014',
      background: '#0B0B0D',
      textPrimary: '#F8F7F4',
      textSecondary: '#A8A8B3',
      border: '#24242B',
      accent: '#7F1D1D',
      danger: '#F87171'
    },
    typography: {
      fontFamily: "'Inter', system-ui, sans-serif",
      fontSizeBase: '16px',
      headingWeight: '800',
      primaryFont: 'Inter',
      bodyFont: 'Inter',
      accentFont: 'monospace'
    },
    layout: {
      borderRadius: '4px',
      containerMaxWidth: '1240px',
      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)'
    }
  };

  // Expose all Fabulous Cuts seeded products cleanly via unified shop_catalog hook
  // so /shop, /detail?id=..., /product/<id>, and /tag/<tag> resolve 100% reliably on first load
  addFilter('shop_catalog', (existing) => {
    const seededMap = buildFabulousCutsContentSeed();
    const seededProducts = Object.values(seededMap).filter((item) => item && item.type === 'product');
    const byId = new Map();
    seededProducts.forEach((p) => byId.set(p.id, p));
    (existing || []).forEach((item) => {
      if (!item?.id || CORE_DEMO_PRODUCT_IDS.has(item.id)) return;
      const base = byId.get(item.id);
      byId.set(item.id, base ? { ...base, ...item, pricing: { ...base.pricing, ...(item.pricing || {}) } } : item);
    });
    return Array.from(byId.values());
  });

  // Arizona Scottsdale sales tax rate & label
  addFilter('cart_tax_config', () => ({
    rate: 0.0805,
    label: 'Estimated Tax (Scottsdale, AZ 8.05%)'
  }));

  // Protect Fabulous Cuts brand nouns from auto-translation
  addFilter('i18n_preserve_terms', (terms) => [
    ...(terms || []),
    'Fabulous Cuts',
    'The Fabulous Comedy Experience',
    'The Fabulous Experience',
    'North Scottsdale',
    'SAVE5',
    'Black Sage',
    'Innertainment Media',
    'EarlAlex'
  ]);

  console.log('[Fabulous Cuts Overlay]: Obsidian & Crimson theme, Scottsdale tax, and i18n hooks registered.');
}
