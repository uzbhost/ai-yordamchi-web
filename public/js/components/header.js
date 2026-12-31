import { getDict, escapeHtml } from '../i18n/index.js';
import { state } from '../state.js';
import { brandMark, icon } from '../icons.js';

const NAV_ITEMS = [
  { path: '/', key: 'home' },
  { path: '/features', key: 'features' },
  { path: '/how-it-works', key: 'howItWorks' },
  { path: '/pricing', key: 'pricing' },
  { path: '/news', key: 'news' },
  { path: '/faq', key: 'faq' },
  { path: '/contact', key: 'contact' },
];

function isRouteActive(itemPath, currentPath) {
  if (itemPath === '/') return currentPath === '/';
  return currentPath === itemPath || currentPath.startsWith(itemPath + '/');
}

export function renderHeader(currentPath) {
  const t = getDict(state.lang);
  const botUrl = escapeHtml(state.config.botUrl || 'https://t.me/AiYordamci_bot');
  const nextThemeLabel = state.theme === 'dark' ? t.common.themeToLight : t.common.themeToDark;

  const navLinks = NAV_ITEMS.map((item) => {
    const active = isRouteActive(item.path, currentPath);
    return `<a href="${item.path}" class="nav-link${active ? ' is-active' : ''}" data-link${active ? ' aria-current="page"' : ''}>${escapeHtml(t.nav[item.key])}</a>`;
  }).join('');

  const drawerLinks = NAV_ITEMS.map((item) => {
    const active = isRouteActive(item.path, currentPath);
    return `<a href="${item.path}" class="drawer-link${active ? ' is-active' : ''}" data-link${active ? ' aria-current="page"' : ''}>${escapeHtml(t.nav[item.key])}</a>`;
  }).join('');

  return `
  <header class="site-header" role="banner">
    <div class="container header-inner">
      <a href="/" class="brand" data-link aria-label="${escapeHtml(t.common.brandName)}">
        ${brandMark}
        <span class="brand-name">${escapeHtml(t.common.brandName)}</span>
      </a>

      <nav class="main-nav" aria-label="Main navigation">
        ${navLinks}
      </nav>

      <div class="header-actions">
        <div class="lang-select-wrap">
          ${icon('globe', 'lang-icon')}
          <label for="lang-switcher" class="sr-only">${escapeHtml(t.common.languageLabel)}</label>
          <select id="lang-switcher" class="lang-select" data-action="lang-change" aria-label="${escapeHtml(t.common.languageLabel)}">
            <option value="uz"${state.lang === 'uz' ? ' selected' : ''}>UZ</option>
            <option value="ru"${state.lang === 'ru' ? ' selected' : ''}>RU</option>
            <option value="en"${state.lang === 'en' ? ' selected' : ''}>EN</option>
          </select>
          ${icon('chevronDown', 'lang-chevron')}
        </div>

        <button
          type="button"
          id="theme-toggle"
          class="icon-btn"
          data-action="toggle-theme"
          aria-label="${escapeHtml(nextThemeLabel)}"
          title="${escapeHtml(nextThemeLabel)}"
        >
          ${icon(state.theme === 'dark' ? 'sun' : 'moon')}
        </button>

        <a
          href="${botUrl}"
          class="btn btn--primary btn--sm header-cta"
          target="_blank"
          rel="noopener noreferrer"
          id="header-bot-cta"
        >
          ${icon('telegram')}
          <span>${escapeHtml(t.common.openBot)}</span>
        </a>

        <button
          type="button"
          id="menu-open-btn"
          class="icon-btn menu-toggle"
          data-action="open-drawer"
          aria-label="${escapeHtml(t.common.openMenu)}"
          aria-controls="mobile-drawer"
          aria-expanded="false"
        >
          ${icon('menu')}
        </button>
      </div>
    </div>
  </header>

  <div class="drawer-backdrop" id="drawer-backdrop" data-action="close-drawer"></div>
  <aside class="mobile-drawer" id="mobile-drawer" aria-label="Mobile menu" aria-hidden="true">
    <div class="drawer-head">
      <a href="/" class="brand" data-link>
        ${brandMark}
        <span>${escapeHtml(t.common.brandName)}</span>
      </a>
      <button type="button" class="icon-btn" id="menu-close-btn" data-action="close-drawer" aria-label="${escapeHtml(t.common.closeMenu)}">
        ${icon('close')}
      </button>
    </div>

    <nav class="drawer-nav" aria-label="Mobile navigation">
      ${drawerLinks}
    </nav>

    <div class="drawer-foot">
      <a href="${botUrl}" class="btn btn--primary btn--full" target="_blank" rel="noopener noreferrer">
        ${icon('telegram')}
        <span>${escapeHtml(t.common.openBot)}</span>
      </a>
      <div class="drawer-secondary-links">
        <a href="/privacy" data-link>${escapeHtml(t.nav.privacy)}</a>
        <a href="/security" data-link>${escapeHtml(t.nav.security)}</a>
        <a href="/terms" data-link>${escapeHtml(t.nav.terms)}</a>
        <a href="/admin" data-link>${escapeHtml(t.nav.admin)}</a>
      </div>
    </div>
  </aside>
  `;
}

export function setDrawerOpen(open) {
  const drawer = document.getElementById('mobile-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const btn = document.getElementById('menu-open-btn');
  if (!drawer || !backdrop) return;
  drawer.classList.toggle('is-open', open);
  backdrop.classList.toggle('is-open', open);
  drawer.setAttribute('aria-hidden', String(!open));
  if (btn) btn.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}
