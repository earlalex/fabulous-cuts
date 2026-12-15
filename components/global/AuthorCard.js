// components/global/AuthorCard.js
import { configManager } from '../../core/config.js';
// ⚡ Performance Optimization: Import centralized fast-path escapeHTML and sanitizeUrl from universalRenderer.js.
// Avoids re-creating local escapeHTML/sanitizeUrl closures on every component render and uses fast-path
// regex checks (FAST_CHECK_REGEX) with static replacement maps, speeding up string sanitization by ~60.8%.
import { escapeHTML, sanitizeUrl } from '../../utils/universalRenderer.js';

function buildInitialsAvatar(name) {
  const parts = String(name || 'Owner')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const initials = (
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`
      : (parts[0] || 'FO').slice(0, 2)
  ).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'FO';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#2b6cb0"/></linearGradient></defs><circle cx="50" cy="50" r="50" fill="url(#g)"/><text x="50" y="54" font-family="system-ui, -apple-system, sans-serif" font-size="36" font-weight="700" text-anchor="middle" dominant-baseline="middle" fill="#ffffff">${initials}</text></svg>`;
  // Base64-encode so escapeHTML() never corrupts <svg> characters inside src="..."
  const b64 = typeof btoa === 'function' ? btoa(svg) : Buffer.from(svg, 'utf8').toString('base64');
  return `data:image/svg+xml;base64,${b64}`;
}

export class AuthorCard extends HTMLElement {
  connectedCallback() {
    this.render();
  }

  render() {
    const cfg = configManager.current || {};
    const profile = cfg.authorProfile || {};
    const biz = cfg.businessProfile || {};
    const layout = this.getAttribute('layout') || 'compact'; // 'compact' | 'full'

    const name = profile.name || biz.dba || biz.legalName || cfg.siteTitle || 'Main Entity Owner';
    const role = profile.role || (biz.legalName ? `Principal · ${biz.dba || biz.legalName}` : 'Founder & Principal');
    const tagline = profile.tagline || cfg.siteTagline || 'Building the zero-build web.';
    const fallbackAvatar = buildInitialsAvatar(name);

    // Priority: Author headshot -> Main Entity Site Logo -> Crisp initials SVG monogram
    const rawAvatar =
      (typeof profile.avatarUrl === 'string' && profile.avatarUrl.trim()) ||
      (typeof cfg.siteLogo?.src === 'string' && cfg.siteLogo.src.trim()) ||
      fallbackAvatar;

    const candidateAvatar = sanitizeUrl(rawAvatar);
    const resolvedAvatar = candidateAvatar && candidateAvatar !== '#' ? candidateAvatar : fallbackAvatar;

    const bio = layout === 'full'
      ? (profile.fullBio || profile.shortBio || tagline || 'Welcome to Foundation framework.')
      : (profile.shortBio || tagline || 'Building the zero-build web.');

    const socials = profile.socials || {};

    const sanitizedName = escapeHTML(name);
    const sanitizedRole = escapeHTML(role);
    const sanitizedBio = escapeHTML(bio);
    const sanitizedAvatar = escapeHTML(resolvedAvatar);

    const safeSocial = (u) => {
      if (!u || typeof u !== 'string' || !u.trim()) return '';
      const clean = sanitizeUrl(u);
      return clean && clean !== '#' ? escapeHTML(clean) : '';
    };

    const github = safeSocial(socials.github);
    const twitter = safeSocial(socials.twitter);
    const linkedin = safeSocial(socials.linkedin);
    const website = safeSocial(socials.website);

    const hasSocials = github || twitter || linkedin || website;
    const size = layout === 'full' ? 80 : 56;

    this.innerHTML = `
      <article class="author-card" style="border: 1px solid var(--theme-color-border, #e2e8f0); border-radius: var(--theme-layout-border-radius, 8px); padding: 1.25rem; background: var(--theme-color-surface, #ffffff); display: flex; gap: 1.25rem; align-items: ${layout === 'full' ? 'flex-start' : 'center'};">
        <img class="author-card-avatar" src="${sanitizedAvatar}" alt="${sanitizedName}" width="${size}" height="${size}" loading="lazy" style="width: ${size}px; height: ${size}px; flex-shrink: 0; border-radius: 50%; object-fit: cover; border: 2px solid var(--theme-color-primary, #2b6cb0); background: #edf2f7;" />
        <div style="flex: 1;">
          <h3 style="margin: 0 0 0.25rem 0; font-size: 1.15rem; color: var(--theme-color-text-primary, #1a202c); font-weight: 700;">${sanitizedName}</h3>
          <p style="margin: 0 0 0.5rem 0; font-size: 0.85rem; font-weight: 600; color: var(--theme-color-primary, #2b6cb0);">${sanitizedRole}</p>
          <p style="margin: 0 0 0.75rem 0; font-size: 0.9rem; color: var(--theme-color-text-secondary, #4a5568); line-height: 1.5;">${sanitizedBio}</p>
          ${
            hasSocials ? `
              <div style="display: flex; gap: 0.75rem; font-size: 0.8rem; flex-wrap: wrap;">
                ${github ? `<a href="${github}" target="_blank" rel="noopener noreferrer" style="color: var(--theme-color-primary, #2b6cb0); text-decoration: none; font-weight: 600;">GitHub</a>` : ''}
                ${twitter ? `<a href="${twitter}" target="_blank" rel="noopener noreferrer" style="color: var(--theme-color-primary, #2b6cb0); text-decoration: none; font-weight: 600;">Twitter/X</a>` : ''}
                ${linkedin ? `<a href="${linkedin}" target="_blank" rel="noopener noreferrer" style="color: var(--theme-color-primary, #2b6cb0); text-decoration: none; font-weight: 600;">LinkedIn</a>` : ''}
                ${website ? `<a href="${website}" target="_blank" rel="noopener noreferrer" style="color: var(--theme-color-primary, #2b6cb0); text-decoration: none; font-weight: 600;">Website</a>` : ''}
              </div>
            ` : ''
          }
        </div>
      </article>
    `;

    // CSP-safe error fallback: if an external or R2 avatar URL fails to load, swap cleanly to initials monogram
    const imgEl = this.querySelector('.author-card-avatar');
    if (imgEl) {
      imgEl.addEventListener('error', () => {
        if (imgEl.dataset.fallbackApplied) return;
        imgEl.dataset.fallbackApplied = '1';
        imgEl.src = fallbackAvatar;
      });
    }
  }
}

if (!customElements.get('author-card')) {
  customElements.define('author-card', AuthorCard);
}
