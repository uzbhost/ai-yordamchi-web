import { getDict, escapeHtml } from '../i18n/index.js';
import { state } from '../state.js';
import { brandMark, icon } from '../icons.js';

export function renderFooter() {
  const t = getDict(state.lang);
  const year = new Date().getFullYear();
  const botUrl = escapeHtml(state.config.botUrl || 'https://t.me/AiYordamci_bot');
  const copyright = t.footer.copyright.replace('{year}', String(year));

  return `
  <footer class="site-footer" role="contentinfo">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a href="/" class="brand" data-link>
            ${brandMark}
            <span>${escapeHtml(t.common.brandName)}</span>
          </a>
          <p>${escapeHtml(t.footer.tagline)}</p>
          <a href="${botUrl}" class="footer-bot-link" target="_blank" rel="noopener noreferrer">
            ${icon('telegram')}
            <span>${escapeHtml(state.config.botHandle || '@AiYordamci_bot')}</span>
            ${icon('external')}
          </a>
        </div>

        <div class="footer-col">
          <h3>${escapeHtml(t.footer.colPlatform)}</h3>
          <ul class="footer-links">
            <li><a href="/" data-link>${escapeHtml(t.nav.home)}</a></li>
            <li><a href="/features" data-link>${escapeHtml(t.nav.features)}</a></li>
            <li><a href="/how-it-works" data-link>${escapeHtml(t.nav.howItWorks)}</a></li>
            <li><a href="/pricing" data-link>${escapeHtml(t.nav.pricing)}</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <h3>${escapeHtml(t.footer.colResources)}</h3>
          <ul class="footer-links">
            <li><a href="/news" data-link>${escapeHtml(t.nav.news)}</a></li>
            <li><a href="/faq" data-link>${escapeHtml(t.nav.faq)}</a></li>
            <li><a href="/contact" data-link>${escapeHtml(t.nav.contact)}</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <h3>${escapeHtml(t.footer.colLegal)}</h3>
          <ul class="footer-links">
            <li><a href="/privacy" data-link>${escapeHtml(t.nav.privacy)}</a></li>
            <li><a href="/security" data-link>${escapeHtml(t.nav.security)}</a></li>
            <li><a href="/terms" data-link>${escapeHtml(t.nav.terms)}</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>${escapeHtml(copyright)}</span>
        <span class="mono">${escapeHtml(t.footer.botNote)}</span>
        <a href="/admin" class="footer-admin-link" data-link>${escapeHtml(t.nav.admin)}</a>
      </div>
    </div>
  </footer>
  `;
}
