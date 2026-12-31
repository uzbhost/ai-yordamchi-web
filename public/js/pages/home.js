import { getDict, escapeHtml, formatDate, pickLocalized, sanitizeUrl } from '../i18n/index.js';
import { state } from '../state.js';
import { icon } from '../icons.js';

function renderPlanSnapshot(t) {
  const plans = state.config.plans?.length ? state.config.plans : t.pricing.fallbackPlans;
  return plans.slice(0, 3).map((plan) => {
    const name = pickLocalized(plan.name, state.lang);
    const price = plan.price ? pickLocalized(plan.price, state.lang) : t.common.configuredByAdmin;
    const duration = plan.duration ? pickLocalized(plan.duration, state.lang) : t.pricing.labels.placeholderBadge;
    const summary = pickLocalized(plan.summary, state.lang) || '';
    return `
      <article class="plan-card${plan.highlighted ? ' plan-card--highlighted' : ''}">
        <div class="plan-head">
          <h3>${escapeHtml(name)}</h3>
          ${!plan.price ? `<span class="badge badge--neutral">${escapeHtml(t.common.configuredByAdmin)}</span>` : ''}
        </div>
        ${summary ? `<p class="card-text">${escapeHtml(summary)}</p>` : ''}
        <div class="plan-price-row">
          <div class="plan-price">${escapeHtml(price)}</div>
          <div class="plan-period">${escapeHtml(duration)}</div>
        </div>
        <div class="plan-footer">
          <a href="/pricing" class="btn btn--secondary btn--full" data-link>
            <span>${escapeHtml(t.common.learnMore)}</span>
            ${icon('arrowRight')}
          </a>
        </div>
      </article>
    `;
  }).join('');
}

