import { getDict, escapeHtml } from '../i18n/index.js';
import { state } from '../state.js';
import { icon } from '../icons.js';

export function renderFaqResultsMarkup() {
  const t = getDict(state.lang);
  const catFilter = state.faqFilterCategory;
  const q = state.faqSearch.trim().toLowerCase();

  const filteredGroups = t.faq.categories
    .filter((g) => catFilter === 'all' || g.id === catFilter)
    .map((g) => ({
      ...g,
      items: g.items.filter((qa) => !q || qa.q.toLowerCase().includes(q) || qa.a.toLowerCase().includes(q)),
    }))
    .filter((g) => g.items.length > 0);

  if (!filteredGroups.length) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${icon('search')}</div>
        <h3>${escapeHtml(t.faq.noResultsTitle)}</h3>
        <p>${escapeHtml(t.faq.noResultsDesc)}</p>
        <div class="empty-actions">
          <button type="button" class="btn btn--secondary" data-action="reset-faq-filters">${escapeHtml(t.news.resetFilters)}</button>
          <a href="/contact" class="btn btn--primary" data-link>${escapeHtml(t.faq.goToContact)}</a>
        </div>
      </div>
    `;
  }

  return filteredGroups.map((group, gIdx) => `
    <div class="faq-group" id="faq-${escapeHtml(group.id)}">
      <div class="faq-group-title">
        <h2>${escapeHtml(group.title)}</h2>
        <span class="badge badge--neutral">${group.items.length}</span>
      </div>
      <div class="accordion">
        ${group.items.map((qa, iIdx) => {
          const openFirst = !q && gIdx === 0 && iIdx === 0;
          return `
            <div class="accordion-item${openFirst ? ' is-open' : ''}" data-accordion>
              <button type="button" class="accordion-trigger" data-action="toggle-accordion" aria-expanded="${openFirst}">
                <span>${escapeHtml(qa.q)}</span>
                ${icon('chevronDown', 'accordion-chevron')}
              </button>
              <div class="accordion-panel">
                <div class="accordion-panel-inner">
                  <div class="accordion-body">${escapeHtml(qa.a)}</div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `).join('');
}

export function renderFaqPage() {
  const t = getDict(state.lang);

  return `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/" data-link>${escapeHtml(t.nav.home)}</a>
          <span class="breadcrumb-sep">/</span>
          <span>${escapeHtml(t.nav.faq)}</span>
        </nav>
        <span class="eyebrow">${escapeHtml(t.faq.eyebrow)}</span>
        <h1>${escapeHtml(t.faq.title)}</h1>
        <p>${escapeHtml(t.faq.lead)}</p>
      </div>
    </section>

    <section class="section">
      <div class="container container--narrow">
        <div class="faq-controls">
          <div class="search-box">
            ${icon('search')}
            <label for="faq-search-input" class="sr-only">${escapeHtml(t.faq.searchPlaceholder)}</label>
            <input
              type="search"
              id="faq-search-input"
              class="input"
              placeholder="${escapeHtml(t.faq.searchPlaceholder)}"
              value="${escapeHtml(state.faqSearch)}"
              data-action="faq-search"
            />
          </div>
          <div class="tab-row" role="tablist" aria-label="FAQ categories">
            <button type="button" class="tab-btn${state.faqFilterCategory === 'all' ? ' is-active' : ''}" data-action="faq-category" data-category="all">${escapeHtml(t.common.all)}</button>
            ${t.faq.categories.map((cat) => `
              <button type="button" class="tab-btn${state.faqFilterCategory === cat.id ? ' is-active' : ''}" data-action="faq-category" data-category="${escapeHtml(cat.id)}">${escapeHtml(cat.title)}</button>
            `).join('')}
          </div>
        </div>

        <div id="faq-results-root">
          ${renderFaqResultsMarkup()}
        </div>

        <div class="cta-band" style="margin-top:3rem;">
          <div class="cta-band-copy">
            <h2 style="font-size:1.45rem;">${escapeHtml(t.faq.stillNeedHelpTitle)}</h2>
            <p>${escapeHtml(t.faq.stillNeedHelpDesc)}</p>
          </div>
          <div class="cta-band-actions">
            <a href="/contact" class="btn btn--primary" data-link>${escapeHtml(t.faq.goToContact)}</a>
          </div>
        </div>
      </div>
    </section>
  `;
}
