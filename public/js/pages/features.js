import { getDict, escapeHtml } from '../i18n/index.js';
import { state } from '../state.js';
import { icon } from '../icons.js';

export function renderFeaturesPage() {
  const t = getDict(state.lang);
  const botUrl = escapeHtml(state.config.botUrl || 'https://t.me/AiYordamci_bot');
  const videoLive = Boolean(state.config.features?.videoGenerationAvailable);

  const blocks = t.features.items.map((item) => {
    let badgeHtml = `<span class="badge badge--success">${escapeHtml(t.common.available)}</span>`;
    let extraNotice = '';

    if (item.status === 'planDependent') {
      badgeHtml = `<span class="badge badge--accent">${escapeHtml(t.common.planDependent)}</span>`;
      extraNotice = `
        <div class="notice notice--info" style="margin-top:1.25rem;">
          ${icon('info', 'notice-icon')}
          <span>${escapeHtml(t.features.planNote)}</span>
        </div>
      `;
    } else if (item.status === 'videoDynamic') {
      badgeHtml = videoLive
        ? `<span class="badge badge--success">${escapeHtml(t.common.available)}</span>`
        : `<span class="badge badge--warning">${escapeHtml(t.common.comingSoon)}</span>`;
      extraNotice = `
        <div class="notice ${videoLive ? 'notice--success' : 'notice--warning'}" style="margin-top:1.25rem;">
          ${icon(videoLive ? 'check' : 'alert', 'notice-icon')}
          <span><strong>${escapeHtml(t.features.videoStatusLabel)}:</strong> ${escapeHtml(videoLive ? t.features.videoAvailableText : t.features.videoComingSoonText)}</span>
        </div>
      `;
    }

    const langsBlock = item.showLanguages
      ? `
        <div style="margin-top:1.25rem;">
          <div class="feature-aside-label" style="margin-bottom:0.5rem;">${escapeHtml(t.features.languagesLabel)}</div>
          <div class="lang-chips" style="margin-top:0;">
            ${t.features.languagesList.map((langName) => `<span class="badge badge--neutral">${escapeHtml(langName)}</span>`).join('')}
          </div>
        </div>
      `
      : '';

    return `
      <article class="feature-block" id="${escapeHtml(item.id)}">
        <div>
          <div class="feature-block-head">
            <div class="card-icon" style="margin-bottom:0;">${icon(item.icon)}</div>
            <h2>${escapeHtml(item.title)}</h2>
            ${badgeHtml}
          </div>
          <p class="feature-block-desc">${escapeHtml(item.desc)}</p>
          <ul class="check-list">
            ${item.capabilities.map((cap) => `<li>${icon('check')}<span>${escapeHtml(cap)}</span></li>`).join('')}
          </ul>
          ${langsBlock}
          ${extraNotice}
        </div>
        <aside class="feature-aside">
          <div class="feature-aside-label">${escapeHtml(t.features.examplesLabel)}</div>
          ${item.examples.map((ex) => `<div class="feature-example-item">${escapeHtml(ex)}</div>`).join('')}
        </aside>
      </article>
    `;
  }).join('');

  return `
    <section class="page-hero">
      <div class="container page-hero-grid page-hero-grid--split">
        <div>
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="/" data-link>${escapeHtml(t.nav.home)}</a>
            <span class="breadcrumb-sep">/</span>
            <span>${escapeHtml(t.nav.features)}</span>
          </nav>
          <span class="eyebrow">${escapeHtml(t.features.eyebrow)}</span>
          <h1>${escapeHtml(t.features.title)}</h1>
          <p>${escapeHtml(t.features.lead)}</p>
          <div class="page-hero-actions">
            <a href="${botUrl}" class="btn btn--primary" target="_blank" rel="noopener noreferrer">
              ${icon('telegram')}
              <span>${escapeHtml(t.common.openBot)}</span>
            </a>
            <a href="/pricing" class="btn btn--secondary" data-link>
              <span>${escapeHtml(t.nav.pricing)}</span>
              ${icon('arrowRight')}
            </a>
          </div>
        </div>
        <div class="media-frame" style="aspect-ratio:4/3;">
          <img src="/assets/multimodal-glass.jpg" alt="Minimalist glass, cobalt lens, and aluminum soundwave symbolizing text, image, and voice" />
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        ${blocks}
      </div>
    </section>
  `;
}
