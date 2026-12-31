import { getDict, pickLocalized } from './i18n/index.js';
import { state, loadNews } from './state.js';
import { renderHeader, setDrawerOpen } from './components/header.js';
import { renderFooter } from './components/footer.js';
import { renderHomePage } from './pages/home.js';
import { renderFeaturesPage } from './pages/features.js';
import { renderHowItWorksPage } from './pages/how-it-works.js';
import { renderPricingPage } from './pages/pricing.js';
import { renderNewsPage, renderNewsArticlePage } from './pages/news.js';
import { renderFaqPage } from './pages/faq.js';
import { renderLegalPage } from './pages/legal.js';
import { renderContactPage } from './pages/contact.js';
import { renderAdminPage, loadAdminContext } from './pages/admin.js';
import { renderNotFoundPage } from './pages/not-found.js';

function normalizePath(pathname) {
  let clean = (pathname || '/').replace(/\/+$/, '');
  return clean === '' ? '/' : clean;
}

function updateSeoMeta(title, description) {
  document.title = title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', description);
}

export async function renderCurrentRoute({ scrollToTop = false, hash = '' } = {}) {
  const path = normalizePath(window.location.pathname);
  state.route = path;
  const t = getDict(state.lang);

  // Ensure skip-link text follows language
  const skip = document.getElementById('skip-link');
  if (skip) skip.textContent = t.common.skipToContent;

  const headerRoot = document.getElementById('header-root');
  const mainRoot = document.getElementById('main-content');
  const footerRoot = document.getElementById('footer-root');
  if (!headerRoot || !mainRoot || !footerRoot) return;

  headerRoot.innerHTML = renderHeader(path);
  footerRoot.innerHTML = renderFooter();

  let html = '';
  let seo = t.seo.home;

  if (path === '/') {
    await loadNews();
    seo = t.seo.home;
    html = renderHomePage();
  } else if (path === '/features') {
    seo = t.seo.features;
    html = renderFeaturesPage();
  } else if (path === '/how-it-works') {
    seo = t.seo.howItWorks;
    html = renderHowItWorksPage();
  } else if (path === '/pricing') {
    seo = t.seo.pricing;
    html = renderPricingPage();
  } else if (path === '/news') {
    await loadNews();
    seo = t.seo.news;
    html = renderNewsPage();
  } else if (path.startsWith('/news/')) {
    await loadNews();
    const slug = decodeURIComponent(path.slice('/news/'.length));
    const found = state.news.find((item) => item.slug === slug);
    seo = found
      ? {
          title: `${pickLocalized(found.title, state.lang)} — ${t.common.brandName}`,
          description: pickLocalized(found.excerpt, state.lang) || t.seo.news.description,
        }
      : t.seo.notFound;
    html = renderNewsArticlePage(slug);
  } else if (path === '/faq') {
    seo = t.seo.faq;
    html = renderFaqPage();
  } else if (path === '/privacy') {
    seo = t.seo.privacy;
    html = renderLegalPage('privacy');
  } else if (path === '/security') {
    seo = t.seo.security;
    html = renderLegalPage('security');
  } else if (path === '/terms') {
    seo = t.seo.terms;
    html = renderLegalPage('terms');
  } else if (path === '/contact') {
    seo = t.seo.contact;
    html = renderContactPage();
  } else if (path === '/admin') {
    await loadAdminContext();
    seo = t.seo.admin;
    html = renderAdminPage();
  } else {
    seo = t.seo.notFound;
    html = renderNotFoundPage();
  }

  updateSeoMeta(seo.title, seo.description);
  mainRoot.innerHTML = `<div class="view-enter">${html}</div>`;

  if (hash) {
    const target = document.getElementById(hash.replace(/^#/, ''));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
  }
  if (scrollToTop) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

export function navigate(href) {
  const url = new URL(href, window.location.origin);
  if (url.origin !== window.location.origin) return;
  const fullTarget = url.pathname + url.hash;
  if (window.location.pathname === url.pathname && url.hash) {
    const target = document.getElementById(url.hash.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setDrawerOpen(false);
      return;
    }
  }
  setDrawerOpen(false);
  window.history.pushState({}, '', fullTarget);
  renderCurrentRoute({ scrollToTop: true, hash: url.hash });
}
