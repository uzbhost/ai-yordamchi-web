import { getDict, escapeHtml, formatDate, pickLocalized, sanitizeUrl } from '../i18n/index.js';
import { state } from '../state.js';
import { icon } from '../icons.js';

const CATEGORIES = ['all', 'updates', 'features', 'announcements', 'guides', 'maintenance'];

export function getFilteredNews() {
  const cat = state.newsFilterCategory;
  const q = state.newsSearch.trim().toLowerCase();
  return [...state.news]
    .sort((a, b) => new Date(b.publishAt || 0) - new Date(a.publishAt || 0))
    .filter((item) => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (!q) return true;
      const title = pickLocalized(item.title, state.lang).toLowerCase();
      const excerpt = pickLocalized(item.excerpt, state.lang).toLowerCase();
      const body = pickLocalized(item.body, state.lang).toLowerCase();
      return title.includes(q) || excerpt.includes(q) || body.includes(q);
    });
}

export function renderNewsListMarkup() {
  const t = getDict(state.lang);

  if (state.newsError) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${icon('alert')}</div>
        <h3>${escapeHtml(t.common.errorLoad)}</h3>
        <div class="empty-actions" style="margin-top:1.25rem;">
          <button type="button" class="btn btn--secondary" data-action="retry-news">${escapeHtml(t.common.retry)}</button>
        </div>
      </div>
    `;
  }

  if (!state.newsLoaded) {
    return `<div class="skeleton-grid"><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div></div>`;
  }

  if (!state.news.length) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${icon('newspaper')}</div>
        <h3>${escapeHtml(t.news.emptyTitle)}</h3>
        <p>${escapeHtml(t.news.emptyDesc)}</p>
        <div class="empty-actions">
          <a href="${escapeHtml(state.config.botUrl)}" class="btn btn--primary" target="_blank" rel="noopener noreferrer">
            ${icon('telegram')}
            <span>${escapeHtml(t.common.openBot)}</span>
          </a>
          <a href="/admin" class="btn btn--secondary" data-link>
            ${icon('settings')}
            <span>${escapeHtml(t.nav.admin)}</span>
          </a>
        </div>
      </div>
    `;
  }

  const items = getFilteredNews();
  if (!items.length) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${icon('search')}</div>
        <h3>${escapeHtml(t.news.noResultsTitle)}</h3>
        <p>${escapeHtml(t.news.noResultsDesc)}</p>
        <div class="empty-actions">
          <button type="button" class="btn btn--secondary" data-action="reset-news-filters">${escapeHtml(t.news.resetFilters)}</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="grid-3">
      ${items.map((item) => {
        const title = pickLocalized(item.title, state.lang);
        const excerpt = pickLocalized(item.excerpt, state.lang);
        const catLabel = t.news.categories[item.category] || item.category;
        const cover = sanitizeUrl(item.coverImage);
        return `
          <article class="news-card">
            ${cover ? `<div class="news-card-media"><img src="${escapeHtml(cover)}" alt="${escapeHtml(title)}" loading="lazy" /></div>` : ''}
            <div class="news-card-body">
              <div class="news-card-meta">
                ${item.featured ? `<span class="badge badge--warning">${icon('star')}${escapeHtml(t.common.important)}</span>` : ''}
                <span class="badge badge--accent">${escapeHtml(catLabel)}</span>
                <span>${escapeHtml(formatDate(item.publishAt, state.lang))}</span>
              </div>
              <h2 class="news-card-title">${escapeHtml(title)}</h2>
              <p class="news-card-excerpt">${escapeHtml(excerpt)}</p>
              <a href="/news/${encodeURIComponent(item.slug)}" class="news-card-foot" data-link>
                <span>${escapeHtml(t.common.readMore)}</span>
                ${icon('arrowRight')}
              </a>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;
}

export function renderNewsPage() {
  const t = getDict(state.lang);

  return `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/" data-link>${escapeHtml(t.nav.home)}</a>
          <span class="breadcrumb-sep">/</span>
          <span>${escapeHtml(t.nav.news)}</span>
        </nav>
        <span class="eyebrow">${escapeHtml(t.news.eyebrow)}</span>
        <h1>${escapeHtml(t.news.title)}</h1>
        <p>${escapeHtml(t.news.lead)}</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        ${state.news.length ? `
          <div class="news-toolbar">
            <div class="tab-row" role="tablist" aria-label="News categories">
              ${CATEGORIES.map((cat) => {
                const active = state.newsFilterCategory === cat;
                return `<button type="button" class="tab-btn${active ? ' is-active' : ''}" data-action="news-category" data-category="${cat}">${escapeHtml(t.news.categories[cat] || cat)}</button>`;
              }).join('')}
            </div>
            <div class="search-box">
              ${icon('search')}
              <label for="news-search-input" class="sr-only">${escapeHtml(t.news.searchPlaceholder)}</label>
              <input
                type="search"
                id="news-search-input"
                class="input"
                placeholder="${escapeHtml(t.news.searchPlaceholder)}"
                value="${escapeHtml(state.newsSearch)}"
                data-action="news-search"
              />
            </div>
          </div>
        ` : ''}
        <div id="news-list-root">
          ${renderNewsListMarkup()}
        </div>
      </div>
    </section>
  `;
}

export function renderNewsArticlePage(slug) {
  const t = getDict(state.lang);
  const sorted = [...state.news].sort((a, b) => new Date(b.publishAt || 0) - new Date(a.publishAt || 0));
  const idx = sorted.findIndex((item) => item.slug === slug);

  if (idx === -1) {
    return `
      <section class="section">
        <div class="container">
          <div class="empty-state">
            <div class="empty-state-icon">${icon('newspaper')}</div>
            <h1 style="font-size:1.65rem;margin-bottom:0.5rem;">${escapeHtml(t.news.articleNotFoundTitle)}</h1>
            <p>${escapeHtml(t.news.articleNotFoundDesc)}</p>
            <div class="empty-actions">
              <a href="/news" class="btn btn--primary" data-link>${icon('arrowLeft')}<span>${escapeHtml(t.common.backToNews)}</span></a>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  const item = sorted[idx];
  const prevItem = sorted[idx + 1] || null;
  const nextItem = sorted[idx - 1] || null;
  const title = pickLocalized(item.title, state.lang);
  const excerpt = pickLocalized(item.excerpt, state.lang);
  const body = pickLocalized(item.body, state.lang);
  const paragraphs = String(body || '').split(/\n{1,}/).map((p) => p.trim()).filter(Boolean);
  const catLabel = t.news.categories[item.category] || item.category;
  const cover = sanitizeUrl(item.coverImage);
  const shareUrl = `${window.location.origin}/news/${encodeURIComponent(item.slug)}`;
  const tgShare = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`;
  const xShare = `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`;
  const liShare = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  return `
    <section class="section">
      <div class="container article-wrap">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/" data-link>${escapeHtml(t.nav.home)}</a>
          <span class="breadcrumb-sep">/</span>
          <a href="/news" data-link>${escapeHtml(t.nav.news)}</a>
          <span class="breadcrumb-sep">/</span>
          <span>${escapeHtml(catLabel)}</span>
        </nav>

        <div class="news-card-meta" style="margin-bottom:0.85rem;">
          ${item.featured ? `<span class="badge badge--warning">${icon('star')}${escapeHtml(t.common.important)}</span>` : ''}
          <span class="badge badge--accent">${escapeHtml(catLabel)}</span>
          <span>${escapeHtml(t.news.publishedOn)}: ${escapeHtml(formatDate(item.publishAt, state.lang))}</span>
        </div>

        <h1 style="font-size:clamp(1.85rem,3.4vw,2.65rem);">${escapeHtml(title)}</h1>
        ${excerpt ? `<p class="section-lead" style="margin-top:0.9rem;">${escapeHtml(excerpt)}</p>` : ''}

        ${cover ? `<div class="article-cover"><img src="${escapeHtml(cover)}" alt="${escapeHtml(title)}" /></div>` : ''}

        <div class="article-content" style="margin-top:1.75rem;">
          ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>

        <div class="article-share">
          <strong style="font-size:0.9rem;">${escapeHtml(t.news.shareTitle)}</strong>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
            <a href="${escapeHtml(tgShare)}" class="btn btn--secondary btn--sm" target="_blank" rel="noopener noreferrer">
              ${icon('telegram')}
              <span>${escapeHtml(t.common.shareTelegram)}</span>
            </a>
            <a href="${escapeHtml(xShare)}" class="btn btn--secondary btn--sm" target="_blank" rel="noopener noreferrer">
              ${icon('share')}
              <span>${escapeHtml(t.common.shareX)}</span>
            </a>
            <a href="${escapeHtml(liShare)}" class="btn btn--secondary btn--sm" target="_blank" rel="noopener noreferrer">
              ${icon('share')}
              <span>${escapeHtml(t.common.shareLinkedIn)}</span>
            </a>
            <button type="button" class="btn btn--secondary btn--sm" data-action="copy-url" data-url="${escapeHtml(shareUrl)}">
              ${icon('copy')}
              <span>${escapeHtml(t.common.copyLink)}</span>
            </button>
          </div>
        </div>

        <div class="article-nav">
          ${prevItem ? `
            <a href="/news/${encodeURIComponent(prevItem.slug)}" class="article-nav-card" data-link>
              <span class="article-nav-label">${escapeHtml(t.common.previous)}</span>
              <span class="article-nav-title">${escapeHtml(pickLocalized(prevItem.title, state.lang))}</span>
            </a>
          ` : `<div></div>`}
          ${nextItem ? `
            <a href="/news/${encodeURIComponent(nextItem.slug)}" class="article-nav-card" style="text-align:right;" data-link>
              <span class="article-nav-label">${escapeHtml(t.common.next)}</span>
              <span class="article-nav-title">${escapeHtml(pickLocalized(nextItem.title, state.lang))}</span>
            </a>
          ` : `<div></div>`}
        </div>

        <div style="margin-top:2rem;">
          <a href="/news" class="btn btn--ghost" data-link>
            ${icon('arrowLeft')}
            <span>${escapeHtml(t.common.backToNews)}</span>
          </a>
        </div>
      </div>
    </section>
  `;
}
