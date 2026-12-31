import { getDict, escapeHtml } from '../i18n/index.js';
import { state } from '../state.js';
import { icon } from '../icons.js';

export function renderHowItWorksPage() {
  const t = getDict(state.lang);
  const botUrl = escapeHtml(state.config.botUrl || 'https://t.me/AiYordamci_bot');

  return `
    <section class="page-hero">
      <div class="container page-hero-grid page-hero-grid--split">
        <div>
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="/" data-link>${escapeHtml(t.nav.home)}</a>
            <span class="breadcrumb-sep">/</span>
            <span>${escapeHtml(t.nav.howItWorks)}</span>
          </nav>
          <span class="eyebrow">${escapeHtml(t.howItWorks.eyebrow)}</span>
          <h1>${escapeHtml(t.howItWorks.title)}</h1>
          <p>${escapeHtml(t.howItWorks.lead)}</p>
          <div class="page-hero-actions">
            <a href="${botUrl}" class="btn btn--primary" target="_blank" rel="noopener noreferrer">
              ${icon('telegram')}
              <span>${escapeHtml(t.common.openBot)}</span>
            </a>
            <a href="/faq" class="btn btn--secondary" data-link>
              <span>${escapeHtml(t.nav.faq)}</span>
            </a>
          </div>
        </div>
        <div>
          <div class="media-frame" style="aspect-ratio:4/3;">
            <img src="/assets/guide-workflow.jpg" alt="Smartphone displaying clean conversational messaging workflow" />
          </div>
          <p style="margin-top:0.65rem;font-size:0.82rem;color:var(--ink-muted);text-align:center;">${escapeHtml(t.howItWorks.mediaCaption)}</p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="steps-grid">
          ${t.howItWorks.steps.map((step) => `
            <article class="card step-card">
              <span class="step-num">${escapeHtml(step.num)}</span>
              <h2 style="font-size:1.22rem;">${escapeHtml(step.title)}</h2>
              <p class="card-text">${escapeHtml(step.desc)}</p>
              <div class="step-tip">${escapeHtml(step.tip)}</div>
            </article>
          `).join('')}
        </div>
      </div>
    </section>

    <section class="section section--alt">
      <div class="container container--narrow">
        <div class="card">
          <h2 style="font-size:1.45rem;margin-bottom:1.1rem;">${escapeHtml(t.howItWorks.tipsTitle)}</h2>
          <ul class="check-list">
            ${t.howItWorks.tips.map((tip) => `<li>${icon('check')}<span>${escapeHtml(tip)}</span></li>`).join('')}
          </ul>
          <div style="margin-top:1.75rem;">
            <a href="${botUrl}" class="btn btn--primary" target="_blank" rel="noopener noreferrer">
              ${icon('telegram')}
              <span>${escapeHtml(t.common.openBot)}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}
