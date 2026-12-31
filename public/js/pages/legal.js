import { getDict, escapeHtml } from '../i18n/index.js';
import { state } from '../state.js';
import { icon } from '../icons.js';

export function renderLegalPage(kind) {
  const t = getDict(state.lang);
  const doc = t[kind];
  const isSecurity = kind === 'security';

  return `
    <section class="page-hero">
      <div class="container${isSecurity ? ' page-hero-grid page-hero-grid--split' : ''}">
        <div>
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="/" data-link>${escapeHtml(t.nav.home)}</a>
            <span class="breadcrumb-sep">/</span>
            <span>${escapeHtml(doc.title)}</span>
          </nav>
          <span class="eyebrow">${escapeHtml(doc.eyebrow)}</span>
          <h1>${escapeHtml(doc.title)}</h1>
          <p>${escapeHtml(doc.lead)}</p>
        </div>
        ${isSecurity ? `
          <div>
            <div class="media-frame" style="aspect-ratio:16/9;">
              <img src="/assets/security-vault.jpg" alt="Precision titanium and frosted glass protective rings representing architectural security" />
            </div>
            <p style="margin-top:0.65rem;font-size:0.82rem;color:var(--ink-muted);text-align:center;">${escapeHtml(doc.mediaCaption)}</p>
          </div>
        ` : ''}
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="notice ${isSecurity ? 'notice--warning' : 'notice--info'}" style="margin-bottom:2rem;">
          ${icon(isSecurity ? 'shield' : 'info', 'notice-icon')}
          <span>${escapeHtml(doc.notice)}</span>
        </div>

        <div class="legal-layout">
          <aside class="legal-toc" aria-label="${escapeHtml(doc.tocTitle)}">
            <div class="legal-toc-title">${escapeHtml(doc.tocTitle)}</div>
            <ul>
              ${doc.sections.map((sec) => `<li><a href="#${escapeHtml(sec.id)}">${escapeHtml(sec.title)}</a></li>`).join('')}
            </ul>
          </aside>

          <article class="legal-body">
            ${doc.sections.map((sec) => `
              <section class="legal-section" id="${escapeHtml(sec.id)}">
                <h2>${escapeHtml(sec.title)}</h2>
                ${(sec.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
                ${sec.bullets ? `<ul>${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
              </section>
            `).join('')}
          </article>
        </div>
      </div>
    </section>
  `;
}
