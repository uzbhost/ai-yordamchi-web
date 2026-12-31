import { getDict, escapeHtml } from '../i18n/index.js';
import { state } from '../state.js';
import { icon } from '../icons.js';

export function renderNotFoundPage() {
  const t = getDict(state.lang);
  return `
    <section class="not-found">
      <div class="container container--narrow">
        <div class="not-found-code">404</div>
        <h1 style="font-size:clamp(1.75rem,3vw,2.35rem);">${escapeHtml(t.notFound.title)}</h1>
        <p class="section-lead" style="max-width:520px;margin:1rem auto 2rem;">${escapeHtml(t.notFound.desc)}</p>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:0.75rem;">
          <a href="/" class="btn btn--primary" data-link>
            ${icon('arrowLeft')}
            <span>${escapeHtml(t.notFound.homeBtn)}</span>
          </a>
          <a href="/features" class="btn btn--secondary" data-link>
            <span>${escapeHtml(t.notFound.featuresBtn)}</span>
          </a>
        </div>
      </div>
    </section>
  `;
}
