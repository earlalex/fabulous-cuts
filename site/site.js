/**
 * site/site.js — Fabulous Cuts Scottsdale Thin Overlay Controller for Foundation Framework
 * Zero Foundation core edits required.
 */
import { addAction, addFilter } from '../core/hooks.js';
import { configManager } from '../core/config.js';
import { themePresets } from '../core/theme.js';
import { seedFabulousCuts } from './seedFabulousCuts.js';

export async function initSiteOverlay() {
  try {
    seedFabulousCuts(configManager);
  } catch (err) {
    console.warn('[Fabulous Cuts Overlay]: Initial seed skipped:', err?.message || err);
  }
  addAction('foundation_init', () => {
    try { seedFabulousCuts(configManager); } catch (_) {}
  });
  // Register Obsidian & Brass preset inside Foundation Theme Studio
  themePresets['Fabulous Cuts Obsidian & Brass'] = {
    name: 'Fabulous Cuts Obsidian & Brass',
    colors: {
      primary: '#C89B3C',
      primaryHover: '#E0B454',
      surface: '#16191D',
      surfaceAlt: '#121519',
      background: '#0E1012',
      textPrimary: '#F4F4F6',
      textSecondary: '#A0A8B4',
      border: '#1F242A',
      accent: '#8B4513',
      danger: '#D94F4F'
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
    'SAVE5'
  ]);

  console.log('[Fabulous Cuts Overlay]: Obsidian & Brass theme, Scottsdale tax, and i18n hooks registered.');
}
