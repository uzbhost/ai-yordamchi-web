import { getDict, escapeHtml, pickLocalized } from '../i18n/index.js';
import { state } from '../state.js';
import { icon } from '../icons.js';

export function renderPricingPage() {
  const t = getDict(state.lang);
  const L = t.pricing.labels;
  const botUrl = escapeHtml(state.config.botUrl || 'https://t.me/AiYordamci_bot');
  const plans = state.config.plans?.length ? state.config.plans : t.pricing.fallbackPlans;
  const placeholderText = t.common.configuredByAdmin;

  const valOrPlaceholder = (v) => {
    const localized = pickLocalized(v, state.lang);
    return localized && String(localized).trim() ? String(localized).trim() : placeholderText;
  };

  const cards = plans.map((plan) => {
    const name = valOrPlaceholder(plan.name);
    const summary = pickLocalized(plan.summary, state.lang);
    const hasPrice = Boolean(plan.price && pickLocalized(plan.price, state.lang));
    const extras = Array.isArray(plan.extras)
      ? plan.extras
      : (pickLocalized(plan.extras, state.lang) ? [pickLocalized(plan.extras, state.lang)] : []);

    return `
      <article class="plan-card${plan.highlighted ? ' plan-card--highlighted' : ''}">
        <div class="plan-head">
          <h2 style="font-size:1.3rem;">${escapeHtml(name)}</h2>
          ${!hasPrice ? `<span class="badge badge--neutral">${escapeHtml(L.placeholderBadge)}</span>` : ''}
        </div>
        ${summary ? `<p class="card-text">${escapeHtml(summary)}</p>` : ''}

        <div class="plan-price-row">
          <div class="plan-price">${escapeHtml(valOrPlaceholder(plan.price))}</div>
          <div class="plan-period">${escapeHtml(L.duration)}: ${escapeHtml(valOrPlaceholder(plan.duration))}</div>
        </div>

        <div class="plan-limits">
          <div class="plan-limit-row">
            <span class="plan-limit-label">${escapeHtml(L.textLimit)}</span>
            <span class="plan-limit-value">${escapeHtml(valOrPlaceholder(plan.limits?.text))}</span>
          </div>
          <div class="plan-limit-row">
            <span class="plan-limit-label">${escapeHtml(L.imageLimit)}</span>
            <span class="plan-limit-value">${escapeHtml(valOrPlaceholder(plan.limits?.image))}</span>
          </div>
          <div class="plan-limit-row">
            <span class="plan-limit-label">${escapeHtml(L.sttLimit)}</span>
            <span class="plan-limit-value">${escapeHtml(valOrPlaceholder(plan.limits?.stt))}</span>
          </div>
          <div class="plan-limit-row">
            <span class="plan-limit-label">${escapeHtml(L.ttsLimit)}</span>
            <span class="plan-limit-value">${escapeHtml(valOrPlaceholder(plan.limits?.tts))}</span>
          </div>
        </div>

        ${extras.length ? `
          <ul class="check-list" style="margin-bottom:1.5rem;">
            ${extras.map((ex) => `<li>${icon('check')}<span>${escapeHtml(pickLocalized(ex, state.lang))}</span></li>`).join('')}
          </ul>
        ` : ''}

        <div class="plan-footer">
          <a href="${botUrl}" class="btn ${plan.highlighted ? 'btn--primary' : 'btn--secondary'} btn--full" target="_blank" rel="noopener noreferrer">
            ${icon('telegram')}
            <span>${escapeHtml(L.activate)}</span>
          </a>
        </div>
      </article>
    `;
  }).join('');

  const rows = [
    { label: L.price, get: (p) => valOrPlaceholder(p.price) },
    { label: L.duration, get: (p) => valOrPlaceholder(p.duration) },
    { label: L.textLimit, get: (p) => valOrPlaceholder(p.limits?.text) },
    { label: L.imageLimit, get: (p) => valOrPlaceholder(p.limits?.image) },
    { label: L.sttLimit, get: (p) => valOrPlaceholder(p.limits?.stt) },
    { label: L.ttsLimit, get: (p) => valOrPlaceholder(p.limits?.tts) },
  ];

  return `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/" data-link>${escapeHtml(t.nav.home)}</a>
          <span class="breadcrumb-sep">/</span>
          <span>${escapeHtml(t.nav.pricing)}</span>
        </nav>
        <span class="eyebrow">${escapeHtml(t.pricing.eyebrow)}</span>
        <h1>${escapeHtml(t.pricing.title)}</h1>
        <p>${escapeHtml(t.pricing.lead)}</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="notice notice--warning" style="margin-bottom:2rem;">
          ${icon('alert', 'notice-icon')}
          <div>
            <strong>${escapeHtml(t.pricing.noticeTitle)}:</strong>
            ${escapeHtml(t.pricing.noticeText)}
          </div>
        </div>

        <div class="pricing-grid">
          ${cards}
        </div>

        <div style="margin-top:3.5rem;">
          <h2 style="font-size:1.5rem;margin-bottom:1.25rem;">${escapeHtml(t.pricing.comparisonTitle)}</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${escapeHtml(L.parameter)}</th>
                  ${plans.map((p) => `<th>${escapeHtml(valOrPlaceholder(p.name))}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${rows.map((row) => `
                  <tr>
                    <td>${escapeHtml(row.label)}</td>
                    ${plans.map((p) => `<td>${escapeHtml(row.get(p))}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="notice notice--info" style="margin-top:2rem;">
          ${icon('info', 'notice-icon')}
          <span>${escapeHtml(t.pricing.backendBanner)} <a href="/admin" class="text-link" data-link>${escapeHtml(t.nav.admin)}</a></span>
        </div>
      </div>
    </section>
  `;
}