function renderNewsPreview(t) {
  if (!state.news.length) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${icon('newspaper')}</div>
        <h3>${escapeHtml(t.news.emptyTitle)}</h3>
        <p>${escapeHtml(t.news.emptyHomeDesc)}</p>
        <div class="empty-actions">
          <a href="/news" class="btn btn--secondary" data-link>${escapeHtml(t.nav.news)}</a>
          <a href="${escapeHtml(state.config.botUrl)}" class="btn btn--primary" target="_blank" rel="noopener noreferrer">
            ${icon('telegram')}
            <span>${escapeHtml(t.common.openBot)}</span>
          </a>
        </div>
      </div>
    `;
  }

  return `
    <div class="grid-3">
      ${state.news.slice(0, 3).map((item) => {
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
              <h3 class="news-card-title">${escapeHtml(title)}</h3>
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

export function renderShowcaseSection() {
  const t = getDict(state.lang);
  const tabs = t.home.showcaseTabs;
  const current = tabs.find((tab) => tab.id === state.activeShowcaseTab) || tabs[0];

  return `
    <div class="showcase-shell">
      <div class="showcase-tabs" role="tablist" aria-label="${escapeHtml(t.home.showcaseTitle)}">
        ${tabs.map((tab) => {
          const active = tab.id === current.id;
          return `
            <button
              type="button"
              role="tab"
              aria-selected="${active}"
              class="showcase-tab${active ? ' is-active' : ''}"
              data-action="showcase-tab"
              data-tab="${escapeHtml(tab.id)}"
            >
              ${icon(tab.icon)}
              <span>${escapeHtml(tab.label)}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="showcase-body" role="tabpanel">
        <div>
          <h3>${escapeHtml(current.title)}</h3>
          <p class="section-lead" style="margin-top:0.75rem;">${escapeHtml(current.desc)}</p>
          <ul class="check-list" style="margin-top:1.25rem;">
            ${current.bullets.map((b) => `<li>${icon('check')}<span>${escapeHtml(b)}</span></li>`).join('')}
          </ul>
          <div style="margin-top:1.5rem;">
            <a href="/features#${escapeHtml(current.id === 'image' ? 'images' : current.id)}" class="btn btn--secondary btn--sm" data-link>
              <span>${escapeHtml(t.common.learnMore)}</span>
              ${icon('arrowRight')}
            </a>
          </div>
        </div>
        <div class="chat-preview" aria-label="Sample interaction">
          <div class="chat-bubble chat-bubble--user">
            <span class="chat-bubble-label">${escapeHtml(current.sampleLabelUser)}</span>
            ${escapeHtml(current.sampleUser)}
          </div>
          <div class="chat-bubble chat-bubble--bot">
            <span class="chat-bubble-label">${escapeHtml(current.sampleLabelBot)}</span>
            ${escapeHtml(current.sampleBot)}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderHomePage() {
  const t = getDict(state.lang);
  const botUrl = escapeHtml(state.config.botUrl || 'https://t.me/AiYordamci_bot');
  const videoLive = Boolean(state.config.features?.videoGenerationAvailable);

  const featureCards = t.features.items.map((item) => {
    let badgeHtml = '';
    if (item.status === 'videoDynamic') {
      badgeHtml = videoLive
        ? `<span class="badge badge--success">${escapeHtml(t.common.available)}</span>`
        : `<span class="badge badge--neutral">${escapeHtml(t.common.comingSoon)}</span>`;
    } else if (item.status === 'planDependent') {
      badgeHtml = `<span class="badge badge--accent">${escapeHtml(t.common.planDependent)}</span>`;
    }
    return `
      <a href="/features#${escapeHtml(item.id)}" class="card card--interactive" data-link style="display:flex;flex-direction:column;">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:0.75rem;">
          <div class="card-icon">${icon(item.icon)}</div>
          ${badgeHtml}
        </div>
        <h3 class="card-title">${escapeHtml(item.title)}</h3>
        <p class="card-text">${escapeHtml(item.desc)}</p>
      </a>
    `;
  }).join('');

  const faqPreview = t.faq.categories[0].items.slice(0, 4).map((qa, idx) => `
    <div class="accordion-item${idx === 0 ? ' is-open' : ''}" data-accordion>
      <button type="button" class="accordion-trigger" data-action="toggle-accordion" aria-expanded="${idx === 0}">
        <span>${escapeHtml(qa.q)}</span>
        ${icon('chevronDown', 'accordion-chevron')}
      </button>
      <div class="accordion-panel">
        <div class="accordion-panel-inner">
          <div class="accordion-body">${escapeHtml(qa.a)}</div>
        </div>
      </div>
    </div>
  `).join('');

  return `
    <!-- Hero -->
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow">${escapeHtml(t.home.eyebrow)}</span>
          <h1>${escapeHtml(t.home.heroTitle)}</h1>
          <p class="hero-subtitle">${escapeHtml(t.home.heroSubtitle)}</p>
          <div class="hero-actions">
            <a href="${botUrl}" class="btn btn--primary btn--lg" target="_blank" rel="noopener noreferrer" id="hero-bot-cta">
              ${icon('telegram')}
              <span>${escapeHtml(t.common.openBot)}</span>
            </a>
            <a href="/features" class="btn btn--secondary btn--lg" data-link>
              <span>${escapeHtml(t.home.heroSecondary)}</span>
              ${icon('arrowRight')}
            </a>
          </div>
          <div class="hero-meta">
            <span class="hero-meta-item">${icon('globe')}<span>${escapeHtml(t.home.heroMetaLanguages)}</span></span>
            <span class="hero-meta-item">${icon('telegram')}<span>${escapeHtml(t.home.heroMetaTelegram)}</span></span>
            <span class="hero-meta-item">${icon('layers')}<span>${escapeHtml(t.home.heroMetaModes)}</span></span>
          </div>
        </div>

        <div class="hero-media">
          <div class="media-frame">
            <img
              src="/assets/hero-composition.jpg"
              alt="AI Yordamchi multimodal composition representing text, images, voice, and clarity"
              width="1280"
              height="720"
            />
          </div>
          <div class="hero-caption-bar">
            <span>${escapeHtml(t.home.heroCaption)}</span>
            <span class="mono">${escapeHtml(state.config.botHandle || '@AiYordamci_bot')}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Core Capabilities -->
    <section class="section">
      <div class="container">
        <div class="section-header section-header--split">
          <div>
            <span class="eyebrow">${escapeHtml(t.home.capabilitiesEyebrow)}</span>
            <h2>${escapeHtml(t.home.capabilitiesTitle)}</h2>
            <p class="section-lead">${escapeHtml(t.home.capabilitiesLead)}</p>
          </div>
          <a href="/features" class="btn btn--secondary" data-link>
            <span>${escapeHtml(t.common.viewAll)}</span>
            ${icon('arrowRight')}
          </a>
        </div>
        <div class="grid-3">
          ${featureCards}
        </div>
      </div>
    </section>

    <!-- Interactive Mode Showcase -->
    <section class="section section--alt">
      <div class="container">
        <div class="section-header section-header--center">
          <span class="eyebrow">${escapeHtml(t.home.showcaseEyebrow)}</span>
          <h2>${escapeHtml(t.home.showcaseTitle)}</h2>
          <p class="section-lead">${escapeHtml(t.home.showcaseLead)}</p>
        </div>
        <div id="home-showcase-root">
          ${renderShowcaseSection()}
        </div>
      </div>
    </section>

    <!-- Short How-It-Works -->
    <section class="section">
      <div class="container">
        <div class="section-header section-header--split">
          <div>
            <span class="eyebrow">${escapeHtml(t.home.guideEyebrow)}</span>
            <h2>${escapeHtml(t.home.guideTitle)}</h2>
            <p class="section-lead">${escapeHtml(t.home.guideLead)}</p>
          </div>
          <a href="/how-it-works" class="btn btn--secondary" data-link>
            <span>${escapeHtml(t.common.learnMore)}</span>
            ${icon('arrowRight')}
          </a>
        </div>
        <div class="grid-3">
          ${t.howItWorks.steps.slice(0, 3).map((step) => `
            <article class="card step-card">
              <span class="step-num">${escapeHtml(step.num)}</span>
              <h3 class="card-title">${escapeHtml(step.title)}</h3>
              <p class="card-text">${escapeHtml(step.desc)}</p>
              <div class="step-tip">${escapeHtml(step.tip)}</div>
            </article>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- Pricing Snapshot -->
    <section class="section section--alt">
      <div class="container">
        <div class="section-header section-header--split">
          <div>
            <span class="eyebrow">${escapeHtml(t.home.pricingEyebrow)}</span>
            <h2>${escapeHtml(t.home.pricingTitle)}</h2>
            <p class="section-lead">${escapeHtml(t.home.pricingLead)}</p>
          </div>
          <a href="/pricing" class="btn btn--secondary" data-link>
            <span>${escapeHtml(t.nav.pricing)}</span>
            ${icon('arrowRight')}
          </a>
        </div>
        <div class="pricing-grid">
          ${renderPlanSnapshot(t)}
        </div>
      </div>
    </section>

    <!-- Latest News -->
    <section class="section">
      <div class="container">
        <div class="section-header section-header--split">
          <div>
            <span class="eyebrow">${escapeHtml(t.home.newsEyebrow)}</span>
            <h2>${escapeHtml(t.home.newsTitle)}</h2>
            <p class="section-lead">${escapeHtml(t.home.newsLead)}</p>
          </div>
          <a href="/news" class="btn btn--secondary" data-link>
            <span>${escapeHtml(t.nav.news)}</span>
            ${icon('arrowRight')}
          </a>
        </div>
        ${renderNewsPreview(t)}
      </div>
    </section>

    <!-- FAQ Preview -->
    <section class="section section--alt">
      <div class="container container--narrow">
        <div class="section-header section-header--center">
          <span class="eyebrow">${escapeHtml(t.home.faqEyebrow)}</span>
          <h2>${escapeHtml(t.home.faqTitle)}</h2>
          <p class="section-lead">${escapeHtml(t.home.faqLead)}</p>
        </div>
        <div class="accordion">
          ${faqPreview}
        </div>
        <div style="margin-top:2rem;text-align:center;">
          <a href="/faq" class="btn btn--secondary" data-link>
            <span>${escapeHtml(t.common.viewAll)}</span>
            ${icon('arrowRight')}
          </a>
        </div>
      </div>
    </section>

    <!-- Final CTA -->
    <section class="section section--compact">
      <div class="container">
        <div class="cta-band">
          <div class="cta-band-copy">
            <h2>${escapeHtml(t.home.ctaTitle)}</h2>
            <p>${escapeHtml(t.home.ctaDesc)}</p>
          </div>
          <div class="cta-band-actions">
            <a href="${botUrl}" class="btn btn--primary btn--lg" target="_blank" rel="noopener noreferrer">
              ${icon('telegram')}
              <span>${escapeHtml(t.common.openBot)}</span>
            </a>
            <a href="/how-it-works" class="btn btn--secondary btn--lg" data-link>
              <span>${escapeHtml(t.home.ctaSecondary)}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}
