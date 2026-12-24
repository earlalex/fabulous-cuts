// pages/shop/shop.js
import { contentDB } from '../../core/db.js';
import { toast } from '../../utils/toast.js';
import { lazyLoader } from '../../utils/lazyLoader.js';

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function sanitizeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:image/')
  ) {
    return escapeHTML(trimmed);
  }
  return '';
}

export async function initShopPage() {
  console.log('[Shop Page]: Initializing storefront...');

  // 1. Load Customizable Hero Override
  try {
    const pageData = await contentDB.getCustomPageBySlug('shop');
    if (pageData && pageData.hero) {
      const hero = pageData.hero;
      const heroSection = document.getElementById('shop-hero');
      const titleEl = document.getElementById('shop-hero-title');
      const subtitleEl = document.getElementById('shop-hero-subtitle');
      const primaryCta = document.getElementById('shop-hero-primary-cta');
      const secondaryCta = document.getElementById('shop-hero-secondary-cta');

      if (heroSection) {
        if (hero.enabled === false) {
          heroSection.style.display = 'none';
        } else {
          heroSection.style.display = 'block';
          if (hero.backgroundGradient) {
            heroSection.style.background = hero.backgroundGradient;
          }
          if (hero.heroImageUrl) {
            heroSection.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url('${hero.heroImageUrl}')`;
            heroSection.style.backgroundSize = 'cover';
            heroSection.style.backgroundPosition = 'center';
          }
        }
      }

      if (titleEl && hero.title) titleEl.textContent = hero.title;
      if (subtitleEl && hero.subtitle) subtitleEl.textContent = hero.subtitle;

      if (primaryCta) {
        if (hero.primaryCtaText) primaryCta.textContent = hero.primaryCtaText;
        if (hero.primaryCtaUrl) primaryCta.setAttribute('href', hero.primaryCtaUrl);
      }
      if (secondaryCta) {
        if (hero.secondaryCtaText) secondaryCta.textContent = hero.secondaryCtaText;
        if (hero.secondaryCtaUrl) secondaryCta.setAttribute('href', hero.secondaryCtaUrl);
      }
    }
  } catch (err) {
    console.warn('[Shop Page]: Hero loader failed.', err);
  }

  // 2. Load Products Catalog
  const container = document.getElementById('shop-products-container');
  if (!container) return;

  try {
    const products = await contentDB.getContentByType('product', 50);

    // Use Fabulous Cuts seeded products from contentDB cleanly (zero legacy placeholder items)
    const defaultCatalog = [];

    // Merge fetched DB products with default catalog seed entries (deduplicated by product id)
    const catalogMap = new Map();

    // First populate defaults
    defaultCatalog.forEach(item => catalogMap.set(item.id, item));

    // Overwrite / append with custom DB products
    if (Array.isArray(products)) {
      products.forEach(item => catalogMap.set(item.id, item));
    }

    const catalog = Array.from(catalogMap.values());

    // Current filter states
    let activeCategory = 'all';
    let searchQuery = '';
    let activeSort = 'default';

    const renderStars = (rating = 4.8) => {
      const fullStars = Math.floor(rating);
      const emptyStars = 5 - fullStars;
      return `<span style="color: #FF5A65; letter-spacing: 1px;">` + '★'.repeat(fullStars) + '☆'.repeat(emptyStars) + `</span><span style="font-size: 0.8rem; color: #A8A8B3; margin-left: 6px; font-weight: bold;">${rating}</span>`;
    };

    const filterAndRenderCatalog = () => {
      // 1. Filter by category
      let filtered = catalog.filter(p => {
        if (activeCategory === 'all') return true;
        return p.category === activeCategory;
      });

      // 2. Filter by search query (text matching in title, description, and tags)
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        filtered = filtered.filter(p => {
          const matchTitle = (p.title || '').toLowerCase().includes(query);
          const matchDesc = (p.description || '').toLowerCase().includes(query);
          const matchTags = (p.tags || []).some(t => t.toLowerCase().includes(query));
          return matchTitle || matchDesc || matchTags;
        });
      }

      // 3. Sort
      if (activeSort === 'price-asc') {
        filtered.sort((a, b) => {
          const pA = a.pricing?.basePrice || a.price || 0;
          const pB = b.pricing?.basePrice || b.price || 0;
          return pA - pB;
        });
      } else if (activeSort === 'price-desc') {
        filtered.sort((a, b) => {
          const pA = a.pricing?.basePrice || a.price || 0;
          const pB = b.pricing?.basePrice || b.price || 0;
          return pB - pA;
        });
      } else if (activeSort === 'newest') {
        filtered.sort((a, b) => {
          const dA = new Date(a.date || '2026-01-01');
          const dB = new Date(b.date || '2026-01-01');
          return dB - dA;
        });
      } else if (activeSort === 'rating-desc') {
        filtered.sort((a, b) => {
          const rA = a.rating || 0;
          const rB = b.rating || 0;
          return rB - rA;
        });
      }

      // 4. Render Empty Fallback
      if (filtered.length === 0) {
        container.innerHTML = `
          <div style="grid-column: 1 / -1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4rem 2rem; background: #ffffff; border: 1px dashed var(--theme-color-border, #cbd5e1); border-radius: 12px; text-align: center; box-shadow: 0 4px 6px rgba(0,0,0,0.01);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">🔍</div>
            <h3 style="font-size: 1.35rem; font-weight: bold; margin: 0 0 0.5rem 0; color: var(--theme-color-text-primary, #1a202c);">No Products Match Your Search</h3>
            <p style="color: var(--theme-color-text-secondary, #718096); font-size: 0.95rem; margin-bottom: 1.5rem; max-width: 400px;">
              Try adjusting your keyword query, removing filters, or resetting the search to view all items.
            </p>
            <button id="btn-reset-search" class="btn-primary" style="padding: 10px 24px; font-weight: bold; border-radius: 6px; background: var(--theme-color-primary, #2b6cb0); color: white; border: none; cursor: pointer; transition: all 0.2s;">
              Reset Search & Filters
            </button>
          </div>
        `;

        document.getElementById('btn-reset-search')?.addEventListener('click', () => {
          const searchInput = document.getElementById('shop-search-input');
          const sortSelect = document.getElementById('shop-sort-select');

          if (searchInput) searchInput.value = '';
          if (sortSelect) sortSelect.value = 'default';

          searchQuery = '';
          activeSort = 'default';
          activeCategory = 'all';

          document.querySelectorAll('.shop-filter-btn').forEach(btn => {
            if (btn.getAttribute('data-category') === 'all') {
              btn.classList.add('active');
              btn.style.background = 'var(--theme-color-primary, #2b6cb0)';
              btn.style.color = 'white';
            } else {
              btn.classList.remove('active');
              btn.style.background = 'white';
              btn.style.color = 'var(--theme-color-text-secondary)';
            }
          });

          filterAndRenderCatalog();
        });
        return;
      }

      // 5. Render products
      container.innerHTML = filtered.map(item => {
        const id = escapeHTML(item.id || '');
        const title = escapeHTML(item.title || 'Product Item');
        const description = escapeHTML(item.description || '');
        const category = escapeHTML(item.category || '');
        const price = (item.pricing?.basePrice || item.price || 1500) / 100;
        const tags = item.tags || [];
        const rating = item.rating || 4.8;
        const defaultImg = 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&q=80&w=400';
        const rawImgUrl = item.image || item.preview?.featuredImage?.src || defaultImg;
        const imgUrl = sanitizeUrl(rawImgUrl);
        const stripePriceId = escapeHTML(item.pricing?.stripePriceId || item.stripePriceId || '');

        const tagsHtml = tags.map(t => {
          const safeTag = escapeHTML(t);
          return `<a href="/tag/${safeTag}" style="background: rgba(212, 212, 220, 0.1); color: #D4D4DC; border: 1px solid rgba(212, 212, 220, 0.22); font-size: 0.72rem; font-weight: bold; text-decoration: none; padding: 2px 6px; border-radius: 4px;" class="tag-chip">🏷️ ${safeTag}</a>`;
        }).join(' ');

        // Determine stock availability badge details gracefully
        let stockQty = 0;
        let isTracked = false;
        let isLowStock = false;

        if (typeof item.inventory === 'object' && item.inventory !== null) {
          stockQty = item.inventory.stockQuantity !== undefined ? item.inventory.stockQuantity : 0;
          isTracked = item.inventory.trackInventory === true;
          const threshold = item.inventory.lowStockThreshold || 3;
          isLowStock = isTracked && stockQty <= threshold;
        } else if (typeof item.inventory === 'number') {
          stockQty = item.inventory;
          isTracked = true;
          isLowStock = stockQty <= 5;
        }

        let alertBadge = `<span style="color:#34D399; font-size:0.75rem; font-weight:bold;">🟢 In Stock</span>`;
        if (isTracked) {
          if (stockQty <= 0) {
            alertBadge = `<span style="background:rgba(200,30,43,0.22); color:#FCA5A5; font-size:0.75rem; font-weight:bold; padding:4px 8px; border-radius:4px; border:1px solid rgba(200,30,43,0.45); display:inline-block;">❌ Sold Out</span>`;
          } else if (isLowStock) {
            alertBadge = `<span style="background:rgba(200,30,43,0.16); color:#FF858D; font-size:0.75rem; font-weight:bold; padding:4px 8px; border-radius:4px; border:1px solid rgba(200,30,43,0.4); display:inline-block;">⚠️ Low Stock: ${stockQty} left!</span>`;
          }
        } else {
          alertBadge = `<span style="background:rgba(212,212,220,0.12); color:#D4D4DC; font-size:0.75rem; font-weight:bold; padding:4px 8px; border-radius:4px; display:inline-block;">✓ Instant Digital</span>`;
        }

        return `
          <div class="card" style="display: flex; flex-direction: column; justify-content: space-between; border: 1px solid var(--theme-color-border, #24242B); border-radius: 4px; overflow: hidden; background: var(--theme-color-surface, #141418); box-shadow: 0 4px 12px rgba(0,0,0,0.28); transition: transform 0.2s, box-shadow 0.2s; height: 100%;">

            <!-- Product Thumbnail Image with lazyLoader scan formatting -->
            <div style="position: relative; padding-bottom: 60%; height: 0; background: #0B0B0D; overflow: hidden; border-bottom: 1px solid #24242B;">
              <img data-src="${imgUrl}" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3C/svg%3E"
                   alt="${title}"
                   class="lazy-product-img"
                   style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; transition: opacity 0.3s ease-in;" />
            </div>

            <div style="padding: 1.25rem; display: flex; flex-direction: column; flex-grow: 1;">
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.75rem;">
                <span style="font-size: 0.7rem; text-transform: uppercase; font-weight: 800; color: #FF858D; letter-spacing: 0.5px; background: rgba(200, 30, 43, 0.16); border: 1px solid rgba(200, 30, 43, 0.4); padding: 2px 8px; border-radius: 3px;">
                  ${category}
                </span>
                <div>${alertBadge}</div>
              </div>

              <h3 style="margin: 0 0 0.5rem 0; font-size: 1.15rem; font-weight: 800; color: var(--theme-color-text-primary, #F8F7F4); line-height: 1.3;">${title}</h3>

              <!-- Star Ratings -->
              <div style="margin-bottom: 0.75rem; display: flex; align-items: center;">
                ${renderStars(rating)}
              </div>

              <p style="margin: 0 0 1.25rem 0; font-size: 0.88rem; color: var(--theme-color-text-secondary, #A8A8B3); line-height: 1.5; min-height: 2.5rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-overflow: ellipsis;">
                ${description}
              </p>

              <div style="margin-top: auto;">
                <div style="display: flex; gap: 0.25rem; flex-wrap: wrap; margin-bottom: 1rem;">${tagsHtml}</div>

                <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #24242B; padding-top: 1rem; flex-wrap: wrap; gap: 0.5rem;">
                  <span style="font-size: 1.4rem; font-weight: 900; color: #FF6B74;">$${price.toFixed(2)}</span>

                  <div style="display: flex; gap: 0.5rem; width: 100%; margin-top: 0.5rem;">
                    <button class="btn-primary btn-add-product-cart" data-id="${id}" data-price="${price}" data-name="${title}" data-stripe-price-id="${stripePriceId}"
                            style="flex: 1; padding: 10px 12px; font-size: 0.85rem; font-weight: bold; border-radius: 4px; background: var(--theme-color-primary, #C81E2B); color: #FFFFFF; border: none; cursor: pointer; transition: background 0.2s;">
                      Add to Cart
                    </button>
                    <button class="btn-secondary btn-quick-view" data-id="${id}"
                            style="padding: 10px 12px; font-size: 0.85rem; font-weight: bold; border-radius: 4px; background: transparent; color: #F8F7F4; border: 1px solid rgba(212, 212, 220, 0.38); cursor: pointer; transition: all 0.2s; white-space: nowrap;">
                      Quick View
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>
        `;
      }).join('');

      // Invoke the IntersectionObserver scan on our lazy image elements
      lazyLoader.scan(container);

      // Add cart handlers
      container.querySelectorAll('.btn-add-product-cart').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          const id = e.target.getAttribute('data-id');
          const targetItem = catalog.find(p => p.id === id);

          const name = targetItem?.title || e.target.getAttribute('data-name') || 'Product';
          const price = targetItem
            ? (targetItem.pricing?.basePrice || targetItem.price || 0) / 100
            : parseFloat(e.target.getAttribute('data-price') || '0');
          const stripePriceId = targetItem?.pricing?.stripePriceId || targetItem?.stripePriceId || e.target.getAttribute('data-stripe-price-id') || null;

          const { universalCart } = await import('../../utils/eventCart.js');
          universalCart.addItem(null, 'product', id, 1, price, name, stripePriceId);

          toast.success(`Successfully added "${name}" to your shopping cart!`);
        });
      });

      // Add Quick View / Deep Dive handlers
      container.querySelectorAll('.btn-quick-view').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const id = e.target.getAttribute('data-id');
          if (id) {
            window.router.navigateTo(`/detail?id=${id}`);
          }
        });
      });
    };

    // Initial render
    filterAndRenderCatalog();

    // Wire up search input keyup handler
    const searchInput = document.getElementById('shop-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        filterAndRenderCatalog();
      });
    }

    // Wire up category filters
    document.querySelectorAll('.shop-filter-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.shop-filter-btn').forEach(b => {
          b.classList.remove('active');
          b.style.background = 'white';
          b.style.color = 'var(--theme-color-text-secondary)';
        });
        e.target.classList.add('active');
        e.target.style.background = 'var(--theme-color-primary, #2b6cb0)';
        e.target.style.color = 'white';

        activeCategory = e.target.getAttribute('data-category');
        filterAndRenderCatalog();
      });
    });

    // Wire up sort select dropdown
    const sortSelect = document.getElementById('shop-sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        activeSort = e.target.value;
        filterAndRenderCatalog();
      });
    }

  } catch (err) {
    console.error('[Shop Catalog Load Error]:', err);
    container.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#ef4444;padding:3rem;">Error loading product catalog.</p>`;
  }
}
